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
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { DRAMA_PROJECT_LIMIT } from '@/features/studio/drama/constants'
import type {
  DramaCharacter,
  DramaImage,
  DramaProject,
  DramaShot,
} from '@/features/studio/drama/types'

type DramaStoreState = {
  projects: DramaProject[]
  activeId: string | null
  /** User the projects belong to; another sign-in on this browser resets them. */
  ownerId: number | null
  ensureOwner: (userId: number) => void
  addProject: (project: DramaProject) => void
  updateProject: (id: string, patch: Partial<DramaProject>) => void
  updateShot: (
    projectId: string,
    shotId: string,
    patch: (shot: DramaShot) => Partial<DramaShot>
  ) => void
  updateCharacter: (
    projectId: string,
    characterId: string,
    patch: (character: DramaCharacter) => Partial<DramaCharacter>
  ) => void
  removeProject: (id: string) => void
  setActive: (id: string | null) => void
}

/** A reload cannot resume an image request, and base64 images exceed the quota. */
function isLostImage(image: DramaImage | undefined): boolean {
  return Boolean(image && (image.ephemeral || image.status === 'running'))
}

/**
 * Shape projects for localStorage. Inline base64 images are dropped (they
 * would exceed the quota), and work cut off by a reload goes back to idle:
 * a running frame request cannot resume, nor can a video submission that has
 * no task id yet. Video tasks with an id keep running so polling resumes.
 */
export function toPersistedProjects(projects: DramaProject[]): DramaProject[] {
  return projects.map((project) => ({
    ...project,
    characters: project.characters.map((character) =>
      isLostImage(character.portrait)
        ? { ...character, portrait: { status: 'idle' as const } }
        : character
    ),
    shots: project.shots.map((shot) => {
      const imageLost = isLostImage(shot.image)
      const videoLost = shot.video.status === 'running' && !shot.video.taskId
      if (!imageLost && !videoLost) return shot
      return {
        ...shot,
        image: imageLost ? { status: 'idle' as const } : shot.image,
        video: videoLost ? { status: 'idle' as const } : shot.video,
      }
    }),
  }))
}

export const useDramaStore = create<DramaStoreState>()(
  persist(
    (set) => ({
      projects: [],
      activeId: null,
      ownerId: null,
      ensureOwner: (userId) =>
        set((state) =>
          state.ownerId === userId
            ? state
            : { ownerId: userId, projects: [], activeId: null }
        ),
      addProject: (project) =>
        set((state) => ({
          projects: [project, ...state.projects].slice(0, DRAMA_PROJECT_LIMIT),
          activeId: project.id,
        })),
      updateProject: (id, patch) =>
        set((state) => ({
          projects: state.projects.map((project) =>
            project.id === id
              ? { ...project, ...patch, updatedAt: Date.now() }
              : project
          ),
        })),
      updateShot: (projectId, shotId, patch) =>
        set((state) => ({
          projects: state.projects.map((project) => {
            if (project.id !== projectId) return project
            return {
              ...project,
              updatedAt: Date.now(),
              shots: project.shots.map((shot) =>
                shot.id === shotId ? { ...shot, ...patch(shot) } : shot
              ),
            }
          }),
        })),
      updateCharacter: (projectId, characterId, patch) =>
        set((state) => ({
          projects: state.projects.map((project) => {
            if (project.id !== projectId) return project
            return {
              ...project,
              updatedAt: Date.now(),
              characters: project.characters.map((character) =>
                character.id === characterId
                  ? { ...character, ...patch(character) }
                  : character
              ),
            }
          }),
        })),
      removeProject: (id) =>
        set((state) => ({
          projects: state.projects.filter((project) => project.id !== id),
          activeId: state.activeId === id ? null : state.activeId,
        })),
      setActive: (id) => set({ activeId: id }),
    }),
    {
      name: 'studio-drama',
      version: 1,
      partialize: (state) => ({
        projects: toPersistedProjects(state.projects),
        activeId: state.activeId,
        ownerId: state.ownerId,
      }),
    }
  )
)
