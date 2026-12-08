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
import {
  BookOpenText,
  Clapperboard,
  ImageIcon,
  Play,
  ScrollText,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'

import type { DramaAspect, DramaStage } from './types'

/** Pipeline steps; labels are i18n keys. */
export const DRAMA_STAGES: {
  value: DramaStage
  labelKey: string
  icon: LucideIcon
}[] = [
  { value: 'idea', labelKey: 'Story idea', icon: BookOpenText },
  { value: 'script', labelKey: 'Script and shots', icon: ScrollText },
  { value: 'cast', labelKey: 'Character portraits', icon: UsersRound },
  { value: 'storyboard', labelKey: 'Storyboard images', icon: ImageIcon },
  { value: 'shots', labelKey: 'Shot videos', icon: Clapperboard },
  { value: 'final', labelKey: 'Final cut', icon: Play },
]

/** Genre presets; `value` goes into the prompt, `labelKey` is shown. */
export const DRAMA_GENRES = [
  { value: 'romance', labelKey: 'Romance' },
  { value: 'suspense thriller', labelKey: 'Suspense' },
  { value: 'comedy', labelKey: 'Comedy' },
  { value: 'revenge drama', labelKey: 'Revenge' },
  { value: 'fantasy', labelKey: 'Fantasy' },
  { value: 'sci-fi', labelKey: 'Sci-fi' },
  { value: 'ancient Chinese costume drama', labelKey: 'Costume drama' },
  { value: 'warm slice of life', labelKey: 'Slice of life' },
] as const

/**
 * Visual style presets. `prompt` is appended to every frame prompt so the
 * whole drama shares one look.
 */
export const DRAMA_STYLES = [
  {
    value: 'cinematic',
    labelKey: 'Cinematic live action',
    prompt:
      'cinematic live-action film still, photorealistic, anamorphic lens, shallow depth of field, natural skin texture, film grain, professional color grading',
  },
  {
    value: 'anime',
    labelKey: 'Japanese anime',
    prompt:
      'high-quality Japanese anime key frame, clean line art, cel shading, vibrant colors, detailed background art',
  },
  {
    value: '3d',
    labelKey: '3D animation',
    prompt:
      'stylized 3D animated film frame, Pixar-like character design, soft global illumination, subsurface scattering, rich textures',
  },
  {
    value: 'guofeng',
    labelKey: 'Chinese ink style',
    prompt:
      'Chinese guofeng illustration, ink wash textures, elegant flowing fabrics, muted palette with red accents, painterly lighting',
  },
] as const

export type DramaStyleValue = (typeof DRAMA_STYLES)[number]['value']

/** Character design sheets are square regardless of the drama aspect. */
export const DRAMA_PORTRAIT_SIZE = '1024x1024'

/** Output sizes per aspect for the image and video steps. */
export const DRAMA_SIZES: Record<
  DramaAspect,
  { image: string; video: string }
> = {
  '9:16': { image: '1024x1792', video: '720x1280' },
  '16:9': { image: '1792x1024', video: '1280x720' },
}

export const DRAMA_SHOT_MIN = 4
export const DRAMA_SHOT_MAX = 12
export const DRAMA_DEFAULT_SHOTS = 6

/** Video models accept short clips; durations are clamped into this range. */
export const DRAMA_SHOT_DURATION_MIN = 3
export const DRAMA_SHOT_DURATION_MAX = 10

/** Parallel image requests while generating a storyboard. */
export const DRAMA_IMAGE_CONCURRENCY = 2

export const DRAMA_PROJECT_LIMIT = 20

/** Curated story ideas; both fields are i18n keys. */
export const DRAMA_IDEAS: {
  id: string
  titleKey: string
  loglineKey: string
  genre: string
  style: DramaStyleValue
}[] = [
  {
    id: 'ceo',
    titleKey: 'The delivery girl is the heiress',
    loglineKey:
      'A food delivery girl is humiliated by a rich client, then revealed as the heiress of the company that owns his building.',
    genre: 'revenge drama',
    style: 'cinematic',
  },
  {
    id: 'time-loop',
    titleKey: 'The last train loop',
    loglineKey:
      'A commuter keeps waking up on the same midnight subway train and must find who on board will cause the crash.',
    genre: 'suspense thriller',
    style: 'cinematic',
  },
  {
    id: 'cat-cafe',
    titleKey: 'The cat who matchmakes',
    loglineKey:
      'A stray cat in a small café keeps knocking things over to bring two shy regulars together.',
    genre: 'warm slice of life',
    style: '3d',
  },
  {
    id: 'swordswoman',
    titleKey: 'The blind swordswoman',
    loglineKey:
      'A blind tea-house girl is secretly the swordswoman the whole jianghu is hunting, and tonight they found her.',
    genre: 'ancient Chinese costume drama',
    style: 'guofeng',
  },
  {
    id: 'robot',
    titleKey: 'Robot learns to lie',
    loglineKey:
      'A household robot tells its first lie to protect a little girl from bad news, and starts to wonder if it is human.',
    genre: 'sci-fi',
    style: 'anime',
  },
  {
    id: 'wrong-chat',
    titleKey: 'Wrong group chat',
    loglineKey:
      'An intern accidentally sends her rant about the boss to the company-wide group chat, two minutes before his speech.',
    genre: 'comedy',
    style: 'cinematic',
  },
]
