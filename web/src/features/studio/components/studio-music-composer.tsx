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
import { Music, Sparkles } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'

import { TagInput } from '@/components/tag-input'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

import { MUSIC_STYLE_SUGGESTIONS } from '../constants'
import { STUDIO_ACCENTS } from '../showcase'
import type { MusicGenerationParams } from '../types'

export type MusicComposerDraft = {
  mode: MusicGenerationParams['mode']
  prompt: string
  title?: string
  tags?: string[]
  instrumental?: boolean
}

type StudioMusicComposerProps = {
  disabled?: boolean
  guest?: boolean
  onGuestSubmit?: () => void
  onCreate: (params: MusicGenerationParams, summary: string) => void
  draft?: MusicComposerDraft
  /** Music model the request is submitted with; defaults to Suno. */
  model?: string
}

export function StudioMusicComposer(props: StudioMusicComposerProps) {
  const { t } = useTranslation()
  const draft = props.draft
  const accent = STUDIO_ACCENTS.music
  const [mode, setMode] = useState<MusicGenerationParams['mode']>(
    draft?.mode ?? 'inspiration'
  )
  const [prompt, setPrompt] = useState(draft?.prompt ?? '')
  const [title, setTitle] = useState(draft?.title ?? '')
  const [tags, setTags] = useState<string[]>(draft?.tags ?? [])
  const [instrumental, setInstrumental] = useState(draft?.instrumental ?? false)

  // Custom mode needs lyrics unless it is an instrumental track.
  const canSubmit =
    !props.disabled &&
    prompt.trim() !== '' &&
    (mode === 'inspiration' || instrumental || tags.length > 0)

  const handleGenerate = () => {
    const text = prompt.trim()
    if (!canSubmit || !text) return
    if (props.guest) {
      props.onGuestSubmit?.()
      return
    }
    props.onCreate(
      {
        model: props.model ?? 'suno_music',
        prompt: text,
        mode,
        title: title.trim() || undefined,
        tags: tags.length > 0 ? tags.join(', ') : undefined,
        instrumental,
      },
      [instrumental ? t('Instrumental') : undefined, tags.slice(0, 2).join(' · ')]
        .filter(Boolean)
        .join(' · ') || t('Music')
    )
  }

  const handleModeChange = (value: unknown[]) => {
    const next = value[0]
    if (next === 'inspiration' || next === 'custom') setMode(next)
  }

  return (
    <div
      className='group/composer relative isolate rounded-[14px] p-[1.5px]'
      style={
        {
          '--studio-glow-colors': `${accent.glow[0]}, ${accent.glow[1]}, ${accent.glow[2]}, ${accent.glow[0]}`,
        } as CSSProperties
      }
    >
      <div
        aria-hidden='true'
        className='studio-glow-border absolute inset-0 rounded-[14px] opacity-25 transition-opacity duration-500 group-focus-within/composer:opacity-100'
      />
      <div className='bg-background relative space-y-3 rounded-xl p-3 shadow-[0_18px_60px_-32px_rgba(0,0,0,0.65)]'>
        <div className='flex items-center gap-2'>
          <ToggleGroup
            value={[mode]}
            onValueChange={handleModeChange}
            aria-label={t('Lyric source')}
            size='sm'
          >
            <ToggleGroupItem value='inspiration' className='px-3 text-xs'>
              {t('Inspiration')}
            </ToggleGroupItem>
            <ToggleGroupItem value='custom' className='px-3 text-xs'>
              {t('Custom lyrics')}
            </ToggleGroupItem>
          </ToggleGroup>
          <span className='text-muted-foreground ml-auto hidden items-center gap-1 text-xs sm:flex'>
            <Music className='size-3.5' aria-hidden='true' />
            {t('Each generation returns two versions')}
          </span>
        </div>

        <Textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          disabled={props.disabled}
          aria-label={
            mode === 'inspiration'
              ? t('Describe the song you want')
              : t('Write the lyrics')
          }
          placeholder={
            mode === 'inspiration'
              ? t(
                  'Describe the song you want: mood, story, genre and vocals. Suno writes the lyrics.'
                )
              : t('Write your lyrics here, one line per lyric line.')
          }
          className='min-h-28 resize-y text-sm leading-6'
        />

        {mode === 'custom' && (
          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='space-y-1.5'>
              <Label htmlFor='studio-music-title' className='text-xs'>
                {t('Song title')}
              </Label>
              <Input
                id='studio-music-title'
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                disabled={props.disabled}
                placeholder={t('Optional')}
              />
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>{t('Style tags')}</Label>
              <TagInput
                value={tags}
                onChange={setTags}
                disabled={props.disabled}
                placeholder={t('Add a style tag')}
              />
            </div>
          </div>
        )}

        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-wrap items-center gap-1.5'>
            {MUSIC_STYLE_SUGGESTIONS.slice(0, 6).map((style) => (
              <button
                key={style}
                type='button'
                disabled={props.disabled}
                onClick={() => {
                  setMode('custom')
                  setTags((current) =>
                    current.includes(style) ? current : [...current, style]
                  )
                }}
                className='border-border/70 text-muted-foreground hover:border-foreground/30 hover:text-foreground rounded-full border px-2 py-0.5 text-[11px] transition-colors'
              >
                {style}
              </button>
            ))}
            <label className='text-muted-foreground ml-1 flex items-center gap-1.5 text-xs'>
              <Switch
                checked={instrumental}
                onCheckedChange={setInstrumental}
                disabled={props.disabled}
              />
              {t('Instrumental')}
            </label>
          </div>
          <button
            type='button'
            onClick={handleGenerate}
            disabled={!canSubmit}
            className={cn(
              'studio-shine studio-pan relative inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-lg bg-gradient-to-r px-4 text-sm font-semibold text-white shadow-md transition-[transform,box-shadow] hover:shadow-lg active:scale-95 disabled:bg-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none',
              accent.gradient
            )}
          >
            <Sparkles className='size-4' aria-hidden='true' />
            {t('Generate')}
          </button>
        </div>
      </div>
    </div>
  )
}
