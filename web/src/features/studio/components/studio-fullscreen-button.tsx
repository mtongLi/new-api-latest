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
import { Maximize } from 'lucide-react'
import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** iOS Safari only lets a <video> itself go full screen, with this API. */
type IosVideoElement = HTMLVideoElement & { webkitEnterFullscreen?: () => void }

function enterFullscreen(element: HTMLElement) {
  if (document.fullscreenEnabled && element.requestFullscreen) {
    void element.requestFullscreen().catch(() => undefined)
    return
  }
  const video =
    element instanceof HTMLVideoElement
      ? element
      : element.querySelector('video')
  ;(video as IosVideoElement | null)?.webkitEnterFullscreen?.()
}

type StudioFullscreenButtonProps = {
  /** Element to maximize: a <video>, or a player that wraps one. */
  target: RefObject<HTMLElement | null>
  className?: string
}

/** Corner button that maximizes a video or a video player to full screen. */
export function StudioFullscreenButton(props: StudioFullscreenButtonProps) {
  const { t } = useTranslation()
  return (
    <Button
      variant='ghost'
      size='icon'
      aria-label={t('Full screen')}
      title={t('Full screen')}
      onClick={() => {
        if (props.target.current) enterFullscreen(props.target.current)
      }}
      className={cn(
        'absolute top-2 right-2 z-10 size-8 rounded-lg bg-black/50 text-white backdrop-blur hover:bg-black/70 hover:text-white',
        props.className
      )}
    >
      <Maximize className='size-4' aria-hidden='true' />
    </Button>
  )
}
