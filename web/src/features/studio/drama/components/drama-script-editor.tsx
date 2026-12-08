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
import { ArrowDown, ArrowUp, Plus, Trash2, UserRound } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { MOTION_TRANSITION } from '@/lib/motion'
import { useDramaStore } from '@/stores/studio-drama-store'

import { StudioOptionSelect } from '../../components/studio-option-select'
import {
  DRAMA_SHOT_DURATION_MAX,
  DRAMA_SHOT_DURATION_MIN,
  DRAMA_SHOT_MAX,
} from '../constants'
import { createDramaId } from '../prompts'
import type { DramaProject, DramaShot } from '../types'

const DURATION_ITEMS = Array.from(
  { length: DRAMA_SHOT_DURATION_MAX - DRAMA_SHOT_DURATION_MIN + 1 },
  (_, index) => String(DRAMA_SHOT_DURATION_MIN + index)
)

/** Step 2: edit the cast bible and the shot list before spending on images. */
export function DramaScriptEditor(props: { project: DramaProject }) {
  const { t } = useTranslation()
  const project = props.project
  const updateProject = useDramaStore((s) => s.updateProject)

  const setShots = (shots: DramaShot[]) => updateProject(project.id, { shots })
  const patchShot = (id: string, patch: Partial<DramaShot>) =>
    setShots(
      project.shots.map((shot) => (shot.id === id ? { ...shot, ...patch } : shot))
    )
  const moveShot = (index: number, offset: number) => {
    const next = [...project.shots]
    const [shot] = next.splice(index, 1)
    next.splice(index + offset, 0, shot)
    setShots(next)
  }
  const addShot = (afterIndex: number) => {
    const next = [...project.shots]
    next.splice(afterIndex + 1, 0, {
      id: createDramaId('shot'),
      visual: '',
      camera: t('Medium shot, static'),
      dialogue: '',
      speaker: '',
      duration: 5,
      characterIds: [],
      image: { status: 'idle' },
      video: { status: 'idle' },
    })
    setShots(next)
  }

  const durationItems = DURATION_ITEMS.map((value) => ({
    value,
    label: t('{{count}} seconds', { count: Number(value) }),
  }))
  const totalSeconds = project.shots.reduce((sum, shot) => sum + shot.duration, 0)

  return (
    <div className='space-y-6'>
      {project.synopsis && (
        <p className='bg-card/60 rounded-xl border p-4 text-sm leading-6'>
          {project.synopsis}
        </p>
      )}

      <section aria-labelledby='drama-cast' className='space-y-3'>
        <h3 id='drama-cast' className='text-sm font-semibold'>
          {t('Cast')}
          <span className='text-muted-foreground ml-2 text-xs font-normal'>
            {t('Appearance is reused in every frame to keep characters consistent.')}
          </span>
        </h3>
        <div className='grid gap-3 md:grid-cols-2'>
          {project.characters.map((character) => (
            <div key={character.id} className='bg-card/60 flex gap-3 rounded-xl border p-3'>
              <span className='bg-muted flex size-9 shrink-0 items-center justify-center rounded-full'>
                <UserRound className='size-4' aria-hidden='true' />
              </span>
              <div className='min-w-0 flex-1 space-y-1.5'>
                <p className='text-sm font-semibold'>{character.name}</p>
                <Textarea
                  aria-label={t('Appearance of {{name}}', { name: character.name })}
                  value={character.appearance}
                  onChange={(event) =>
                    updateProject(project.id, {
                      characters: project.characters.map((item) =>
                        item.id === character.id
                          ? { ...item, appearance: event.target.value }
                          : item
                      ),
                    })
                  }
                  className='min-h-16 text-xs'
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby='drama-shots' className='space-y-3'>
        <h3 id='drama-shots' className='text-sm font-semibold'>
          {t('Shot list')}
          <span className='text-muted-foreground ml-2 text-xs font-normal'>
            {t('{{count}} shots · about {{seconds}} seconds', {
              count: project.shots.length,
              seconds: totalSeconds,
            })}
          </span>
        </h3>
        <ol className='space-y-3'>
          <AnimatePresence initial={false}>
            {project.shots.map((shot, index) => (
              <motion.li
                key={shot.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={MOTION_TRANSITION.spring}
                className='bg-card/70 rounded-2xl border p-4 backdrop-blur'
              >
                <div className='mb-3 flex items-center gap-2'>
                  <span className='bg-foreground text-background rounded-md px-2 py-0.5 font-mono text-xs'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <Input
                    aria-label={t('Camera of shot {{number}}', { number: index + 1 })}
                    value={shot.camera}
                    onChange={(event) => patchShot(shot.id, { camera: event.target.value })}
                    placeholder={t('Shot size and camera move')}
                    className='h-8 max-w-64 text-xs'
                  />
                  <StudioOptionSelect
                    label={t('Duration of shot {{number}}', { number: index + 1 })}
                    items={durationItems}
                    value={String(shot.duration)}
                    onChange={(value) => patchShot(shot.id, { duration: Number(value) })}
                  />
                  <div className='ml-auto flex items-center'>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='size-8'
                      aria-label={t('Move shot {{number}} up', { number: index + 1 })}
                      disabled={index === 0}
                      onClick={() => moveShot(index, -1)}
                    >
                      <ArrowUp className='size-4' aria-hidden='true' />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='size-8'
                      aria-label={t('Move shot {{number}} down', { number: index + 1 })}
                      disabled={index === project.shots.length - 1}
                      onClick={() => moveShot(index, 1)}
                    >
                      <ArrowDown className='size-4' aria-hidden='true' />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='size-8'
                      aria-label={t('Add a shot after shot {{number}}', { number: index + 1 })}
                      disabled={project.shots.length >= DRAMA_SHOT_MAX}
                      onClick={() => addShot(index)}
                    >
                      <Plus className='size-4' aria-hidden='true' />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='size-8'
                      aria-label={t('Delete shot {{number}}', { number: index + 1 })}
                      disabled={project.shots.length <= 1}
                      onClick={() =>
                        setShots(project.shots.filter((item) => item.id !== shot.id))
                      }
                    >
                      <Trash2 className='size-4' aria-hidden='true' />
                    </Button>
                  </div>
                </div>
                <div className='grid gap-3 md:grid-cols-[1fr_16rem]'>
                  <Textarea
                    aria-label={t('Picture of shot {{number}}', { number: index + 1 })}
                    value={shot.visual}
                    onChange={(event) => patchShot(shot.id, { visual: event.target.value })}
                    placeholder={t('What the frame shows: who, doing what, where, light and mood.')}
                    className='min-h-20 text-sm'
                  />
                  <div className='space-y-2'>
                    <Input
                      aria-label={t('Speaker of shot {{number}}', { number: index + 1 })}
                      value={shot.speaker}
                      onChange={(event) => patchShot(shot.id, { speaker: event.target.value })}
                      placeholder={t('Speaker')}
                      className='h-8 text-xs'
                    />
                    <Textarea
                      aria-label={t('Line of shot {{number}}', { number: index + 1 })}
                      value={shot.dialogue}
                      onChange={(event) => patchShot(shot.id, { dialogue: event.target.value })}
                      placeholder={t('Line (optional)')}
                      className='min-h-12 text-xs'
                    />
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </section>
    </div>
  )
}
