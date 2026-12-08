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

/** Pipeline stages, in order. */
export type DramaStage =
  | 'idea'
  | 'script'
  | 'cast'
  | 'storyboard'
  | 'shots'
  | 'final'

export type DramaAspect = '9:16' | '16:9'

export type DramaAssetStatus = 'idle' | 'running' | 'succeeded' | 'failed'

/** A generated still: a character portrait or a shot's first frame. */
export type DramaImage = {
  status: DramaAssetStatus
  url?: string
  /** Data URLs are not persisted. */
  ephemeral?: boolean
  error?: string
}

export type DramaCharacter = {
  id: string
  name: string
  /** Fixed visual bible reused in every frame prompt for consistency. */
  appearance: string
  /** Character design sheet, passed as a reference image to every frame. */
  portrait?: DramaImage
}

export type DramaShot = {
  id: string
  /** What the frame shows: setting, characters, action, light. */
  visual: string
  /** Shot size and camera movement, e.g. "Close-up, slow push in". */
  camera: string
  /** Line spoken in this shot; empty for silent shots. */
  dialogue: string
  speaker: string
  /** Seconds, clamped to what video models accept. */
  duration: number
  /** Ids of characters visible in the frame. */
  characterIds: string[]
  image: DramaImage
  video: {
    status: DramaAssetStatus
    taskId?: string
    url?: string
    progress?: string
    error?: string
  }
}

export type DramaModels = {
  text: string
  image: string
  video: string
}

export type DramaProject = {
  id: string
  title: string
  logline: string
  genre: string
  style: string
  aspect: DramaAspect
  shotCount: number
  synopsis: string
  characters: DramaCharacter[]
  shots: DramaShot[]
  stage: DramaStage
  models: DramaModels
  /** Token that submitted the video tasks; polling reuses it. */
  tokenId?: number
  createdAt: number
  updatedAt: number
}

/** The script a text model returns, before assets are attached. */
export type DramaScript = {
  title: string
  synopsis: string
  characters: DramaCharacter[]
  shots: Pick<
    DramaShot,
    'id' | 'visual' | 'camera' | 'dialogue' | 'speaker' | 'duration' | 'characterIds'
  >[]
}
