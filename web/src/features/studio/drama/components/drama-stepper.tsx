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
import { Check } from 'lucide-react'
import { motion } from 'motion/react'
import { useTranslation } from 'react-i18next'

import { MOTION_TRANSITION } from '@/lib/motion'
import { cn } from '@/lib/utils'

import { STUDIO_ACCENTS } from '../../showcase'
import { DRAMA_STAGES } from '../constants'
import type { DramaStage } from '../types'

type DramaStepperProps = {
  current: DramaStage
  /** Furthest stage the project has reached; later stages are locked. */
  reached: DramaStage
  onSelect: (stage: DramaStage) => void
}

/** Five-step progress bar; reached steps are clickable to go back. */
export function DramaStepper(props: DramaStepperProps) {
  const { t } = useTranslation()
  const accent = STUDIO_ACCENTS.drama
  const reachedIndex = DRAMA_STAGES.findIndex((s) => s.value === props.reached)
  const currentIndex = DRAMA_STAGES.findIndex((s) => s.value === props.current)

  return (
    <nav aria-label={t('Short drama steps')}>
      <ol className='flex items-center gap-1 overflow-x-auto'>
        {DRAMA_STAGES.map((stage, index) => {
          const Icon = stage.icon
          const done = index < reachedIndex
          const active = index === currentIndex
          const locked = index > reachedIndex
          return (
            <li key={stage.value} className='flex min-w-0 flex-1 items-center gap-1'>
              <button
                type='button'
                disabled={locked}
                aria-current={active ? 'step' : undefined}
                onClick={() => props.onSelect(stage.value)}
                className={cn(
                  'relative flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors outline-none focus-visible:ring-2',
                  locked ? 'text-muted-foreground/60' : 'hover:bg-muted/60'
                )}
              >
                {active && (
                  <motion.span
                    layoutId='drama-step-active'
                    transition={MOTION_TRANSITION.spring}
                    aria-hidden='true'
                    className='bg-background ring-border absolute inset-0 rounded-xl shadow-sm ring-1'
                  />
                )}
                <span
                  className={cn(
                    'relative flex size-7 shrink-0 items-center justify-center rounded-lg',
                    active || done
                      ? cn('bg-gradient-to-br text-white shadow', accent.gradient)
                      : 'bg-muted'
                  )}
                >
                  {done && !active ? (
                    <Check className='size-3.5' aria-hidden='true' />
                  ) : (
                    <Icon className='size-3.5' aria-hidden='true' />
                  )}
                </span>
                <span className='relative hidden truncate font-medium md:inline'>
                  {t(stage.labelKey)}
                </span>
              </button>
              {index < DRAMA_STAGES.length - 1 && (
                <span
                  aria-hidden='true'
                  className={cn(
                    'h-px w-3 shrink-0',
                    index < reachedIndex ? 'bg-foreground/40' : 'bg-border'
                  )}
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
