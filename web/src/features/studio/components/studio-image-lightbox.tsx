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
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'

export type StudioLightboxImage = {
  url: string
  /** Prompt or description; also the image's accessible name. */
  alt: string
}

type StudioImageLightboxProps = {
  images: StudioLightboxImage[]
  /** Index of the image shown; `null` closes the viewer. */
  index: number | null
  onIndexChange: (index: number | null) => void
}

/**
 * Full-screen viewer for generated images. Arrow keys and the side buttons
 * step through the set; Escape or the close button closes it.
 */
export function StudioImageLightbox(props: StudioImageLightboxProps) {
  const { t } = useTranslation()
  const count = props.images.length
  const index = props.index
  const image = index == null ? undefined : props.images[index]
  const open = image != null

  const step = (offset: number) => {
    if (index == null || count < 2) return
    props.onIndexChange((index + offset + count) % count)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) props.onIndexChange(null)
      }}
    >
      <DialogContent
        className='flex h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-none flex-col gap-3 overflow-hidden bg-black/95 p-3 text-white ring-white/10 sm:max-w-none sm:p-4 dark:bg-black/95 [&_[data-slot=dialog-close]]:text-white [&_[data-slot=dialog-close]]:hover:bg-white/10'
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') step(-1)
          if (event.key === 'ArrowRight') step(1)
        }}
      >
        <DialogTitle className='sr-only'>{t('Image preview')}</DialogTitle>
        <DialogDescription className='sr-only'>{image?.alt}</DialogDescription>
        <div className='relative flex min-h-0 flex-1 items-center justify-center'>
          {image && (
            <img
              src={image.url}
              alt={image.alt}
              className='max-h-full max-w-full object-contain'
            />
          )}
          {count > 1 && (
            <>
              <Button
                variant='ghost'
                size='icon'
                aria-label={t('Previous image')}
                onClick={() => step(-1)}
                className='absolute top-1/2 left-1 size-10 -translate-y-1/2 rounded-full bg-black/40 text-white hover:bg-white/15 hover:text-white'
              >
                <ChevronLeft className='size-6' aria-hidden='true' />
              </Button>
              <Button
                variant='ghost'
                size='icon'
                aria-label={t('Next image')}
                onClick={() => step(1)}
                className='absolute top-1/2 right-1 size-10 -translate-y-1/2 rounded-full bg-black/40 text-white hover:bg-white/15 hover:text-white'
              >
                <ChevronRight className='size-6' aria-hidden='true' />
              </Button>
            </>
          )}
        </div>
        <div className='flex shrink-0 items-center gap-3 text-xs text-white/80'>
          {count > 1 && index != null && (
            <span className='font-mono'>
              {index + 1} / {count}
            </span>
          )}
          <p className='line-clamp-2 min-w-0 flex-1'>{image?.alt}</p>
          {image && (
            <a
              href={image.url}
              target='_blank'
              rel='noreferrer'
              className='inline-flex shrink-0 items-center gap-1 hover:text-white hover:underline'
            >
              <ExternalLink className='size-3.5' aria-hidden='true' />
              {t('Open original')}
            </a>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
