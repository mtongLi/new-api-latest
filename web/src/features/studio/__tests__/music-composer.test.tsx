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

import { StudioMusicComposer } from '../components/studio-music-composer'

function renderComposer(
  overrides: Partial<Parameters<typeof StudioMusicComposer>[0]> = {}
) {
  const props = { onCreate: vi.fn(), ...overrides }
  render(<StudioMusicComposer {...props} />)
  return props
}

describe('StudioMusicComposer', () => {
  it('keeps Generate disabled until a description is entered', async () => {
    const user = userEvent.setup()
    renderComposer()
    const generate = screen.getByRole('button', { name: /Generate/ })

    expect(generate).toBeDisabled()

    await user.type(
      screen.getByRole('textbox', { name: 'Describe the song you want' }),
      'a summer song'
    )

    expect(generate).toBeEnabled()
  })

  it('submits an inspiration request with the description as the prompt', async () => {
    const user = userEvent.setup()
    const props = renderComposer()

    await user.type(
      screen.getByRole('textbox', { name: 'Describe the song you want' }),
      'a summer song'
    )
    await user.click(screen.getByRole('button', { name: /Generate/ }))

    expect(props.onCreate).toHaveBeenCalledWith(
      {
        model: 'suno_music',
        prompt: 'a summer song',
        mode: 'inspiration',
        title: undefined,
        tags: undefined,
        instrumental: false,
      },
      'Music'
    )
  })

  it('submits custom lyrics with the title and style tags in custom mode', async () => {
    const user = userEvent.setup()
    const props = renderComposer()

    await user.click(screen.getByRole('button', { name: 'Custom lyrics' }))
    await user.type(
      screen.getByRole('textbox', { name: 'Write the lyrics' }),
      'neon lights'
    )
    await user.type(screen.getByLabelText('Song title'), 'Night Drive')
    await user.click(screen.getByRole('button', { name: 'Electronic' }))
    await user.click(screen.getByRole('button', { name: /Generate/ }))

    expect(props.onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'custom',
        prompt: 'neon lights',
        title: 'Night Drive',
        tags: 'Electronic',
      }),
      'Electronic'
    )
  })

  it('submits the selected music model instead of the Suno default', async () => {
    const user = userEvent.setup()
    const props = renderComposer({ model: 'incho_music' })

    await user.type(
      screen.getByRole('textbox', { name: 'Describe the song you want' }),
      'a summer song'
    )
    await user.click(screen.getByRole('button', { name: /Generate/ }))

    expect(props.onCreate).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'incho_music' }),
      'Music'
    )
  })

  it('asks a visitor to sign in instead of generating', async () => {
    const user = userEvent.setup()
    const onGuestSubmit = vi.fn()
    const props = renderComposer({ guest: true, onGuestSubmit })

    await user.type(
      screen.getByRole('textbox', { name: 'Describe the song you want' }),
      'a summer song'
    )
    await user.click(screen.getByRole('button', { name: /Generate/ }))

    expect(onGuestSubmit).toHaveBeenCalledTimes(1)
    expect(props.onCreate).not.toHaveBeenCalled()
  })

  it('starts from an example draft with its tags and instrumental flag', () => {
    renderComposer({
      draft: {
        mode: 'inspiration',
        prompt: 'calm lo-fi',
        tags: ['Lo-fi'],
        instrumental: true,
      },
    })

    expect(
      screen.getByRole('textbox', { name: 'Describe the song you want' })
    ).toHaveValue('calm lo-fi')
    expect(screen.getByRole('switch', { name: 'Instrumental' })).toBeChecked()
  })
})
