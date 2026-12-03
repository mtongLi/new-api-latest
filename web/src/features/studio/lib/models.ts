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
import { IMAGE_ENDPOINT_TYPE, VIDEO_ENDPOINT_TYPE } from '../constants'
import type { StudioModelKind } from '../types'

export type StudioCatalogEntry = {
  model_name: string
  supported_endpoint_types?: string[]
}

export type StudioModelGroups = Record<StudioModelKind, string[]>

// Names that always mean a video model, even when the catalog lists the model
// under other endpoint types.
const FORCED_VIDEO_NAME_PATTERN = /(video|seedance)/i

/** Whether a model name marks it as a video model regardless of the catalog. */
export function isForcedVideoModel(name: string): boolean {
  return FORCED_VIDEO_NAME_PATTERN.test(name)
}

// Music models are served by the Suno plugin, which no catalog type describes.
const MUSIC_NAME_PATTERN = /(suno|music)/i

/** Whether a model name marks it as a music model. */
export function isMusicModel(name: string): boolean {
  return MUSIC_NAME_PATTERN.test(name)
}

// Used only when the model catalog has no endpoint metadata for a model,
// e.g. the public model square is disabled.
const VIDEO_NAME_PATTERN =
  /(video|sora|veo|kling|hailuo|seedance|vidu|pixverse|runway|luma|wan2?\.?\d*-(t2v|i2v)|ltx)/i
const IMAGE_NAME_PATTERN =
  /(image|dall-?e|flux|imagen|seedream|midjourney|ideogram|recraft|stable-?diffusion|sdxl|kolors|hidream|nano-banana)/i

function kindFromEndpoints(types: string[]): StudioModelKind | null {
  if (types.includes(VIDEO_ENDPOINT_TYPE)) return 'video'
  if (types.includes(IMAGE_ENDPOINT_TYPE)) return 'image'
  return null
}

function kindFromName(name: string): StudioModelKind | null {
  if (VIDEO_NAME_PATTERN.test(name)) return 'video'
  if (IMAGE_NAME_PATTERN.test(name)) return 'image'
  return null
}

function endpointsByModelName(
  catalog: StudioCatalogEntry[] | null | undefined
): Map<string, string[]> {
  const endpointsByModel = new Map<string, string[]>()
  for (const entry of catalog ?? []) {
    if (entry.supported_endpoint_types?.length) {
      endpointsByModel.set(entry.model_name, entry.supported_endpoint_types)
    }
  }
  return endpointsByModel
}

/**
 * Media kind of a model, the single rule behind the image and video pages.
 *
 * Names containing "video" or "seedance" are always video models, and names
 * containing "suno" or "music" are always music models. Otherwise catalog
 * endpoint types win; models missing from the catalog fall back to a name
 * heuristic. `null` means the model is none of them.
 */
function mediaKindOf(
  name: string,
  endpointsByModel: Map<string, string[]>
): StudioModelKind | null {
  if (isForcedVideoModel(name)) return 'video'
  if (isMusicModel(name)) return 'music'
  const endpoints = endpointsByModel.get(name)
  return endpoints ? kindFromEndpoints(endpoints) : kindFromName(name)
}

// Endpoint types served by the chat playground.
const TEXT_ENDPOINT_TYPES = new Set([
  'openai',
  'openai-response',
  'anthropic',
  'gemini',
])

/**
 * Keep the models usable for text chat. Every model the image or video page
 * would list is dropped, as is a model the catalog describes only with
 * non-chat endpoints (embeddings, rerank, ...). Other models without catalog
 * metadata are kept because chat is the default endpoint.
 */
export function selectTextModels<T extends string | { value: string }>(
  models: T[],
  catalog: StudioCatalogEntry[] | null | undefined
): T[] {
  const endpointsByModel = endpointsByModelName(catalog)
  return models.filter((model) => {
    const name = typeof model === 'string' ? model : model.value
    if (mediaKindOf(name, endpointsByModel)) return false
    const endpoints = endpointsByModel.get(name)
    return !endpoints || endpoints.some((type) => TEXT_ENDPOINT_TYPES.has(type))
  })
}

/**
 * Split the models a token may call into image and video groups.
 *
 * See `mediaKindOf` for the rule; models that are neither are excluded.
 */
export function classifyStudioModels(
  availableModels: string[],
  catalog: StudioCatalogEntry[] | null | undefined
): StudioModelGroups {
  const endpointsByModel = endpointsByModelName(catalog)

  const groups: StudioModelGroups = { image: [], video: [], music: [] }
  const seen = new Set<string>()
  for (const name of availableModels) {
    if (!name || seen.has(name)) continue
    seen.add(name)
    const kind = mediaKindOf(name, endpointsByModel)
    if (kind) groups[kind].push(name)
  }
  groups.image.sort((a, b) => a.localeCompare(b))
  groups.video.sort((a, b) => a.localeCompare(b))
  groups.music.sort((a, b) => a.localeCompare(b))
  return groups
}
