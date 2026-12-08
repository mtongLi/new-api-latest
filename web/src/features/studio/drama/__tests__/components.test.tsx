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
import { describe, expect, it, vi } from 'vitest'

import { DramaCastBoard } from '../components/drama-cast-board'
import { DramaSetupForm } from '../components/drama-setup-form'
import { DramaStepper } from '../components/drama-stepper'
import type { DramaProject } from '../types'

const MODELS = { text: ['gpt-4o'], image: ['gpt-image-1'], video: ['sora-2'] }

describe('DramaSetupForm', () => {
  it('keeps the start button disabled until a story idea is entered', async () => {
    const user = userEvent.setup()
    render(<DramaSetupForm models={MODELS} onStart={vi.fn()} />)
    const start = screen.getByRole('button', { name: /Write the script/ })

    expect(start).toBeDisabled()

    await user.type(screen.getByLabelText('Story idea'), 'a loop')

    expect(start).toBeEnabled()
  })

  it('keeps the start button disabled when no video model is available', async () => {
    const user = userEvent.setup()
    render(
      <DramaSetupForm models={{ ...MODELS, video: [] }} onStart={vi.fn()} />
    )

    await user.type(screen.getByLabelText('Story idea'), 'a loop')

    expect(screen.getByRole('button', { name: /Write the script/ })).toBeDisabled()
  })

  it('lets a visitor start without models so the sign-in prompt can show', async () => {
    const user = userEvent.setup()
    const onStart = vi.fn()
    render(
      <DramaSetupForm
        guest
        models={{ text: [], image: [], video: [] }}
        onStart={onStart}
      />
    )

    await user.type(screen.getByLabelText('Story idea'), 'a loop')
    await user.click(screen.getByRole('button', { name: /Write the script/ }))

    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('fills the idea, genre and style from a preset and starts with defaults', async () => {
    const user = userEvent.setup()
    const onStart = vi.fn()
    render(<DramaSetupForm models={MODELS} onStart={onStart} />)

    await user.click(screen.getByRole('button', { name: /The blind swordswoman/ }))
    await user.click(screen.getByRole('button', { name: /Write the script/ }))

    expect(onStart).toHaveBeenCalledWith(
      expect.objectContaining({
        genre: 'ancient Chinese costume drama',
        style: 'guofeng',
        aspect: '9:16',
        shotCount: 6,
        models: { text: 'gpt-4o', image: 'gpt-image-1', video: 'sora-2' },
      })
    )
    expect(onStart.mock.calls[0][0].logline).toContain('blind tea-house girl')
  })
})

function castProject(characters: DramaProject['characters']): DramaProject {
  return {
    id: 'p',
    title: '',
    logline: '',
    genre: '',
    style: 'cinematic',
    aspect: '9:16',
    shotCount: 1,
    synopsis: '',
    characters,
    shots: [],
    stage: 'cast',
    models: { text: 't', image: 'i', video: 'v' },
    createdAt: 0,
    updatedAt: 0,
  }
}

describe('DramaCastBoard', () => {
  it('shows a finished portrait and offers to redraw it', async () => {
    const user = userEvent.setup()
    const onDrawPortrait = vi.fn()
    render(
      <DramaCastBoard
        project={castProject([
          {
            id: 'lin',
            name: 'Lin',
            appearance: 'red coat',
            portrait: { status: 'succeeded', url: 'https://cdn/lin.png' },
          },
        ])}
        onDrawPortrait={onDrawPortrait}
      />
    )

    expect(screen.getByRole('img', { name: 'Portrait of Lin' })).toHaveAttribute(
      'src',
      'https://cdn/lin.png'
    )
    await user.click(screen.getByRole('button', { name: 'Redraw' }))
    expect(onDrawPortrait).toHaveBeenCalledWith('lin')
  })

  it('disables drawing while the portrait is being generated', () => {
    render(
      <DramaCastBoard
        project={castProject([
          { id: 'lin', name: 'Lin', appearance: '', portrait: { status: 'running' } },
        ])}
        onDrawPortrait={vi.fn()}
      />
    )

    expect(screen.getByRole('button', { name: 'Draw' })).toBeDisabled()
  })

  it('explains that the step can be skipped when the script has no characters', () => {
    render(<DramaCastBoard project={castProject([])} onDrawPortrait={vi.fn()} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText(/no named characters/)).toBeInTheDocument()
  })
})

describe('DramaStepper', () => {
  it('locks steps the project has not reached and marks the current one', () => {
    render(<DramaStepper current='script' reached='storyboard' onSelect={vi.fn()} />)

    const steps = screen.getAllByRole('button')
    expect(steps).toHaveLength(6)
    expect(steps[1]).toHaveAttribute('aria-current', 'step')
    expect(steps[2]).toBeEnabled()
    expect(steps[3]).toBeEnabled()
    expect(steps[4]).toBeDisabled()
    expect(steps[5]).toBeDisabled()
  })

  it('reports a reached step when it is clicked', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<DramaStepper current='storyboard' reached='storyboard' onSelect={onSelect} />)

    await user.click(screen.getAllByRole('button')[0])

    expect(onSelect).toHaveBeenCalledWith('idea')
  })
})
