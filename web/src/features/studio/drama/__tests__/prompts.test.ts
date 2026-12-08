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

import {
  buildCharacterPortraitPrompt,
  buildScriptMessages,
  buildShotImagePrompt,
  buildShotVideoPrompt,
  extractJsonObject,
  formatScreenplay,
  parseScript,
  shotPortraitReferences,
} from '../prompts'
import type { DramaProject } from '../types'

const ANSWER = JSON.stringify({
  title: '最后一班地铁',
  synopsis: '通勤者被困在时间循环里。',
  characters: [
    { name: 'Lin', appearance: '28-year-old Chinese woman, short black bob, red trench coat' },
    { name: 'Lin', appearance: 'duplicate' },
    { name: 'Conductor', appearance: 'elderly man, grey uniform' },
  ],
  shots: [
    { visual: 'Lin wakes up on an empty subway car', camera: 'Close-up, slow push in', dialogue: '又是这里？', speaker: 'Lin', duration: 4, characters: ['Lin', 'Ghost'] },
    { visual: '', camera: 'Wide shot' },
    { visual: 'The conductor smiles', camera: 'Medium shot, static', dialogue: '', speaker: '', duration: 30, characters: ['Conductor'] },
  ],
})

function projectFrom(answer: string): DramaProject {
  const script = parseScript(answer)
  return {
    id: 'p',
    title: script.title,
    logline: 'loop',
    genre: 'suspense thriller',
    style: 'cinematic',
    aspect: '9:16',
    shotCount: 2,
    synopsis: script.synopsis,
    characters: script.characters,
    shots: script.shots.map((shot) => ({
      ...shot,
      image: { status: 'idle' },
      video: { status: 'idle' },
    })),
    stage: 'script',
    models: { text: 't', image: 'i', video: 'v' },
    createdAt: 0,
    updatedAt: 0,
  }
}

describe('extractJsonObject', () => {
  it('reads JSON wrapped in a markdown fence with surrounding prose', () => {
    expect(
      extractJsonObject('Here you go:\n```json\n{"a": 1}\n```\nEnjoy!')
    ).toEqual({ a: 1 })
  })

  it('throws when the answer contains no JSON object', () => {
    expect(() => extractJsonObject('sorry, I cannot')).toThrow()
  })
})

describe('parseScript', () => {
  it('keeps unique characters, skips empty shots and links shots to cast ids', () => {
    const script = parseScript(ANSWER)

    expect(script.characters.map((c) => c.name)).toEqual(['Lin', 'Conductor'])
    expect(script.shots).toHaveLength(2)
    expect(script.shots[0].characterIds).toEqual([script.characters[0].id])
    expect(script.shots[0].dialogue).toBe('又是这里？')
  })

  it('clamps shot durations into the range video models accept', () => {
    const script = parseScript(ANSWER)

    expect(script.shots.map((shot) => shot.duration)).toEqual([4, 10])
  })

  it('rejects a script without any usable shot', () => {
    expect(() =>
      parseScript(JSON.stringify({ title: 'x', characters: [], shots: [] }))
    ).toThrow('The script contains no shots')
  })
})

describe('buildScriptMessages', () => {
  it('asks for the exact shot count, frame and one output language for every field', () => {
    const [system, user] = buildScriptMessages({
      logline: 'a loop',
      genre: 'suspense thriller',
      style: 'anime',
      aspect: '9:16',
      shotCount: 7,
      language: '简体中文',
    })

    expect(system.role).toBe('system')
    expect(system.content).toContain('hook')
    expect(user.content).toContain('exactly 7')
    expect(user.content).toContain('vertical 9:16')
    expect(user.content).toContain('Output language: 简体中文')
    expect(system.content).not.toMatch(/visual bible in English|is an English/)
    expect(system.content).toContain('appearance, visual, camera')
    expect(user.content).toContain('anime')
  })
})

describe('shot prompts', () => {
  it('puts the fixed look of every visible character into the frame prompt', () => {
    const project = projectFrom(ANSWER)
    const prompt = buildShotImagePrompt(project, project.shots[0])

    expect(prompt).toContain('Close-up, slow push in.')
    expect(prompt).toContain('Lin: 28-year-old Chinese woman, short black bob, red trench coat')
    expect(prompt).not.toContain('Conductor')
    expect(prompt).toContain('Vertical composition')
    expect(prompt).toContain('no subtitles')
  })

  it('tells the frame model to follow reference portraits only when they are attached', () => {
    const project = projectFrom(ANSWER)

    expect(buildShotImagePrompt(project, project.shots[0], true)).toContain(
      'character design sheets'
    )
    expect(buildShotImagePrompt(project, project.shots[0])).not.toContain(
      'design sheets'
    )
  })

  it('describes motion and lip sync in the clip prompt when the shot has a line', () => {
    const project = projectFrom(ANSWER)

    expect(buildShotVideoPrompt(project, project.shots[0])).toContain(
      'Lin speaks with matching expression'
    )
    expect(buildShotVideoPrompt(project, project.shots[1])).not.toContain(
      'speaks'
    )
  })

  it('formats a readable screenplay with numbered shots and lines', () => {
    const text = formatScreenplay(projectFrom(ANSWER))

    expect(text).toContain('最后一班地铁')
    expect(text).toContain('#1 (4s) Close-up, slow push in')
    expect(text).toContain('Lin: 又是这里？')
  })
})

describe('character portraits', () => {
  it('draws one character on a plain background with the appearance and style', () => {
    const project = projectFrom(ANSWER)
    const prompt = buildCharacterPortraitPrompt(project, project.characters[0])

    expect(prompt).toContain('Character design sheet of Lin.')
    expect(prompt).toContain('short black bob, red trench coat')
    expect(prompt).toContain('One person only')
    expect(prompt).toContain('photorealistic')
  })

  it('references finished portraits of visible characters only', () => {
    const base = projectFrom(ANSWER)
    const [lin, conductor] = base.characters
    const project: DramaProject = {
      ...base,
      characters: [
        { ...lin, portrait: { status: 'succeeded', url: 'https://cdn/lin.png' } },
        { ...conductor, portrait: { status: 'succeeded', url: 'https://cdn/c.png' } },
      ],
    }
    const pending: DramaProject = {
      ...base,
      characters: [{ ...lin, portrait: { status: 'running' } }, conductor],
    }

    expect(shotPortraitReferences(project, project.shots[0])).toEqual([
      'https://cdn/lin.png',
    ])
    expect(shotPortraitReferences(pending, pending.shots[0])).toEqual([])
  })
})
