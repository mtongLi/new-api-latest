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
import type { ChatMessage } from '../api'
import {
  DRAMA_SHOT_DURATION_MAX,
  DRAMA_SHOT_DURATION_MIN,
  DRAMA_STYLES,
} from './constants'
import type {
  DramaAspect,
  DramaCharacter,
  DramaProject,
  DramaScript,
  DramaShot,
} from './types'

// Screenwriting rules follow common vertical short-drama practice: a hook in
// the first shot, one escalating conflict, a twist, and a cliffhanger; every
// shot is one camera setup that a 3-10 second clip can show.
const SCRIPT_SYSTEM_PROMPT = `You are an award-winning short-drama screenwriter and storyboard artist.
Write a complete micro drama as a shot list that an AI image model and an AI video model will turn into film.

Story rules:
- Shot 1 is a hook: a striking image or line that makes viewers stop scrolling within 3 seconds.
- Build one clear conflict that escalates, deliver a twist near the end, and end on an emotional payoff or cliffhanger.
- Keep the cast small (1-4 named characters). Show, don't tell; dialogue is short and punchy (max 20 words per line).

Character rules:
- For every character write a fixed visual bible: age, gender, ethnicity, face, hair, build, and one signature outfit with colors.
- Never change a character's outfit or look between shots unless the story requires it.

Shot rules:
- Each shot is ONE camera setup and ONE continuous action that fits in ${DRAMA_SHOT_DURATION_MIN}-${DRAMA_SHOT_DURATION_MAX} seconds.
- "visual" is an image prompt: who is in frame, what they do, setting, time of day, lighting, mood. Name characters exactly as in the cast. No camera words here.
- "camera" is a shot size plus movement, e.g. "Close-up, slow push in", "Wide shot, static", "Medium shot, handheld follow" (written in the output language).
- Vary shot sizes (wide, medium, close-up, extreme close-up) and keep spatial continuity between consecutive shots.
- "dialogue" and "speaker" are empty for silent shots.

Output ONLY a JSON object, no markdown, matching:
{"title": string, "synopsis": string, "characters": [{"name": string, "appearance": string}], "shots": [{"visual": string, "camera": string, "dialogue": string, "speaker": string, "duration": number, "characters": [string]}]}
Write every string value (title, synopsis, character names, appearance, visual, camera, dialogue, speaker) in the output language the user names; only the JSON keys stay in English. Use the same character name everywhere it appears.`

export type ScriptRequest = {
  logline: string
  genre: string
  style: string
  aspect: DramaAspect
  shotCount: number
  /** Language name for title, synopsis and dialogue, e.g. "Simplified Chinese". */
  language: string
}

export function buildScriptMessages(request: ScriptRequest): ChatMessage[] {
  const orientation =
    request.aspect === '9:16'
      ? 'vertical 9:16 for phones'
      : 'horizontal 16:9 widescreen'
  return [
    { role: 'system', content: SCRIPT_SYSTEM_PROMPT },
    {
      role: 'user',
      content: [
        `Story idea: ${request.logline}`,
        `Genre: ${request.genre}`,
        `Visual style: ${stylePrompt(request.style)}`,
        `Frame: ${orientation}`,
        `Number of shots: exactly ${request.shotCount}`,
        `Output language: ${request.language}`,
      ].join('\n'),
    },
  ]
}

function stylePrompt(style: string): string {
  return DRAMA_STYLES.find((item) => item.value === style)?.prompt ?? style
}

/** Pull the first JSON object out of a model answer, tolerating fences and prose. */
export function extractJsonObject(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  const candidate = fenced ? fenced[1] : text
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('No JSON object found')
  return JSON.parse(candidate.slice(start, end + 1)) as unknown
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function clampDuration(value: unknown): number {
  const seconds = Math.round(Number(value))
  if (!Number.isFinite(seconds)) return 5
  return Math.min(
    DRAMA_SHOT_DURATION_MAX,
    Math.max(DRAMA_SHOT_DURATION_MIN, seconds)
  )
}

let idCounter = 0
export function createDramaId(prefix: string): string {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/**
 * Validate a model answer and turn it into a script. Unknown character names
 * in a shot are dropped; shots without a visual description are skipped.
 */
export function parseScript(answer: string): DramaScript {
  const raw = extractJsonObject(answer) as Record<string, unknown> | null
  if (!raw || typeof raw !== 'object') throw new Error('Invalid script')

  const characters: DramaCharacter[] = []
  for (const item of Array.isArray(raw.characters) ? raw.characters : []) {
    const record = item as Record<string, unknown>
    const name = text(record?.name)
    if (!name || characters.some((c) => c.name === name)) continue
    characters.push({
      id: createDramaId('char'),
      name,
      appearance: text(record.appearance),
    })
  }

  const idByName = new Map(characters.map((c) => [c.name, c.id]))
  const shots: DramaScript['shots'] = []
  for (const item of Array.isArray(raw.shots) ? raw.shots : []) {
    const record = item as Record<string, unknown>
    const visual = text(record?.visual)
    if (!visual) continue
    const names = Array.isArray(record.characters) ? record.characters : []
    shots.push({
      id: createDramaId('shot'),
      visual,
      camera: text(record.camera),
      dialogue: text(record.dialogue),
      speaker: text(record.speaker),
      duration: clampDuration(record.duration),
      characterIds: names
        .map((name) => idByName.get(text(name)))
        .filter((id): id is string => Boolean(id)),
    })
  }
  if (shots.length === 0) throw new Error('The script contains no shots')

  return {
    title: text(raw.title),
    synopsis: text(raw.synopsis),
    characters,
    shots,
  }
}

function castLine(project: DramaProject, shot: DramaShot): string {
  const cast = project.characters.filter((character) =>
    shot.characterIds.includes(character.id)
  )
  return cast
    .filter((character) => character.appearance)
    .map((character) => `${character.name}: ${character.appearance}`)
    .join('; ')
}

/**
 * Character design sheet: one person, full body plus a face close-up on a
 * plain background, so the image works as a clean identity reference for
 * every later frame.
 */
export function buildCharacterPortraitPrompt(
  project: DramaProject,
  character: DramaCharacter
): string {
  const parts = [
    `Character design sheet of ${character.name}.`,
    character.appearance ? `${character.appearance}.` : '',
    'One person only: a full-body front view standing in a neutral pose next to a head-and-shoulders close-up of the same face.',
    'Plain light grey studio background, even soft lighting, the whole outfit clearly visible.',
    `Style: ${stylePrompt(project.style)}.`,
    'No text, no labels, no watermark.',
  ]
  return parts.filter(Boolean).join(' ')
}

/** Portrait URLs of the characters visible in a shot, for reference images. */
export function shotPortraitReferences(
  project: DramaProject,
  shot: DramaShot
): string[] {
  return project.characters
    .filter((character) => shot.characterIds.includes(character.id))
    .map((character) =>
      character.portrait?.status === 'succeeded' ? character.portrait.url : undefined
    )
    .filter((url): url is string => Boolean(url))
}

/**
 * First-frame prompt: style, shot, action and the fixed look of every visible
 * character, so the same person looks the same across shots. With reference
 * images attached, the prompt also tells the model what they are.
 */
export function buildShotImagePrompt(
  project: DramaProject,
  shot: DramaShot,
  withReferences = false
): string {
  const cast = castLine(project, shot)
  const parts = [
    shot.camera ? `${shot.camera}.` : '',
    shot.visual,
    cast ? `Characters: ${cast}.` : '',
    withReferences
      ? 'The reference images are character design sheets: keep each character\'s face, hair and outfit identical to them, but compose a new scene and do not copy their background or pose.'
      : '',
    `Style: ${stylePrompt(project.style)}.`,
    project.aspect === '9:16'
      ? 'Vertical composition, subject centered for a phone screen.'
      : 'Widescreen composition.',
    'Single frame, no text, no subtitles, no watermark, no split panels.',
  ]
  return parts.filter(Boolean).join(' ')
}

/**
 * Image-to-video prompt. The first frame already fixes the look, so the
 * prompt describes motion: the action, the camera move and the mood.
 */
export function buildShotVideoPrompt(
  project: DramaProject,
  shot: DramaShot
): string {
  const parts = [
    shot.visual,
    shot.camera ? `Camera: ${shot.camera}.` : '',
    shot.dialogue && shot.speaker
      ? `${shot.speaker} speaks with matching expression and lip movement.`
      : '',
    `Style: ${stylePrompt(project.style)}.`,
    'Smooth natural motion, consistent characters, no text on screen.',
  ]
  return parts.filter(Boolean).join(' ')
}

/** Plain-text screenplay for copying or sharing. */
export function formatScreenplay(project: DramaProject): string {
  const lines = [project.title || project.logline, '', project.synopsis, '']
  for (const character of project.characters) {
    lines.push(`- ${character.name}: ${character.appearance}`)
  }
  project.shots.forEach((shot, index) => {
    lines.push(
      '',
      `#${index + 1} (${shot.duration}s) ${shot.camera}`,
      shot.visual
    )
    if (shot.dialogue) {
      lines.push(`${shot.speaker ? `${shot.speaker}: ` : ''}${shot.dialogue}`)
    }
  })
  return lines.join('\n').trim()
}
