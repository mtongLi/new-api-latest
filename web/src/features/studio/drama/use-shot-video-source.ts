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
import { useVideoSource } from '../hooks/use-video-source'
import type { StudioJob } from '../types'
import type { DramaProject, DramaShot } from './types'

/**
 * Playable source of a shot clip: the task's result URL, or the gateway
 * content proxy when the task exposes none. Reuses the video view's logic.
 */
export function useShotVideoSource(project: DramaProject, shot: DramaShot) {
  const job: StudioJob = {
    id: shot.id,
    mode: 'video',
    model: project.models.video,
    prompt: shot.visual,
    status: shot.video.status === 'succeeded' ? 'succeeded' : 'running',
    createdAt: 0,
    taskId: shot.video.taskId,
    tokenId: project.tokenId,
    assets: shot.video.url ? [{ url: shot.video.url }] : [],
  }
  return useVideoSource(job)
}
