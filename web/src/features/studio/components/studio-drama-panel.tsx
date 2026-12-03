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
import {
  BookOpenText,
  Clapperboard,
  Film,
  ImageIcon,
  Music,
  ScrollText,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { CARD_ITEM_VARIANTS, CARD_STAGGER_VARIANTS } from '@/lib/motion'
import { cn } from '@/lib/utils'

import { STUDIO_ACCENTS } from '../showcase'
import { StudioHero } from './studio-hero'

const STEPS = [
  { key: 'Story idea', icon: BookOpenText },
  { key: 'Script and shots', icon: ScrollText },
  { key: 'Storyboard images', icon: ImageIcon },
  { key: 'Shot videos', icon: Clapperboard },
  { key: 'Final cut', icon: Music },
] as const

/**
 * Placeholder for the short-drama pipeline: idea, script, storyboard, shots
 * and final cut, each running on the studio's existing models.
 */
export function StudioDramaPanel() {
  const { t } = useTranslation()
  const accent = STUDIO_ACCENTS.drama

  return (
    <div className='mx-auto w-full max-w-[1100px] space-y-8 px-3 py-6 sm:px-6 sm:py-8 xl:px-10'>
      <StudioHero
        view='drama'
        eyebrow={t('In development')}
        title={t('Short drama')}
        description={t(
          'Turn one idea into a multi-shot short film: script, storyboard, shot videos and a final cut, all running on the models you already use.'
        )}
        actions={
          <Badge variant='secondary' className='h-7 gap-1.5 px-3'>
            <Film className='size-3.5' aria-hidden='true' />
            {t('Coming soon')}
          </Badge>
        }
      />

      <motion.ol
        variants={CARD_STAGGER_VARIANTS}
        initial='initial'
        animate='animate'
        className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5'
      >
        {STEPS.map((step, index) => {
          const Icon = step.icon
          return (
            <motion.li
              key={step.key}
              variants={CARD_ITEM_VARIANTS}
              className='bg-card/70 relative rounded-2xl border p-4 backdrop-blur'
            >
              <span
                className={cn(
                  'mb-3 flex size-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow',
                  accent.gradient
                )}
              >
                <Icon className='size-4' aria-hidden='true' />
              </span>
              <span className='text-muted-foreground block font-mono text-[11px]'>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className='mt-0.5 block text-sm font-semibold'>
                {t(step.key)}
              </span>
            </motion.li>
          )
        })}
      </motion.ol>

      <p className='text-muted-foreground text-sm'>
        {t(
          'The pipeline will reuse the text, image and video models already available in the studio, and bill each step like a normal API call.'
        )}
      </p>
    </div>
  )
}
