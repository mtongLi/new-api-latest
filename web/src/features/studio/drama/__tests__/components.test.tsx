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

import { DramaSetupForm } from '../components/drama-setup-form'
import { DramaStepper } from '../components/drama-stepper'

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

describe('DramaStepper', () => {
  it('locks steps the project has not reached and marks the current one', () => {
    render(<DramaStepper current='script' reached='storyboard' onSelect={vi.fn()} />)

    const steps = screen.getAllByRole('button')
    expect(steps).toHaveLength(5)
    expect(steps[1]).toHaveAttribute('aria-current', 'step')
    expect(steps[2]).toBeEnabled()
    expect(steps[3]).toBeDisabled()
    expect(steps[4]).toBeDisabled()
  })

  it('reports a reached step when it is clicked', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<DramaStepper current='storyboard' reached='storyboard' onSelect={onSelect} />)

    await user.click(screen.getAllByRole('button')[0])

    expect(onSelect).toHaveBeenCalledWith('idea')
  })
})
