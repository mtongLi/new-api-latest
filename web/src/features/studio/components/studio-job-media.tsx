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
import { AlertCircle, ImageOff, Loader2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useVideoSource } from '../hooks/use-video-source'
import { STUDIO_ACCENTS } from '../showcase'
import type { StudioAsset, StudioJob } from '../types'
import { StudioArt } from './studio-art'
import { StudioFullscreenButton } from './studio-fullscreen-button'
import { StudioImageLightbox } from './studio-image-lightbox'

/** Flowing accent-colored art shown while a creation is in progress. */
function DreamingPlaceholder(props: { job: StudioJob; text: string }) {
  return (
    <div className='relative size-full' role='status'>
      <StudioArt
        art={{ colors: STUDIO_ACCENTS[props.job.mode].glow, pattern: 'orbs' }}
        animated
        className='absolute inset-0 opacity-80 blur-sm'
      />
      <div className='absolute inset-0 flex flex-col items-center justify-center gap-2 text-white'>
        <Loader2
          className='size-6 animate-spin drop-shadow'
          aria-hidden='true'
        />
        <span className='text-sm font-medium drop-shadow'>{props.text}</span>
        {props.job.progress && (
          <span className='rounded-full bg-black/30 px-2 py-0.5 font-mono text-xs backdrop-blur'>
            {props.job.progress}
          </span>
        )}
      </div>
    </div>
  )
}

function MediaPlaceholder(props: {
  icon: 'loading' | 'error' | 'missing'
  text: string
  detail?: string
}) {
  let icon = <ImageOff className='size-6' aria-hidden='true' />
  if (props.icon === 'loading') {
    icon = <Loader2 className='size-6 animate-spin' aria-hidden='true' />
  } else if (props.icon === 'error') {
    icon = (
      <AlertCircle className='text-destructive size-6' aria-hidden='true' />
    )
  }

  return (
    <div
      className='text-muted-foreground flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-sm'
      role={props.icon === 'error' ? 'alert' : 'status'}
    >
      {icon}
      <span>{props.text}</span>
      {props.detail && (
        <span className='line-clamp-3 text-xs break-all'>{props.detail}</span>
      )}
    </div>
  )
}

/** Generated images; clicking one opens the full-screen viewer. */
function ImageAssets(props: { assets: StudioAsset[]; prompt: string }) {
  const { t } = useTranslation()
  const [viewing, setViewing] = useState<number | null>(null)
  const single = props.assets.length === 1

  return (
    <>
      <div
        className={single ? 'size-full' : 'grid size-full grid-cols-2 gap-0.5'}
      >
        {props.assets.map((asset, index) => (
          <button
            key={asset.url}
            type='button'
            aria-label={t('View image {{number}} full size', {
              number: index + 1,
            })}
            onClick={() => setViewing(index)}
            className='bg-background block size-full cursor-zoom-in overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset'
          >
            <img
              src={asset.url}
              alt={props.prompt}
              loading='lazy'
              className={
                single ? 'size-full object-contain' : 'size-full object-cover'
              }
            />
          </button>
        ))}
      </div>
      <StudioImageLightbox
        images={props.assets.map((asset) => ({
          url: asset.url,
          alt: props.prompt,
        }))}
        index={viewing}
        onIndexChange={setViewing}
      />
    </>
  )
}

function VideoAsset(props: { job: StudioJob }) {
  const { t } = useTranslation()
  const source = useVideoSource(props.job)
  const videoRef = useRef<HTMLVideoElement>(null)
  if (source.isLoading) {
    return <MediaPlaceholder icon='loading' text={t('Loading video...')} />
  }
  if (!source.src) {
    return <MediaPlaceholder icon='missing' text={t('Video unavailable')} />
  }
  return (
    <>
      <video
        ref={videoRef}
        src={source.src}
        controls
        playsInline
        preload='metadata'
        className='size-full bg-black object-contain'
      />
      <StudioFullscreenButton target={videoRef} />
    </>
  )
}

/** Media area of a creation card, reflecting the job lifecycle. */
export function StudioJobMedia(props: { job: StudioJob }) {
  const { t } = useTranslation()
  const job = props.job

  if (job.status === 'failed') {
    return (
      <MediaPlaceholder
        icon='error'
        text={t('Generation failed')}
        detail={job.error ? t(job.error) : undefined}
      />
    )
  }
  if (job.status !== 'succeeded') {
    const text = job.status === 'pending' ? t('Queued...') : t('Generating...')
    return <DreamingPlaceholder job={job} text={text} />
  }
  if (job.mode === 'video') return <VideoAsset job={job} />
  if (job.assets.length === 0) {
    return (
      <MediaPlaceholder
        icon='missing'
        text={t('Preview not saved')}
        detail={t('Inline images are kept only until the page is reloaded.')}
      />
    )
  }
  return <ImageAssets assets={job.assets} prompt={job.prompt} />
}
