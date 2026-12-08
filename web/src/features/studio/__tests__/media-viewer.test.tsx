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
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { StudioFullscreenButton } from '../components/studio-fullscreen-button'
import { StudioImageLightbox } from '../components/studio-image-lightbox'
import { StudioJobMedia } from '../components/studio-job-media'
import type { StudioJob } from '../types'

const IMAGES = [
  { url: 'https://cdn/a.png', alt: 'a red fox' },
  { url: 'https://cdn/b.png', alt: 'a blue whale' },
]

function Viewer(props: { start: number | null }) {
  const [index, setIndex] = useState<number | null>(props.start)
  return (
    <StudioImageLightbox
      images={IMAGES}
      index={index}
      onIndexChange={setIndex}
    />
  )
}

function viewedImage() {
  return screen.getByRole('dialog').querySelector('img')
}

function setFullscreenEnabled(enabled: boolean) {
  Object.defineProperty(document, 'fullscreenEnabled', {
    configurable: true,
    value: enabled,
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(document, 'fullscreenEnabled')
})

describe('StudioImageLightbox', () => {
  it('stays closed when no image is selected', () => {
    render(<Viewer start={null} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('steps through the images with the buttons and wraps around', async () => {
    const user = userEvent.setup()
    render(<Viewer start={0} />)

    expect(viewedImage()).toHaveAttribute('src', 'https://cdn/a.png')
    expect(screen.getByText('1 / 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next image' }))
    expect(viewedImage()).toHaveAttribute('src', 'https://cdn/b.png')

    await user.click(screen.getByRole('button', { name: 'Next image' }))
    expect(viewedImage()).toHaveAttribute('src', 'https://cdn/a.png')
  })

  it('steps back with the left arrow key', async () => {
    const user = userEvent.setup()
    render(<Viewer start={1} />)
    screen.getByRole('button', { name: 'Next image' }).focus()

    await user.keyboard('{ArrowLeft}')

    expect(viewedImage()).toHaveAttribute('src', 'https://cdn/a.png')
  })

  it('closes with Escape', async () => {
    const user = userEvent.setup()
    render(<Viewer start={0} />)

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('StudioJobMedia', () => {
  it('opens the clicked image of a creation in the viewer', async () => {
    const user = userEvent.setup()
    const job: StudioJob = {
      id: 'j',
      mode: 'image',
      model: 'gpt-image-1',
      prompt: 'two foxes',
      status: 'succeeded',
      createdAt: 0,
      assets: [{ url: 'https://cdn/1.png' }, { url: 'https://cdn/2.png' }],
    }
    render(<StudioJobMedia job={job} />)

    await user.click(
      screen.getByRole('button', { name: 'View image 2 full size' })
    )

    expect(viewedImage()).toHaveAttribute('src', 'https://cdn/2.png')
  })
})

function Player(props: { onRef: (video: HTMLVideoElement) => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  return (
    <div>
      <video
        ref={(node) => {
          ref.current = node
          if (node) props.onRef(node)
        }}
      />
      <StudioFullscreenButton target={ref} />
    </div>
  )
}

describe('StudioFullscreenButton', () => {
  it('requests full screen on the target when the browser supports it', async () => {
    const user = userEvent.setup()
    setFullscreenEnabled(true)
    const request = vi.fn().mockResolvedValue(undefined)
    render(
      <Player
        onRef={(video) => {
          video.requestFullscreen = request
        }}
      />
    )

    await user.click(screen.getByRole('button', { name: 'Full screen' }))

    expect(request).toHaveBeenCalledTimes(1)
  })

  it('falls back to the iOS video full screen API', async () => {
    const user = userEvent.setup()
    setFullscreenEnabled(false)
    const enter = vi.fn()
    render(
      <Player
        onRef={(video) => {
          Object.assign(video, { webkitEnterFullscreen: enter })
        }}
      />
    )

    await user.click(screen.getByRole('button', { name: 'Full screen' }))

    expect(enter).toHaveBeenCalledTimes(1)
  })
})
