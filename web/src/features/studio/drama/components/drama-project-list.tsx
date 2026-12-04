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
import { Film, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useDramaStore } from '@/stores/studio-drama-store'

import { DRAMA_STAGES } from '../constants'

/** Left column of the drama view: the user's projects in this browser. */
export function DramaProjectList(props: { onNew: () => void }) {
  const { t } = useTranslation()
  const projects = useDramaStore((s) => s.projects)
  const activeId = useDramaStore((s) => s.activeId)
  const setActive = useDramaStore((s) => s.setActive)
  const removeProject = useDramaStore((s) => s.removeProject)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)

  return (
    <aside
      aria-label={t('Drama projects')}
      className='bg-background/50 sticky top-16 hidden h-[calc(100svh-4rem)] w-60 shrink-0 flex-col border-r backdrop-blur-xl md:flex xl:w-64'
    >
      <div className='flex items-center justify-between px-4 pt-4 pb-2'>
        <h2 className='text-sm font-medium'>{t('My dramas')}</h2>
        <Button variant='ghost' size='icon' className='size-7' aria-label={t('New drama')} onClick={props.onNew}>
          <Plus className='size-4' aria-hidden='true' />
        </Button>
      </div>
      <ul className='min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-4'>
        {projects.length === 0 && (
          <li className='text-muted-foreground px-2 py-8 text-center text-xs'>
            {t('Your dramas will be listed here.')}
          </li>
        )}
        {projects.map((project) => {
          const stage = DRAMA_STAGES.find((item) => item.value === project.stage)
          const active = project.id === activeId
          return (
            <li key={project.id} className='group relative'>
              <button
                type='button'
                aria-current={active ? 'true' : undefined}
                onClick={() => setActive(project.id)}
                className={cn(
                  'flex w-full items-start gap-2 rounded-lg px-2.5 py-2 pr-9 text-left text-xs transition-colors',
                  active ? 'bg-accent font-semibold' : 'hover:bg-accent/60'
                )}
              >
                <Film className='mt-0.5 size-3.5 shrink-0' aria-hidden='true' />
                <span className='min-w-0'>
                  <span className='block truncate'>
                    {project.title || project.logline || t('Untitled drama')}
                  </span>
                  <span className='text-muted-foreground block font-normal'>
                    {stage ? t(stage.labelKey) : ''}
                  </span>
                </span>
              </button>
              <Button
                variant='ghost'
                size='icon'
                className='absolute top-1.5 right-1 size-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
                aria-label={t('Delete drama')}
                onClick={() => setPendingDelete(project.id)}
              >
                <Trash2 className='size-3.5' aria-hidden='true' />
              </Button>
            </li>
          )
        })}
      </ul>
      <ConfirmDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
        title={t('Delete drama')}
        desc={t('Delete this drama from this browser? Generated files are not affected.')}
        confirmText={t('Delete')}
        destructive
        handleConfirm={() => {
          if (pendingDelete) removeProject(pendingDelete)
          setPendingDelete(null)
        }}
      />
    </aside>
  )
}
