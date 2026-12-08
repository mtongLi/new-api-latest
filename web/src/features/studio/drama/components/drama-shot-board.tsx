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
import { AlertCircle, Clapperboard, Loader2, RefreshCw } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { CARD_ITEM_VARIANTS, CARD_STAGGER_VARIANTS } from '@/lib/motion'

import { StudioArt } from '../../components/studio-art'
import { StudioFullscreenButton } from '../../components/studio-fullscreen-button'
import { StudioImageLightbox } from '../../components/studio-image-lightbox'
import { STUDIO_ACCENTS } from '../../showcase'
import type { DramaProject, DramaShot } from '../types'
import { useShotVideoSource } from '../use-shot-video-source'

type BoardMode = 'storyboard' | 'shots'

/** Animated placeholder while an image or clip is being made. */
export function DramaPending(props: { text: string; detail?: string }) {
  return (
    <div className='absolute inset-0' role='status'>
      <StudioArt
        art={{ colors: STUDIO_ACCENTS.drama.glow, pattern: 'orbs' }}
        animated
        className='absolute inset-0 opacity-80 blur-sm'
      />
      <div className='absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-white'>
        <Loader2
          className='size-5 animate-spin drop-shadow'
          aria-hidden='true'
        />
        <span className='text-xs font-medium drop-shadow'>{props.text}</span>
        {props.detail && (
          <span className='rounded-full bg-black/30 px-2 font-mono text-[10px]'>
            {props.detail}
          </span>
        )}
      </div>
    </div>
  )
}

export function DramaFailed(props: { error?: string }) {
  const { t } = useTranslation()
  return (
    <div
      role='alert'
      className='bg-destructive/5 text-destructive absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-3 text-center text-xs'
    >
      <AlertCircle className='size-5' aria-hidden='true' />
      <span>{t('Generation failed')}</span>
      {props.error && (
        <span className='line-clamp-3 break-all opacity-80'>
          {t(props.error)}
        </span>
      )}
    </div>
  )
}

function ShotMedia(props: {
  project: DramaProject
  shot: DramaShot
  mode: BoardMode
  onViewFrame: () => void
}) {
  const { t } = useTranslation()
  const shot = props.shot
  const video = useShotVideoSource(props.project, shot)
  const videoRef = useRef<HTMLVideoElement>(null)

  if (props.mode === 'shots') {
    if (shot.video.status === 'running') {
      return (
        <DramaPending text={t('Filming...')} detail={shot.video.progress} />
      )
    }
    if (shot.video.status === 'failed') {
      return <DramaFailed error={shot.video.error} />
    }
    if (video.src) {
      return (
        <>
          <video
            ref={videoRef}
            src={video.src}
            controls
            playsInline
            preload='metadata'
            poster={shot.image.url}
            className='absolute inset-0 size-full bg-black object-cover'
          />
          <StudioFullscreenButton target={videoRef} />
        </>
      )
    }
  }
  if (shot.image.status === 'running') {
    return <DramaPending text={t('Drawing...')} />
  }
  if (shot.image.status === 'failed') {
    return <DramaFailed error={shot.image.error} />
  }
  if (shot.image.url) {
    return (
      <button
        type='button'
        aria-label={t('View frame full size')}
        onClick={props.onViewFrame}
        className='absolute inset-0 size-full cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-inset'
      >
        <img
          src={shot.image.url}
          alt={shot.visual}
          loading='lazy'
          className='size-full object-cover'
        />
      </button>
    )
  }
  return (
    <div className='text-muted-foreground absolute inset-0 flex items-center justify-center p-4 text-center text-xs'>
      {props.mode === 'shots'
        ? t('Generate the frame first')
        : t('Not drawn yet')}
    </div>
  )
}

type DramaShotBoardProps = {
  project: DramaProject
  mode: BoardMode
  onRegenerateFrame: (shotId: string) => void
  onGenerateClip: (shotId: string) => void
  disabled?: boolean
}

/** Steps 4 and 5: one card per shot with its frame or clip and a retry. */
export function DramaShotBoard(props: DramaShotBoardProps) {
  const { t } = useTranslation()
  const project = props.project
  const [viewing, setViewing] = useState<number | null>(null)
  const frames = project.shots.flatMap((shot) =>
    shot.image.url
      ? [{ id: shot.id, url: shot.image.url, alt: shot.visual }]
      : []
  )
  const aspect = project.aspect === '9:16' ? '9 / 16' : '16 / 9'
  const columns =
    project.aspect === '9:16'
      ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'

  return (
    <>
      <motion.ol
        variants={CARD_STAGGER_VARIANTS}
        initial='initial'
        animate='animate'
        className={`grid gap-4 ${columns}`}
      >
        {project.shots.map((shot, index) => {
          const busy =
            props.mode === 'storyboard'
              ? shot.image.status === 'running'
              : shot.video.status === 'running'
          const canClip = shot.image.status === 'succeeded'
          return (
            <motion.li
              key={shot.id}
              variants={CARD_ITEM_VARIANTS}
              className='bg-card/70 group flex flex-col overflow-hidden rounded-2xl border shadow-sm backdrop-blur transition-shadow hover:shadow-xl'
            >
              <div
                className='bg-muted/40 relative w-full overflow-hidden'
                style={{ aspectRatio: aspect }}
              >
                <ShotMedia
                  project={project}
                  shot={shot}
                  mode={props.mode}
                  onViewFrame={() =>
                    setViewing(
                      frames.findIndex((frame) => frame.id === shot.id)
                    )
                  }
                />
                <span className='absolute top-2 left-2 rounded-md bg-black/50 px-1.5 py-0.5 font-mono text-[11px] text-white backdrop-blur'>
                  {String(index + 1).padStart(2, '0')} · {shot.duration}s
                </span>
              </div>
              <div className='flex flex-1 flex-col gap-1.5 p-3'>
                <p className='text-muted-foreground line-clamp-1 text-[11px]'>
                  {shot.camera}
                </p>
                <p
                  className='line-clamp-2 text-xs leading-5'
                  title={shot.visual}
                >
                  {shot.visual}
                </p>
                {shot.dialogue && (
                  <p className='line-clamp-2 text-xs italic'>
                    {shot.speaker ? `${shot.speaker}: ` : ''}“{shot.dialogue}”
                  </p>
                )}
                <div className='mt-auto pt-1'>
                  {props.mode === 'storyboard' ? (
                    <Button
                      variant='outline'
                      size='sm'
                      className='h-7 w-full text-xs'
                      disabled={busy || props.disabled}
                      onClick={() => props.onRegenerateFrame(shot.id)}
                    >
                      <RefreshCw className='size-3.5' aria-hidden='true' />
                      {shot.image.status === 'succeeded'
                        ? t('Redraw')
                        : t('Draw')}
                    </Button>
                  ) : (
                    <Button
                      variant='outline'
                      size='sm'
                      className='h-7 w-full text-xs'
                      disabled={busy || !canClip || props.disabled}
                      onClick={() => props.onGenerateClip(shot.id)}
                    >
                      <Clapperboard className='size-3.5' aria-hidden='true' />
                      {shot.video.status === 'succeeded'
                        ? t('Reshoot')
                        : t('Shoot')}
                    </Button>
                  )}
                </div>
              </div>
            </motion.li>
          )
        })}
      </motion.ol>
      <StudioImageLightbox
        images={frames}
        index={viewing}
        onIndexChange={setViewing}
      />
    </>
  )
}
