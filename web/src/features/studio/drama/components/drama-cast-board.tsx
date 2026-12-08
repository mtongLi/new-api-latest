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
import { RefreshCw, UserRound } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { CARD_ITEM_VARIANTS, CARD_STAGGER_VARIANTS } from '@/lib/motion'
import { useDramaStore } from '@/stores/studio-drama-store'

import { StudioImageLightbox } from '../../components/studio-image-lightbox'
import type { DramaCharacter, DramaProject } from '../types'
import { DramaFailed, DramaPending } from './drama-shot-board'

function Portrait(props: { character: DramaCharacter; onView: () => void }) {
  const { t } = useTranslation()
  const portrait = props.character.portrait
  if (portrait?.status === 'running') {
    return <DramaPending text={t('Drawing...')} />
  }
  if (portrait?.status === 'failed') {
    return <DramaFailed error={portrait.error} />
  }
  if (portrait?.url) {
    return (
      <button
        type='button'
        aria-label={t('View the portrait of {{name}} full size', {
          name: props.character.name,
        })}
        onClick={props.onView}
        className='absolute inset-0 size-full cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-inset'
      >
        <img
          src={portrait.url}
          alt={t('Portrait of {{name}}', { name: props.character.name })}
          loading='lazy'
          className='size-full object-cover'
        />
      </button>
    )
  }
  return (
    <div className='text-muted-foreground absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs'>
      <UserRound className='size-8 opacity-50' aria-hidden='true' />
      {t('Not drawn yet')}
    </div>
  )
}

type DramaCastBoardProps = {
  project: DramaProject
  onDrawPortrait: (characterId: string) => void
  disabled?: boolean
}

/**
 * Step 3: one design sheet per character. Finished portraits are sent as
 * reference images with every storyboard frame the character appears in.
 */
export function DramaCastBoard(props: DramaCastBoardProps) {
  const { t } = useTranslation()
  const project = props.project
  const updateCharacter = useDramaStore((s) => s.updateCharacter)
  const [viewing, setViewing] = useState<number | null>(null)
  const portraits = project.characters.flatMap((character) =>
    character.portrait?.url
      ? [
          {
            id: character.id,
            url: character.portrait.url,
            alt: `${character.name}: ${character.appearance}`,
          },
        ]
      : []
  )

  if (project.characters.length === 0) {
    return (
      <p className='bg-card/60 text-muted-foreground rounded-xl border p-6 text-center text-sm'>
        {t('This script has no named characters. Continue to the storyboard.')}
      </p>
    )
  }

  return (
    <>
      <motion.ul
        variants={CARD_STAGGER_VARIANTS}
        initial='initial'
        animate='animate'
        className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'
      >
        {project.characters.map((character) => {
          const status = character.portrait?.status
          return (
            <motion.li
              key={character.id}
              variants={CARD_ITEM_VARIANTS}
              className='bg-card/70 flex flex-col overflow-hidden rounded-2xl border shadow-sm backdrop-blur transition-shadow hover:shadow-xl'
            >
              <div className='bg-muted/40 relative aspect-square w-full overflow-hidden'>
                <Portrait
                  character={character}
                  onView={() =>
                    setViewing(
                      portraits.findIndex((item) => item.id === character.id)
                    )
                  }
                />
              </div>
              <div className='flex flex-1 flex-col gap-2 p-3'>
                <p className='text-sm font-semibold'>{character.name}</p>
                <Textarea
                  aria-label={t('Appearance of {{name}}', {
                    name: character.name,
                  })}
                  value={character.appearance}
                  onChange={(event) =>
                    updateCharacter(project.id, character.id, () => ({
                      appearance: event.target.value,
                    }))
                  }
                  className='min-h-20 text-xs'
                />
                <Button
                  variant='outline'
                  size='sm'
                  className='mt-auto h-7 w-full text-xs'
                  disabled={status === 'running' || props.disabled}
                  onClick={() => props.onDrawPortrait(character.id)}
                >
                  <RefreshCw className='size-3.5' aria-hidden='true' />
                  {status === 'succeeded' ? t('Redraw') : t('Draw')}
                </Button>
              </div>
            </motion.li>
          )
        })}
      </motion.ul>
      <StudioImageLightbox
        images={portraits}
        index={viewing}
        onIndexChange={setViewing}
      />
    </>
  )
}
