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
import { t } from 'i18next'
import { useCallback, useEffect, useRef } from 'react'
import { toast } from 'sonner'

import { useDramaStore } from '@/stores/studio-drama-store'

import {
  createChatCompletion,
  fetchVideoTask,
  generateImages,
  submitVideo,
} from '../api'
import { VIDEO_POLL_INTERVAL_MS } from '../constants'
import { useStudioTokenKeyResolver } from '../hooks/use-studio-token'
import type { StudioAsset } from '../types'
import {
  DRAMA_IMAGE_CONCURRENCY,
  DRAMA_PORTRAIT_SIZE,
  DRAMA_SIZES,
} from './constants'
import {
  buildCharacterPortraitPrompt,
  buildScriptMessages,
  buildShotImagePrompt,
  buildShotVideoPrompt,
  parseScript,
  shotPortraitReferences,
  type ScriptRequest,
} from './prompts'
import type { DramaProject, DramaShot } from './types'

const TERMINAL_POLL_STATUSES = new Set([400, 401, 403, 404])

/** Failures a text-only retry cannot fix: bad key, no balance, rate limit. */
const NO_FALLBACK_STATUSES = new Set([401, 402, 403, 429])

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : t('Generation failed')
}

/** Run tasks with at most `limit` in flight. */
async function runLimited<T>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<void>
): Promise<void> {
  const queue = [...items]
  const workers = Array.from({ length: Math.min(limit, queue.length) }, () =>
    (async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
        await task(item)
      }
    })()
  )
  await Promise.all(workers)
}

function findProject(id: string): DramaProject | undefined {
  return useDramaStore.getState().projects.find((project) => project.id === id)
}

/**
 * Actions of the short-drama pipeline for one project. Every step calls the
 * regular relay API with the selected token, so it is billed and logged like
 * any other request.
 */
export function useDramaPipeline(
  tokenId: number | undefined,
  apiKey: string | undefined
) {
  const updateProject = useDramaStore((s) => s.updateProject)
  const updateShot = useDramaStore((s) => s.updateShot)
  const updateCharacter = useDramaStore((s) => s.updateCharacter)

  const writeScript = useCallback(
    async (projectId: string, request: ScriptRequest) => {
      const project = findProject(projectId)
      if (!project || !apiKey) return false
      const answer = await createChatCompletion(apiKey, {
        model: project.models.text,
        messages: buildScriptMessages(request),
        temperature: 0.9,
      })
      const script = parseScript(answer)
      updateProject(project.id, {
        title: script.title || project.title,
        synopsis: script.synopsis,
        characters: script.characters.map((character) => ({
          ...character,
          portrait: { status: 'idle' },
        })),
        shots: script.shots.map((shot) => ({
          ...shot,
          image: { status: 'idle' },
          video: { status: 'idle' },
        })),
        stage: 'script',
      })
      return true
    },
    [apiKey, updateProject]
  )

  const generatePortrait = useCallback(
    async (projectId: string, characterId: string) => {
      const project = findProject(projectId)
      const character = project?.characters.find(
        (item) => item.id === characterId
      )
      if (!project || !character || !apiKey) return
      updateCharacter(project.id, characterId, () => ({
        portrait: { status: 'running' },
      }))
      try {
        const [asset] = await generateImages(apiKey, {
          model: project.models.image,
          prompt: buildCharacterPortraitPrompt(project, character),
          size: DRAMA_PORTRAIT_SIZE,
          n: 1,
          references: [],
        })
        updateCharacter(project.id, characterId, () => ({
          portrait: {
            status: 'succeeded',
            url: asset.url,
            ephemeral: asset.ephemeral,
          },
        }))
      } catch (error) {
        updateCharacter(project.id, characterId, () => ({
          portrait: { status: 'failed', error: errorMessage(error) },
        }))
      }
    },
    [apiKey, updateCharacter]
  )

  const generateAllPortraits = useCallback(
    async (projectId: string, onlyMissing: boolean) => {
      const project = findProject(projectId)
      if (!project) return
      const targets = project.characters
        .filter(
          (character) =>
            !onlyMissing || character.portrait?.status !== 'succeeded'
        )
        .map((character) => character.id)
      await runLimited(targets, DRAMA_IMAGE_CONCURRENCY, (characterId) =>
        generatePortrait(projectId, characterId)
      )
    },
    [generatePortrait]
  )

  const generateFrame = useCallback(
    async (projectId: string, shotId: string) => {
      const project = findProject(projectId)
      const shot = project?.shots.find((item) => item.id === shotId)
      if (!project || !shot || !apiKey) return
      updateShot(project.id, shotId, () => ({
        image: { status: 'running' },
        // A new frame invalidates the clip made from the old one.
        video: { status: 'idle' },
      }))
      const request = {
        model: project.models.image,
        size: DRAMA_SIZES[project.aspect].image,
        n: 1,
      }
      const references = shotPortraitReferences(project, shot)
      try {
        let asset: StudioAsset
        try {
          ;[asset] = await generateImages(apiKey, {
            ...request,
            prompt: buildShotImagePrompt(project, shot, references.length > 0),
            references,
          })
        } catch (error) {
          // Image models without an edits endpoint, or portraits the browser
          // cannot fetch, fall back to the written cast description.
          const status = (error as { status?: number }).status
          const retryable = status == null || !NO_FALLBACK_STATUSES.has(status)
          if (references.length === 0 || !retryable) throw error
          ;[asset] = await generateImages(apiKey, {
            ...request,
            prompt: buildShotImagePrompt(project, shot),
            references: [],
          })
        }
        updateShot(project.id, shotId, () => ({
          image: {
            status: 'succeeded',
            url: asset.url,
            ephemeral: asset.ephemeral,
          },
        }))
      } catch (error) {
        updateShot(project.id, shotId, () => ({
          image: { status: 'failed', error: errorMessage(error) },
        }))
      }
    },
    [apiKey, updateShot]
  )

  const generateAllFrames = useCallback(
    async (projectId: string, onlyMissing: boolean) => {
      const project = findProject(projectId)
      if (!project) return
      const targets = project.shots
        .filter((shot) => !onlyMissing || shot.image.status !== 'succeeded')
        .map((shot) => shot.id)
      await runLimited(targets, DRAMA_IMAGE_CONCURRENCY, (shotId) =>
        generateFrame(projectId, shotId)
      )
    },
    [generateFrame]
  )

  const generateClip = useCallback(
    async (projectId: string, shotId: string) => {
      const project = findProject(projectId)
      const shot = project?.shots.find((item) => item.id === shotId)
      if (!project || !shot || !apiKey || tokenId == null) return
      updateShot(project.id, shotId, () => ({ video: { status: 'running' } }))
      if (project.tokenId !== tokenId) updateProject(project.id, { tokenId })
      try {
        const taskId = await submitVideo(apiKey, {
          model: project.models.video,
          prompt: buildShotVideoPrompt(project, shot),
          size: DRAMA_SIZES[project.aspect].video,
          duration: shot.duration,
          image: shot.image.url,
        })
        updateShot(project.id, shotId, () => ({
          video: { status: 'running', taskId },
        }))
      } catch (error) {
        const message = errorMessage(error)
        updateShot(project.id, shotId, () => ({
          video: { status: 'failed', error: message },
        }))
        toast.error(message)
      }
    },
    [apiKey, tokenId, updateProject, updateShot]
  )

  const generateAllClips = useCallback(
    async (projectId: string, onlyMissing: boolean) => {
      const project = findProject(projectId)
      if (!project) return
      for (const shot of project.shots) {
        const done =
          shot.video.status === 'running' || shot.video.status === 'succeeded'
        if ((onlyMissing && done) || shot.image.status !== 'succeeded') continue
        // Submissions are sequential so a quota error stops early.
        await generateClip(projectId, shot.id)
        const latest = findProject(project.id)?.shots.find(
          (item) => item.id === shot.id
        )
        if (latest?.video.status === 'failed') break
      }
    },
    [generateClip]
  )

  return {
    writeScript,
    generatePortrait,
    generateAllPortraits,
    generateFrame,
    generateAllFrames,
    generateClip,
    generateAllClips,
  }
}

function isPolling(shot: DramaShot): boolean {
  return shot.video.status === 'running' && Boolean(shot.video.taskId)
}

/** Keep every submitted shot video of every project in sync. */
export function useDramaVideoPolling(enabled: boolean) {
  const projects = useDramaStore((s) => s.projects)
  const updateShot = useDramaStore((s) => s.updateShot)
  const resolveKey = useStudioTokenKeyResolver()
  const projectsRef = useRef(projects)
  projectsRef.current = projects
  const active =
    enabled &&
    projects.some(
      (project) => project.tokenId != null && project.shots.some(isPolling)
    )

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    let polling = false

    const poll = async () => {
      if (polling) return
      polling = true
      try {
        for (const project of projectsRef.current) {
          if (project.tokenId == null) continue
          for (const shot of project.shots.filter(isPolling)) {
            try {
              const key = await resolveKey(project.tokenId)
              const snapshot = await fetchVideoTask(
                key,
                shot.video.taskId as string,
                controller.signal
              )
              updateShot(project.id, shot.id, (current) => ({
                video: {
                  ...current.video,
                  status:
                    snapshot.status === 'pending' ? 'running' : snapshot.status,
                  progress: snapshot.progress,
                  url: snapshot.url ?? current.video.url,
                  error:
                    snapshot.status === 'failed'
                      ? (snapshot.error ?? t('Generation failed'))
                      : undefined,
                },
              }))
            } catch (error) {
              if (controller.signal.aborted) return
              const status = (error as { status?: number }).status
              if (status != null && TERMINAL_POLL_STATUSES.has(status)) {
                updateShot(project.id, shot.id, (current) => ({
                  video: {
                    ...current.video,
                    status: 'failed',
                    error: errorMessage(error),
                  },
                }))
              }
            }
          }
        }
      } finally {
        polling = false
      }
    }

    void poll()
    const timer = window.setInterval(() => void poll(), VIDEO_POLL_INTERVAL_MS)
    return () => {
      controller.abort()
      window.clearInterval(timer)
    }
  }, [active, resolveKey, updateShot])
}
