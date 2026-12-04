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

import {
  extractErrorMessage,
  extractImageAssets,
  extractMusicTaskId,
  extractVideoTaskId,
  extractYinchaoMusicTaskId,
  parseMusicTask,
  parseVideoTask,
  parseYinchaoMusicTask,
} from './lib/responses'
import {
  YINCHAO_INSTRUMENTAL_PATH,
  YINCHAO_MODEL_VERSION,
  YINCHAO_MUSIC_MODEL,
  YINCHAO_SONG_PATH,
  YINCHAO_TASK_QUERY_PATH,
} from './constants'
import type {
  ImageGenerationParams,
  MusicGenerationParams,
  MusicTaskSnapshot,
  StudioAsset,
  VideoGenerationParams,
  VideoTaskSnapshot,
} from './types'

// Relay endpoints authenticate with the selected API token, so these calls use
// fetch directly instead of the console axios instance, whose interceptors
// treat a 401 as an expired browser session.

export class StudioRequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'StudioRequestError'
    this.status = status
  }
}

function authHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}` }
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

async function relayRequest(
  apiKey: string,
  path: string,
  init: RequestInit & { signal?: AbortSignal } = {}
): Promise<unknown> {
  const response = await fetch(path, {
    ...init,
    headers: { ...authHeaders(apiKey), ...init.headers },
  })
  const body = await readBody(response)
  if (!response.ok) {
    throw new StudioRequestError(
      extractErrorMessage(body) ??
        t('Request failed with status {{status}}', {
          status: response.status,
        }),
      response.status
    )
  }
  return body
}

/** List model ids the token is allowed to call. */
export async function listTokenModels(
  apiKey: string,
  signal?: AbortSignal
): Promise<string[]> {
  const body = await relayRequest(apiKey, '/v1/models', { signal })
  const items = (body as { data?: unknown })?.data
  if (!Array.isArray(items)) return []
  return items
    .map((item) => (item as { id?: unknown })?.id)
    .filter((id): id is string => typeof id === 'string' && id !== '')
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl)
  return response.blob()
}

/**
 * Create images. Reference images switch the request to the edits endpoint
 * (multipart), otherwise the JSON generations endpoint is used.
 */
export async function generateImages(
  apiKey: string,
  params: ImageGenerationParams,
  signal?: AbortSignal
): Promise<StudioAsset[]> {
  let body: unknown
  if (params.references.length > 0) {
    const form = new FormData()
    form.append('model', params.model)
    form.append('prompt', params.prompt)
    form.append('n', String(params.n))
    form.append('size', params.size)
    const field = params.references.length > 1 ? 'image[]' : 'image'
    const blobs = await Promise.all(params.references.map(dataUrlToBlob))
    blobs.forEach((blob, index) => {
      const extension = blob.type.split('/')[1] || 'png'
      form.append(field, blob, `reference-${index + 1}.${extension}`)
    })
    body = await relayRequest(apiKey, '/v1/images/edits', {
      method: 'POST',
      body: form,
      signal,
    })
  } else {
    body = await relayRequest(apiKey, '/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: params.model,
        prompt: params.prompt,
        n: params.n,
        size: params.size,
      }),
      signal,
    })
  }

  const assets = extractImageAssets(body)
  if (assets.length === 0) {
    throw new StudioRequestError(
      extractErrorMessage(body) ?? t('The response contained no images'),
      200
    )
  }
  return assets
}

/**
 * Submit a video task and return its gateway task id. Status is still read
 * from `/v1/video/generations/:id`, the generic task query for every task.
 */
export async function submitVideo(
  apiKey: string,
  params: VideoGenerationParams
): Promise<string> {
  const payload: Record<string, unknown> = {
    model: params.model,
    prompt: params.prompt,
    size: params.size,
    duration: params.duration,
    // OpenAI video protocol field; models that read `duration` ignore it.
    seconds: String(params.duration),
  }
  if (params.image) payload.images = [params.image]

  // `/v1/videos` is the OpenAI video protocol endpoint. Task plugins (for
  // example Alibaba Wan) only claim models there, and models no plugin claims
  // fall back to the built-in task relay, so it serves both kinds.
  const body = await relayRequest(apiKey, '/v1/videos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const taskId = extractVideoTaskId(body)
  if (!taskId) {
    throw new StudioRequestError(
      extractErrorMessage(body) ?? t('The response contained no task id'),
      200
    )
  }
  return taskId
}

export async function fetchVideoTask(
  apiKey: string,
  taskId: string,
  signal?: AbortSignal
): Promise<VideoTaskSnapshot> {
  const body = await relayRequest(
    apiKey,
    `/v1/video/generations/${encodeURIComponent(taskId)}`,
    { signal }
  )
  return parseVideoTask(body)
}

/**
 * Download a finished video through the gateway content proxy.
 * The caller owns the returned object URL and must revoke it.
 */
export async function fetchVideoContentUrl(
  apiKey: string,
  taskId: string,
  signal?: AbortSignal
): Promise<string> {
  const response = await fetch(
    `/v1/videos/${encodeURIComponent(taskId)}/content`,
    { headers: authHeaders(apiKey), signal }
  )
  if (!response.ok) {
    const body = await readBody(response)
    throw new StudioRequestError(
      extractErrorMessage(body) ??
        t('Request failed with status {{status}}', {
          status: response.status,
        }),
      response.status
    )
  }
  return URL.createObjectURL(await response.blob())
}

/** Whether a model is served by the 音潮 (YinChao) task plugin. */
export function isYinchaoMusicModel(model: string): boolean {
  return model === YINCHAO_MUSIC_MODEL
}

/**
 * 音潮 takes a style description in `prompt` and the lyrics in `lyric`. Our
 * composer folds both into one text box plus tags, so custom mode sends the
 * tags (or title) as the description and the typed text as the lyrics.
 */
function yinchaoMusicPayload(
  params: MusicGenerationParams,
  instrumental: boolean
): Record<string, unknown> {
  const style = params.tags?.trim() || params.title?.trim()
  const description = params.mode === 'custom' ? (style ?? params.prompt) : params.prompt
  if (instrumental) {
    return {
      model: YINCHAO_MODEL_VERSION,
      prompt: description,
      n: 2,
    }
  }
  const payload: Record<string, unknown> = {
    model: YINCHAO_MODEL_VERSION,
    task_type: 'normal',
    prompt: description,
    n: 2,
  }
  if (params.mode === 'custom') payload.lyric = params.prompt
  return payload
}

/**
 * Submit a song task and return its task id.
 *
 * `incho_music` goes to the 音潮 task plugin with the vendor's own request
 * shape; every other model goes to the Suno plugin, whose `gpt_description_prompt`
 * drives inspiration mode, `prompt` carries custom lyrics and `tags` the styles.
 */
export async function submitMusic(
  apiKey: string,
  params: MusicGenerationParams
): Promise<string> {
  if (isYinchaoMusicModel(params.model)) {
    const path = params.instrumental
      ? YINCHAO_INSTRUMENTAL_PATH
      : YINCHAO_SONG_PATH
    const body = await relayRequest(apiKey, path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(yinchaoMusicPayload(params, params.instrumental)),
    })
    const taskId = extractYinchaoMusicTaskId(body)
    if (!taskId) {
      throw new StudioRequestError(
        extractErrorMessage(body) ?? t('The response contained no task id'),
        200
      )
    }
    return taskId
  }

  const payload: Record<string, unknown> = {
    mv: 'chirp-v3-0',
    make_instrumental: params.instrumental,
  }
  if (params.mode === 'inspiration') {
    payload.gpt_description_prompt = params.prompt
  } else {
    payload.prompt = params.prompt
    if (params.tags) payload.tags = params.tags
  }
  if (params.title) payload.title = params.title

  const body = await relayRequest(apiKey, '/suno/submit/music', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const taskId = extractMusicTaskId(body)
  if (!taskId) {
    throw new StudioRequestError(
      extractErrorMessage(body) ?? t('The response contained no task id'),
      200
    )
  }
  return taskId
}

/** Read a music task; the model decides which plugin answers. */
export async function fetchMusicTask(
  apiKey: string,
  model: string,
  taskId: string,
  signal?: AbortSignal
): Promise<MusicTaskSnapshot> {
  if (isYinchaoMusicModel(model)) {
    const query = new URLSearchParams({ task_id: taskId })
    const body = await relayRequest(
      apiKey,
      `${YINCHAO_TASK_QUERY_PATH}?${query.toString()}`,
      { signal }
    )
    return parseYinchaoMusicTask(body)
  }
  const body = await relayRequest(
    apiKey,
    `/suno/fetch/${encodeURIComponent(taskId)}`,
    { signal }
  )
  return parseMusicTask(body)
}

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

/** Non-streaming chat completion; returns the assistant's text. */
export async function createChatCompletion(
  apiKey: string,
  params: { model: string; messages: ChatMessage[]; temperature?: number },
  signal?: AbortSignal
): Promise<string> {
  const body = await relayRequest(apiKey, '/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      temperature: params.temperature,
      stream: false,
    }),
    signal,
  })
  const choices = (body as { choices?: unknown })?.choices
  const first = Array.isArray(choices) ? choices[0] : undefined
  const content = (first as { message?: { content?: unknown } } | undefined)
    ?.message?.content
  if (typeof content === 'string' && content.trim() !== '') return content
  throw new StudioRequestError(
    extractErrorMessage(body) ?? t('The model returned an empty answer'),
    200
  )
}
