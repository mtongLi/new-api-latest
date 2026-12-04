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
import { Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { Textarea } from '@/components/ui/textarea'
import { CARD_ITEM_VARIANTS, CARD_STAGGER_VARIANTS } from '@/lib/motion'
import { cn } from '@/lib/utils'

import { StudioOptionSelect } from '../../components/studio-option-select'
import { STUDIO_ACCENTS } from '../../showcase'
import {
  DRAMA_DEFAULT_SHOTS,
  DRAMA_GENRES,
  DRAMA_IDEAS,
  DRAMA_SHOT_MAX,
  DRAMA_SHOT_MIN,
  DRAMA_STYLES,
  type DramaStyleValue,
} from '../constants'
import type { DramaAspect, DramaModels } from '../types'

export type DramaSetupValues = {
  logline: string
  genre: string
  style: DramaStyleValue
  aspect: DramaAspect
  shotCount: number
  models: DramaModels
}

type DramaSetupFormProps = {
  models: { text: string[]; image: string[]; video: string[] }
  defaults?: Partial<DramaSetupValues>
  disabled?: boolean
  /** Visitor mode: models are not needed, starting asks to sign in. */
  guest?: boolean
  onStart: (values: DramaSetupValues) => void
}

export function DramaSetupForm(props: DramaSetupFormProps) {
  const { t } = useTranslation()
  const accent = STUDIO_ACCENTS.drama
  const [logline, setLogline] = useState(props.defaults?.logline ?? '')
  const [genre, setGenre] = useState(props.defaults?.genre ?? 'romance')
  const [style, setStyle] = useState<DramaStyleValue>(
    props.defaults?.style ?? 'cinematic'
  )
  const [aspect, setAspect] = useState<DramaAspect>(
    props.defaults?.aspect ?? '9:16'
  )
  const [shotCount, setShotCount] = useState(
    props.defaults?.shotCount ?? DRAMA_DEFAULT_SHOTS
  )
  const [textModel, setTextModel] = useState(
    props.defaults?.models?.text ?? props.models.text[0] ?? ''
  )
  const [imageModel, setImageModel] = useState(
    props.defaults?.models?.image ?? props.models.image[0] ?? ''
  )
  const [videoModel, setVideoModel] = useState(
    props.defaults?.models?.video ?? props.models.video[0] ?? ''
  )

  const ready =
    logline.trim() !== '' &&
    (props.guest ||
      (textModel !== '' && imageModel !== '' && videoModel !== ''))
  const modelPlaceholder = props.guest
    ? t('Sign in to see the models available to you.')
    : t('No model available')

  const genreItems = DRAMA_GENRES.map((item) => ({
    value: item.value,
    label: t(item.labelKey),
  }))
  const styleItems = DRAMA_STYLES.map((item) => ({
    value: item.value,
    label: t(item.labelKey),
  }))
  const aspectItems = [
    { value: '9:16', label: t('Vertical 9:16') },
    { value: '16:9', label: t('Widescreen 16:9') },
  ]
  const shotItems = Array.from(
    { length: DRAMA_SHOT_MAX - DRAMA_SHOT_MIN + 1 },
    (_, index) => {
      const count = DRAMA_SHOT_MIN + index
      return { value: String(count), label: t('{{count}} shots', { count }) }
    }
  )
  const modelItems = (names: string[]) =>
    names.map((name) => ({ value: name, label: name }))

  const field = (label: string, control: ReactNode) => (
    <div className='space-y-1.5'>
      <span className='text-muted-foreground block text-xs'>{label}</span>
      {control}
    </div>
  )

  return (
    <div className='space-y-5'>
      <div className='space-y-1.5'>
        <label htmlFor='drama-logline' className='text-sm font-medium'>
          {t('Story idea')}
        </label>
        <Textarea
          id='drama-logline'
          value={logline}
          onChange={(event) => setLogline(event.target.value)}
          disabled={props.disabled}
          placeholder={t(
            'One sentence is enough: who, in what situation, and the twist that makes it worth watching.'
          )}
          className='min-h-24'
        />
      </div>

      <div className='space-y-2'>
        <span className='text-muted-foreground text-xs'>
          {t('Or start from an idea')}
        </span>
        <motion.ul
          variants={CARD_STAGGER_VARIANTS}
          initial='initial'
          animate='animate'
          className='grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3'
        >
          {DRAMA_IDEAS.map((idea) => (
            <motion.li key={idea.id} variants={CARD_ITEM_VARIANTS}>
              <button
                type='button'
                disabled={props.disabled}
                onClick={() => {
                  setLogline(t(idea.loglineKey))
                  setGenre(idea.genre)
                  setStyle(idea.style)
                }}
                className='bg-card/60 hover:border-foreground/25 focus-visible:ring-ring h-full w-full rounded-xl border p-3 text-left text-xs transition-colors outline-none focus-visible:ring-2'
              >
                <span className='block font-semibold'>{t(idea.titleKey)}</span>
                <span className='text-muted-foreground mt-1 line-clamp-2 block leading-5'>
                  {t(idea.loglineKey)}
                </span>
              </button>
            </motion.li>
          ))}
        </motion.ul>
      </div>

      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
        {field(
          t('Genre'),
          <StudioOptionSelect
            label={t('Genre')}
            items={genreItems}
            value={genre}
            onChange={setGenre}
            disabled={props.disabled}
            className='w-full'
          />
        )}
        {field(
          t('Visual style'),
          <StudioOptionSelect
            label={t('Visual style')}
            items={styleItems}
            value={style}
            onChange={(value) => setStyle(value as DramaStyleValue)}
            disabled={props.disabled}
            className='w-full'
          />
        )}
        {field(
          t('Frame'),
          <StudioOptionSelect
            label={t('Frame')}
            items={aspectItems}
            value={aspect}
            onChange={(value) => setAspect(value as DramaAspect)}
            disabled={props.disabled}
            className='w-full'
          />
        )}
        {field(
          t('Shots'),
          <StudioOptionSelect
            label={t('Shots')}
            items={shotItems}
            value={String(shotCount)}
            onChange={(value) => setShotCount(Number(value))}
            disabled={props.disabled}
            className='w-full'
          />
        )}
      </div>

      <div className='grid gap-3 sm:grid-cols-3'>
        {field(
          t('Text model'),
          <StudioOptionSelect
            label={t('Text model')}
            items={modelItems(props.models.text)}
            value={textModel}
            onChange={setTextModel}
            disabled={props.disabled || props.models.text.length === 0}
            className='w-full'
            placeholder={modelPlaceholder}
          />
        )}
        {field(
          t('Image model'),
          <StudioOptionSelect
            label={t('Image model')}
            items={modelItems(props.models.image)}
            value={imageModel}
            onChange={setImageModel}
            disabled={props.disabled || props.models.image.length === 0}
            className='w-full'
            placeholder={modelPlaceholder}
          />
        )}
        {field(
          t('Video model'),
          <StudioOptionSelect
            label={t('Video model')}
            items={modelItems(props.models.video)}
            value={videoModel}
            onChange={setVideoModel}
            disabled={props.disabled || props.models.video.length === 0}
            className='w-full'
            placeholder={modelPlaceholder}
          />
        )}
      </div>

      <div className='flex items-center justify-between gap-3'>
        <p className='text-muted-foreground text-xs'>
          {t(
            'Every step is billed to your token as a normal API call: one script, one image per shot, one clip per shot.'
          )}
        </p>
        <button
          type='button'
          disabled={!ready || props.disabled}
          onClick={() =>
            props.onStart({
              logline: logline.trim(),
              genre,
              style,
              aspect,
              shotCount,
              models: { text: textModel, image: imageModel, video: videoModel },
            })
          }
          className={cn(
            'studio-shine studio-pan relative inline-flex h-9 shrink-0 items-center gap-1.5 overflow-hidden rounded-lg bg-gradient-to-r px-4 text-sm font-semibold text-white shadow-md transition-[transform,box-shadow] hover:shadow-lg active:scale-95 disabled:bg-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none',
            accent.gradient
          )}
        >
          <Sparkles className='size-4' aria-hidden='true' />
          {t('Write the script')}
        </button>
      </div>
    </div>
  )
}
