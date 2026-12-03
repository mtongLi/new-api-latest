/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { describe, expect, it } from 'vitest'

import { classifyStudioModels, selectTextModels } from '../lib/models'

describe('classifyStudioModels', () => {
  it('uses catalog endpoint types when a model is described', () => {
    const groups = classifyStudioModels(
      ['gpt-image-1', 'kling-v2', 'gpt-4o'],
      [
        { model_name: 'gpt-image-1', supported_endpoint_types: ['image-generation'] },
        { model_name: 'kling-v2', supported_endpoint_types: ['openai-video'] },
        { model_name: 'gpt-4o', supported_endpoint_types: ['openai'] },
      ]
    )

    expect(groups).toEqual({
      image: ['gpt-image-1'],
      video: ['kling-v2'],
      music: [],
    })
  })

  it('excludes a model the catalog lists only with non-media endpoints even if its name looks like media', () => {
    const groups = classifyStudioModels(
      ['image-captioner'],
      [{ model_name: 'image-captioner', supported_endpoint_types: ['openai'] }]
    )

    expect(groups).toEqual({ image: [], video: [], music: [] })
  })

  it('falls back to name matching when the catalog is unavailable', () => {
    const groups = classifyStudioModels(
      ['sora-2', 'dall-e-3', 'flux-schnell', 'claude-sonnet'],
      null
    )

    expect(groups).toEqual({
      image: ['dall-e-3', 'flux-schnell'],
      video: ['sora-2'],
      music: [],
    })
  })

  it.each([
    ['openai'],
    ['image-generation'],
  ])(
    'treats names containing video or seedance as video even when the catalog lists %s',
    (endpoint) => {
      const groups = classifyStudioModels(
        ['doubao-seedance-1-0-pro', 'my-video-model'],
        [
          { model_name: 'doubao-seedance-1-0-pro', supported_endpoint_types: [endpoint] },
          { model_name: 'my-video-model', supported_endpoint_types: [endpoint] },
        ]
      )

      expect(groups).toEqual({
        image: [],
        video: ['doubao-seedance-1-0-pro', 'my-video-model'],
        music: [],
      })
    }
  )

  it('groups suno and music models under music even when the catalog lists a chat endpoint', () => {
    const groups = classifyStudioModels(
      ['suno_music', 'my-music-model', 'gpt-4o'],
      [
        { model_name: 'suno_music', supported_endpoint_types: ['openai'] },
        { model_name: 'gpt-4o', supported_endpoint_types: ['openai'] },
      ]
    )

    expect(groups).toEqual({
      image: [],
      video: [],
      music: ['my-music-model', 'suno_music'],
    })
  })

  it('only returns models the token can call, sorted and without duplicates', () => {
    const groups = classifyStudioModels(
      ['veo-3', 'seedream-4', 'veo-3', ''],
      [
        { model_name: 'seedream-4', supported_endpoint_types: ['image-generation'] },
        { model_name: 'midjourney', supported_endpoint_types: ['image-generation'] },
      ]
    )

    expect(groups).toEqual({
      image: ['seedream-4'],
      video: ['veo-3'],
      music: [],
    })
  })
})

describe('selectTextModels', () => {
  const catalog = [
    { model_name: 'gpt-4o', supported_endpoint_types: ['openai'] },
    { model_name: 'claude-sonnet', supported_endpoint_types: ['anthropic'] },
    { model_name: 'gpt-image-1', supported_endpoint_types: ['image-generation'] },
    { model_name: 'sora-2', supported_endpoint_types: ['openai-video'] },
    { model_name: 'text-embedding-3', supported_endpoint_types: ['embeddings'] },
  ]

  it('drops models the catalog serves only through image, video or embedding endpoints', () => {
    expect(
      selectTextModels(
        ['gpt-4o', 'claude-sonnet', 'gpt-image-1', 'sora-2', 'text-embedding-3'],
        catalog
      )
    ).toEqual(['gpt-4o', 'claude-sonnet'])
  })

  it('drops video and seedance models even when the catalog lists a chat endpoint', () => {
    expect(
      selectTextModels(
        ['gpt-4o', 'qwen-video-chat', 'Seedance-Lite'],
        [
          { model_name: 'qwen-video-chat', supported_endpoint_types: ['openai'] },
          { model_name: 'Seedance-Lite', supported_endpoint_types: ['openai'] },
        ]
      )
    ).toEqual(['gpt-4o'])
  })

  it('drops models the image or video page lists even when the catalog also lists a chat endpoint', () => {
    expect(
      selectTextModels(
        ['gpt-4o', 'gemini-2.5-flash-image', 'kling-chat'],
        [
          {
            model_name: 'gemini-2.5-flash-image',
            supported_endpoint_types: ['gemini', 'image-generation'],
          },
          {
            model_name: 'kling-chat',
            supported_endpoint_types: ['openai', 'openai-video'],
          },
        ]
      )
    ).toEqual(['gpt-4o'])
  })

  it('drops uncatalogued models whose names mark them as image, video or music models', () => {
    expect(
      selectTextModels(
        ['my-custom-llm', 'flux-dev', 'sora-2', 'suno_lyrics'],
        null
      )
    ).toEqual(['my-custom-llm'])
  })

  it('keeps models without catalog metadata because chat is the default endpoint', () => {
    expect(selectTextModels(['my-custom-llm'], catalog)).toEqual([
      'my-custom-llm',
    ])
  })

  it('filters option objects by their value', () => {
    expect(
      selectTextModels(
        [
          { label: 'GPT-4o', value: 'gpt-4o' },
          { label: 'Sora', value: 'sora-2' },
        ],
        catalog
      )
    ).toEqual([{ label: 'GPT-4o', value: 'gpt-4o' }])
  })
})
