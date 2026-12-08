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
import { Download, Pause, Play, SkipBack } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { StudioFullscreenButton } from '../../components/studio-fullscreen-button'
import { formatScreenplay } from '../prompts'
import type { DramaProject, DramaShot } from '../types'
import { useShotVideoSource } from '../use-shot-video-source'

function ShotThumb(props: {
  project: DramaProject
  shot: DramaShot
  index: number
  active: boolean
  onSelect: () => void
}) {
  const { t } = useTranslation()
  return (
    <button
      type='button'
      onClick={props.onSelect}
      aria-current={props.active ? 'true' : undefined}
      aria-label={t('Play shot {{number}}', { number: props.index + 1 })}
      className={cn(
        'relative h-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all',
        props.project.aspect === '9:16' ? 'w-10' : 'w-28',
        props.active
          ? 'border-foreground scale-105'
          : 'border-transparent opacity-70 hover:opacity-100'
      )}
    >
      {props.shot.image.url && (
        <img
          src={props.shot.image.url}
          alt=''
          className='size-full object-cover'
        />
      )}
      <span className='absolute right-0.5 bottom-0.5 rounded bg-black/60 px-1 font-mono text-[9px] text-white'>
        {props.index + 1}
      </span>
    </button>
  )
}

/** One clip of the cut; reports when it ends so the next one starts. */
function CutClip(props: {
  project: DramaProject
  shot: DramaShot
  playing: boolean
  onEnded: () => void
}) {
  const { t } = useTranslation()
  const source = useShotVideoSource(props.project, props.shot)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (props.playing) void video.play().catch(() => undefined)
    else video.pause()
  }, [props.playing, source.src])

  if (!source.src) {
    // No clip: hold the storyboard frame for the shot's duration.
    return (
      <HeldFrame
        shot={props.shot}
        playing={props.playing}
        onEnded={props.onEnded}
        label={t('Clip not ready, showing the frame')}
      />
    )
  }
  return (
    <video
      ref={videoRef}
      src={source.src}
      playsInline
      poster={props.shot.image.url}
      onEnded={props.onEnded}
      className='size-full bg-black object-contain'
    />
  )
}

function HeldFrame(props: {
  shot: DramaShot
  playing: boolean
  onEnded: () => void
  label: string
}) {
  // A ref keeps the timer from restarting when the parent re-renders.
  const onEndedRef = useRef(props.onEnded)
  onEndedRef.current = props.onEnded
  useEffect(() => {
    if (!props.playing) return
    const timer = window.setTimeout(
      () => onEndedRef.current(),
      props.shot.duration * 1000
    )
    return () => window.clearTimeout(timer)
  }, [props.playing, props.shot.duration])

  return (
    <div className='relative size-full bg-black'>
      {props.shot.image.url && (
        <img
          src={props.shot.image.url}
          alt={props.shot.visual}
          className='size-full object-contain'
        />
      )}
      <span className='absolute top-3 right-3 rounded-full bg-black/50 px-2 py-0.5 text-[11px] text-white'>
        {props.label}
      </span>
    </div>
  )
}

/** Step 5: plays every shot in order with its line as a subtitle. */
export function DramaFinalCut(props: { project: DramaProject }) {
  const { t } = useTranslation()
  const project = props.project
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const playerRef = useRef<HTMLDivElement>(null)
  const shot = project.shots[index]
  const isLast = index >= project.shots.length - 1

  const handleEnded = () => {
    if (isLast) {
      setPlaying(false)
      return
    }
    setIndex((current) => current + 1)
  }

  if (!shot) return null

  return (
    <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]'>
      <div className='space-y-3'>
        <div
          ref={playerRef}
          className={cn(
            'relative mx-auto overflow-hidden rounded-2xl bg-black shadow-2xl',
            project.aspect === '9:16'
              ? 'aspect-[9/16] max-h-[70svh]'
              : 'aspect-video w-full'
          )}
        >
          <AnimatePresence mode='wait'>
            <motion.div
              key={shot.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className='absolute inset-0'
            >
              <CutClip
                project={project}
                shot={shot}
                playing={playing}
                onEnded={handleEnded}
              />
            </motion.div>
          </AnimatePresence>
          {shot.dialogue && (
            <p className='pointer-events-none absolute inset-x-4 bottom-6 text-center text-base font-semibold text-white [text-shadow:0_2px_6px_rgb(0_0_0/0.9)]'>
              {shot.speaker ? `${shot.speaker}：` : ''}
              {shot.dialogue}
            </p>
          )}
          <StudioFullscreenButton
            target={playerRef}
            className='top-3 right-3'
          />
        </div>
        <div className='flex items-center justify-center gap-2'>
          <Button
            variant='outline'
            size='icon'
            aria-label={t('Restart')}
            onClick={() => {
              setIndex(0)
              setPlaying(true)
            }}
          >
            <SkipBack className='size-4' aria-hidden='true' />
          </Button>
          <Button
            size='lg'
            className='min-w-32'
            onClick={() => {
              if (!playing && isLast) setIndex(0)
              setPlaying((current) => !current)
            }}
          >
            {playing ? (
              <Pause className='size-4' aria-hidden='true' />
            ) : (
              <Play className='size-4' aria-hidden='true' />
            )}
            {playing ? t('Pause') : t('Play the drama')}
          </Button>
        </div>
        <div
          className='flex gap-2 overflow-x-auto pb-1'
          aria-label={t('Shots')}
        >
          {project.shots.map((item, itemIndex) => (
            <ShotThumb
              key={item.id}
              project={project}
              shot={item}
              index={itemIndex}
              active={itemIndex === index}
              onSelect={() => setIndex(itemIndex)}
            />
          ))}
        </div>
      </div>

      <aside className='bg-card/70 space-y-3 rounded-2xl border p-4 backdrop-blur'>
        <div className='flex items-center justify-between'>
          <h3 className='text-sm font-semibold'>{t('Screenplay')}</h3>
          <CopyButton
            value={formatScreenplay(project)}
            tooltip={t('Copy screenplay')}
          />
        </div>
        <p className='text-muted-foreground text-xs leading-5'>
          {project.synopsis}
        </p>
        <h3 className='pt-2 text-sm font-semibold'>{t('Download clips')}</h3>
        <ul className='space-y-1'>
          {project.shots.map((item, itemIndex) => (
            <li
              key={item.id}
              className='flex items-center justify-between text-xs'
            >
              <span className='text-muted-foreground'>
                {t('Shot {{number}}', { number: itemIndex + 1 })}
              </span>
              {item.video.url ? (
                <a
                  href={item.video.url}
                  download
                  target='_blank'
                  rel='noreferrer'
                  className='inline-flex items-center gap-1 hover:underline'
                >
                  <Download className='size-3.5' aria-hidden='true' />
                  {t('Download')}
                </a>
              ) : (
                <span className='text-muted-foreground'>—</span>
              )}
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
