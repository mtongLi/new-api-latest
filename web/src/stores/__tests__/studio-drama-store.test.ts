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
import { afterEach, describe, expect, it } from 'vitest'

import type { DramaProject, DramaShot } from '@/features/studio/drama/types'

import { toPersistedProjects, useDramaStore } from '../studio-drama-store'

function shot(overrides: Partial<DramaShot>): DramaShot {
  return {
    id: 's',
    visual: 'v',
    camera: 'c',
    dialogue: '',
    speaker: '',
    duration: 5,
    characterIds: [],
    image: { status: 'idle' },
    video: { status: 'idle' },
    ...overrides,
  }
}

function project(shots: DramaShot[]): DramaProject {
  return {
    id: 'p',
    title: '',
    logline: '',
    genre: '',
    style: 'cinematic',
    aspect: '9:16',
    shotCount: shots.length,
    synopsis: '',
    characters: [],
    shots,
    stage: 'shots',
    models: { text: 't', image: 'i', video: 'v' },
    createdAt: 0,
    updatedAt: 0,
  }
}

afterEach(() => {
  useDramaStore.setState({ projects: [], activeId: null, ownerId: null })
  localStorage.clear()
})

describe('toPersistedProjects', () => {
  it('drops inline base64 frames but keeps remote frame URLs', () => {
    const [persisted] = toPersistedProjects([
      project([
        shot({ id: 'a', image: { status: 'succeeded', url: 'data:x', ephemeral: true } }),
        shot({ id: 'b', image: { status: 'succeeded', url: 'https://cdn/b.png' } }),
      ]),
    ])

    expect(persisted.shots[0].image).toEqual({ status: 'idle' })
    expect(persisted.shots[1].image.url).toBe('https://cdn/b.png')
  })

  it('resets work a reload cannot resume and keeps submitted video tasks running', () => {
    const [persisted] = toPersistedProjects([
      project([
        shot({ id: 'a', image: { status: 'running' } }),
        shot({ id: 'b', video: { status: 'running' } }),
        shot({ id: 'c', video: { status: 'running', taskId: 'task_1' } }),
      ]),
    ])

    expect(persisted.shots[0].image.status).toBe('idle')
    expect(persisted.shots[1].video.status).toBe('idle')
    expect(persisted.shots[2].video).toEqual({ status: 'running', taskId: 'task_1' })
  })

  it('drops inline and unfinished character portraits but keeps remote ones', () => {
    const [persisted] = toPersistedProjects([
      {
        ...project([]),
        characters: [
          { id: 'a', name: 'A', appearance: '', portrait: { status: 'succeeded', url: 'data:x', ephemeral: true } },
          { id: 'b', name: 'B', appearance: '', portrait: { status: 'running' } },
          { id: 'c', name: 'C', appearance: '', portrait: { status: 'succeeded', url: 'https://cdn/c.png' } },
        ],
      },
    ])

    expect(persisted.characters.map((c) => c.portrait)).toEqual([
      { status: 'idle' },
      { status: 'idle' },
      { status: 'succeeded', url: 'https://cdn/c.png' },
    ])
  })
})

describe('useDramaStore', () => {
  it('makes a new project active and clears projects when another user signs in', () => {
    useDramaStore.getState().ensureOwner(1)
    useDramaStore.getState().addProject(project([shot({})]))

    expect(useDramaStore.getState().activeId).toBe('p')

    useDramaStore.getState().ensureOwner(2)

    expect(useDramaStore.getState().projects).toEqual([])
    expect(useDramaStore.getState().activeId).toBeNull()
  })

  it('patches one shot from its current value', () => {
    useDramaStore.getState().addProject(project([shot({ id: 'a' })]))

    useDramaStore.getState().updateShot('p', 'a', (current) => ({
      video: { ...current.video, status: 'running', taskId: 't' },
    }))

    expect(useDramaStore.getState().projects[0].shots[0].video).toEqual({
      status: 'running',
      taskId: 't',
    })
  })

  it('patches one character without touching the others', () => {
    useDramaStore.getState().addProject({
      ...project([]),
      characters: [
        { id: 'a', name: 'A', appearance: 'x' },
        { id: 'b', name: 'B', appearance: 'y' },
      ],
    })

    useDramaStore.getState().updateCharacter('p', 'b', () => ({
      portrait: { status: 'succeeded', url: 'https://cdn/b.png' },
    }))

    const [a, b] = useDramaStore.getState().projects[0].characters
    expect(a).toEqual({ id: 'a', name: 'A', appearance: 'x' })
    expect(b.portrait).toEqual({ status: 'succeeded', url: 'https://cdn/b.png' })
  })
})
