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
import { AlertCircle, Download, Loader2, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyButton } from '@/components/copy-button'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatTimestampToDate } from '@/lib/format'
import { MOTION_TRANSITION } from '@/lib/motion'
import { useStudioHistoryStore } from '@/stores/studio-history-store'

import { STUDIO_ACCENTS } from '../showcase'
import type { StudioAsset, StudioJob } from '../types'
import { StudioArt } from './studio-art'

function SongRow(props: { song: StudioAsset; fallbackTitle: string }) {
  const { t } = useTranslation()
  const song = props.song
  const title = song.title || props.fallbackTitle

  return (
    <div className='flex gap-3'>
      <div className='relative size-16 shrink-0 overflow-hidden rounded-xl'>
        {song.coverUrl ? (
          <img
            src={song.coverUrl}
            alt=''
            loading='lazy'
            className='size-full object-cover'
          />
        ) : (
          <StudioArt
            art={{ colors: STUDIO_ACCENTS.music.glow, pattern: 'rings' }}
            className='size-full'
          />
        )}
      </div>
      <div className='min-w-0 flex-1 space-y-1.5'>
        <div className='flex items-start justify-between gap-2'>
          <div className='min-w-0'>
            <p className='truncate text-sm font-semibold' title={title}>
              {title}
            </p>
            {song.tags && (
              <p className='text-muted-foreground truncate text-xs'>
                {song.tags}
              </p>
            )}
          </div>
          <div className='flex shrink-0 items-center'>
            {song.lyrics && (
              <CopyButton
                value={song.lyrics}
                size='icon'
                className='size-7'
                tooltip={t('Copy lyrics')}
              />
            )}
            <Button
              variant='ghost'
              size='icon'
              className='size-7'
              aria-label={t('Download')}
              render={
                <a href={song.url} download target='_blank' rel='noreferrer' />
              }
            >
              <Download className='size-3.5' aria-hidden='true' />
            </Button>
          </div>
        </div>
        <audio
          src={song.url}
          controls
          preload='none'
          className='h-8 w-full'
          aria-label={title}
        />
      </div>
    </div>
  )
}

function MusicJobCard(props: { job: StudioJob; onRemove: (id: string) => void }) {
  const { t } = useTranslation()
  const job = props.job
  const pending = job.status === 'pending' || job.status === 'running'

  return (
    <article className='bg-card/80 flex flex-col gap-3 rounded-2xl border p-4 shadow-sm backdrop-blur transition-shadow hover:shadow-xl'>
      <div className='flex items-start justify-between gap-2'>
        <p className='line-clamp-2 text-sm' title={job.prompt}>
          {job.prompt}
        </p>
        <Button
          variant='ghost'
          size='icon'
          className='size-7 shrink-0'
          aria-label={t('Remove from history')}
          onClick={() => props.onRemove(job.id)}
        >
          <Trash2 className='size-3.5' aria-hidden='true' />
        </Button>
      </div>

      {pending && (
        <div
          role='status'
          className='relative flex h-16 items-center justify-center overflow-hidden rounded-xl'
        >
          <StudioArt
            art={{ colors: STUDIO_ACCENTS.music.glow, pattern: 'waves' }}
            animated
            className='absolute inset-0 opacity-80'
          />
          <span className='relative flex items-center gap-2 text-sm font-medium text-white drop-shadow'>
            <Loader2 className='size-4 animate-spin' aria-hidden='true' />
            {job.status === 'pending' ? t('Queued...') : t('Composing...')}
            {job.progress && (
              <span className='rounded-full bg-black/30 px-2 py-0.5 font-mono text-xs'>
                {job.progress}
              </span>
            )}
          </span>
        </div>
      )}

      {job.status === 'failed' && (
        <p
          role='alert'
          className='text-destructive flex items-start gap-2 text-xs'
        >
          <AlertCircle className='mt-0.5 size-4 shrink-0' aria-hidden='true' />
          <span className='break-all'>
            {t('Generation failed')}
            {job.error ? `: ${t(job.error)}` : ''}
          </span>
        </p>
      )}

      {job.status === 'succeeded' &&
        job.assets.map((song, index) => (
          <SongRow
            key={song.url}
            song={song}
            fallbackTitle={t('Version {{number}}', { number: index + 1 })}
          />
        ))}

      <div className='text-muted-foreground mt-auto flex flex-wrap items-center gap-1.5 text-xs'>
        <Badge variant='secondary' className='font-mono'>
          {job.model}
        </Badge>
        {job.summary && <span>{job.summary}</span>}
        <time className='ml-auto' dateTime={new Date(job.createdAt).toISOString()}>
          {formatTimestampToDate(job.createdAt, 'milliseconds')}
        </time>
      </div>
    </article>
  )
}

/** Song history of the music view, newest first. */
export function StudioMusicGallery() {
  const { t } = useTranslation()
  const allJobs = useStudioHistoryStore((s) => s.jobs)
  const removeJob = useStudioHistoryStore((s) => s.removeJob)
  const clearJobs = useStudioHistoryStore((s) => s.clearJobs)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const jobs = allJobs.filter((job) => job.mode === 'music')

  if (jobs.length === 0) return null

  return (
    <section aria-label={t('Creation history')} className='space-y-3'>
      <div className='flex items-center justify-between'>
        <h2 className='text-sm font-medium'>
          {t('Creation history')}
          <span className='text-muted-foreground ml-2 font-normal'>
            {jobs.length}
          </span>
        </h2>
        <Button variant='ghost' size='sm' onClick={() => setConfirmOpen(true)}>
          {t('Clear history')}
        </Button>
      </div>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3'>
        <AnimatePresence initial={false}>
          {jobs.map((job) => (
            <motion.div
              key={job.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={MOTION_TRANSITION.spring}
            >
              <MusicJobCard job={job} onRemove={removeJob} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t('Clear history')}
        desc={t(
          'Remove all creations from this browser? Files already downloaded are not affected.'
        )}
        confirmText={t('Clear')}
        destructive
        handleConfirm={() => {
          clearJobs()
          setConfirmOpen(false)
        }}
      />
    </section>
  )
}
