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
import { afterEach, describe, expect, it, vi } from 'vitest'

import { fetchMusicTask, isYinchaoMusicModel, submitMusic } from '../api'

function mockFetch(body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => JSON.stringify(body),
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function lastRequest(fetchMock: ReturnType<typeof mockFetch>) {
  const [url, init] = fetchMock.mock.calls.at(-1) as [
    string,
    RequestInit & { body?: string },
  ]
  return { url, init }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('isYinchaoMusicModel', () => {
  it('recognizes only the 音潮 music model', () => {
    expect(isYinchaoMusicModel('incho_music')).toBe(true)
    expect(isYinchaoMusicModel('suno_music')).toBe(false)
  })
})

describe('submitMusic', () => {
  it('posts an inspiration request to the 音潮 song route', async () => {
    const fetchMock = mockFetch({
      id: 'task_y1',
      task_type: 'normal',
      choices: [],
    })

    const taskId = await submitMusic('sk-test', {
      model: 'incho_music',
      prompt: 'a summer song about the sea',
      mode: 'inspiration',
      instrumental: false,
    })

    expect(taskId).toBe('task_y1')
    const { url, init } = lastRequest(fetchMock)
    expect(url).toBe('/api/v1/song/generate')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({
      Authorization: 'Bearer sk-test',
      'Content-Type': 'application/json',
    })
    expect(JSON.parse(init.body as string)).toEqual({
      model: 'v4.5',
      task_type: 'normal',
      prompt: 'a summer song about the sea',
      n: 2,
    })
  })

  it('sends custom lyrics as lyric and the style tags as the prompt', async () => {
    const fetchMock = mockFetch({ id: 'task_y2', choices: [] })

    await submitMusic('sk-test', {
      model: 'incho_music',
      prompt: 'neon lights on the highway',
      mode: 'custom',
      title: 'Night Drive',
      tags: 'synthwave, dreamy',
      instrumental: false,
    })

    expect(JSON.parse(lastRequest(fetchMock).init.body as string)).toEqual({
      model: 'v4.5',
      task_type: 'normal',
      prompt: 'synthwave, dreamy',
      lyric: 'neon lights on the highway',
      n: 2,
    })
  })

  it('uses the instrumental route without lyrics', async () => {
    const fetchMock = mockFetch({ id: 'task_y3', choices: [] })

    await submitMusic('sk-test', {
      model: 'incho_music',
      prompt: 'calm lo-fi piano',
      mode: 'inspiration',
      instrumental: true,
    })

    const { url, init } = lastRequest(fetchMock)
    expect(url).toBe('/api/v1/song/instrumental')
    expect(JSON.parse(init.body as string)).toEqual({
      model: 'v4.5',
      prompt: 'calm lo-fi piano',
      n: 2,
    })
  })

  it('keeps the Suno request shape for suno_music', async () => {
    const fetchMock = mockFetch({
      code: 'success',
      message: '',
      data: 'task_s1',
    })

    const taskId = await submitMusic('sk-test', {
      model: 'suno_music',
      prompt: 'a summer song',
      mode: 'inspiration',
      instrumental: false,
    })

    expect(taskId).toBe('task_s1')
    const { url, init } = lastRequest(fetchMock)
    expect(url).toBe('/suno/submit/music')
    expect(JSON.parse(init.body as string)).toEqual({
      mv: 'chirp-v3-0',
      make_instrumental: false,
      gpt_description_prompt: 'a summer song',
    })
  })

  it('reports a 音潮 submission without a task id', async () => {
    mockFetch({ choices: [] })

    await expect(
      submitMusic('sk-test', {
        model: 'incho_music',
        prompt: 'anything',
        mode: 'inspiration',
        instrumental: false,
      })
    ).rejects.toThrow('The response contained no task id')
  })
})

describe('fetchMusicTask', () => {
  it('queries the 音潮 task route by task id for incho_music', async () => {
    const fetchMock = mockFetch({
      id: 'task_y1',
      choices: [
        { id: 's1', status: 'done', audio_url: 'https://cdn.example.com/a.mp3' },
      ],
    })

    const snapshot = await fetchMusicTask('sk-test', 'incho_music', 'task_y1')

    expect(snapshot.status).toBe('succeeded')
    expect(snapshot.songs[0].audioUrl).toBe('https://cdn.example.com/a.mp3')
    expect(lastRequest(fetchMock).url).toBe(
      '/api/v1/task/query?task_id=task_y1'
    )
  })

  it('queries the Suno fetch route for suno_music', async () => {
    const fetchMock = mockFetch({
      code: 'success',
      data: {
        status: 'SUCCESS',
        data: [{ id: 'a', audio_url: 'https://cdn.example.com/s.mp3' }],
      },
    })

    const snapshot = await fetchMusicTask('sk-test', 'suno_music', 'task_s1')

    expect(snapshot.status).toBe('succeeded')
    expect(lastRequest(fetchMock).url).toBe('/suno/fetch/task_s1')
  })
})
