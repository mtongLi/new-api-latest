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
import { Link } from '@tanstack/react-router'
import { ArrowRight, KeyRound, Loader2, RefreshCw } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import { INTERFACE_LANGUAGE_OPTIONS, normalizeInterfaceLanguage } from '@/i18n/languages'
import { MOTION_TRANSITION } from '@/lib/motion'
import { useAuthStore } from '@/stores/auth-store'
import { useDramaStore } from '@/stores/studio-drama-store'

import { StudioArt } from '../../components/studio-art'
import { StudioHero } from '../../components/studio-hero'
import { StudioSignInDialog } from '../../components/studio-sign-in-dialog'
import { StudioTokenSelect } from '../../components/studio-token-select'
import { useStudioModels } from '../../hooks/use-studio-models'
import { useStudioToken } from '../../hooks/use-studio-token'
import { STUDIO_ACCENTS } from '../../showcase'
import { DRAMA_STAGES } from '../constants'
import { createDramaId } from '../prompts'
import type { DramaProject, DramaStage } from '../types'
import { useDramaPipeline, useDramaVideoPolling } from '../use-drama-pipeline'
import { DramaCastBoard } from './drama-cast-board'
import { DramaFinalCut } from './drama-final-cut'
import { DramaProjectList } from './drama-project-list'
import { DramaScriptEditor } from './drama-script-editor'
import { DramaSetupForm, type DramaSetupValues } from './drama-setup-form'
import { DramaShotBoard } from './drama-shot-board'
import { DramaStepper } from './drama-stepper'

function stageIndex(stage: DramaStage): number {
  return DRAMA_STAGES.findIndex((item) => item.value === stage)
}

function laterStage(a: DramaStage, b: DramaStage): DramaStage {
  return stageIndex(a) >= stageIndex(b) ? a : b
}

/** Full-width "the writers' room is working" state while the script loads. */
function WritingScript() {
  const { t } = useTranslation()
  return (
    <div role='status' className='relative flex min-h-80 items-center justify-center overflow-hidden rounded-2xl border'>
      <StudioArt
        art={{ colors: STUDIO_ACCENTS.drama.glow, pattern: 'waves' }}
        animated
        className='absolute inset-0 opacity-70'
      />
      <div className='relative flex flex-col items-center gap-2 text-white drop-shadow'>
        <Loader2 className='size-7 animate-spin' aria-hidden='true' />
        <p className='text-lg font-semibold'>{t('Writing the script...')}</p>
        <p className='text-sm opacity-90'>
          {t('Building the hook, the twist and every shot. This takes about a minute.')}
        </p>
      </div>
    </div>
  )
}

export function StudioDramaPanel() {
  const { t, i18n } = useTranslation()
  const isAuthed = useAuthStore((s) => s.auth.user != null)
  const projects = useDramaStore((s) => s.projects)
  const activeId = useDramaStore((s) => s.activeId)
  const addProject = useDramaStore((s) => s.addProject)
  const updateProject = useDramaStore((s) => s.updateProject)
  const setActive = useDramaStore((s) => s.setActive)
  // The step being viewed, remembered per project; defaults to the furthest.
  const [view, setView] = useState<{ id: string | null; stage: DramaStage } | null>(null)
  const [writing, setWriting] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)

  const token = useStudioToken()
  const models = useStudioModels({
    isAuthed,
    tokenId: token.selectedToken?.id,
    apiKey: token.apiKey,
  })
  const pipeline = useDramaPipeline(token.selectedToken?.id, token.apiKey)
  useDramaVideoPolling(isAuthed)

  const project = projects.find((item) => item.id === activeId) ?? null
  const stage =
    view && view.id === (project?.id ?? null)
      ? view.stage
      : (project?.stage ?? 'idea')
  const setViewStage = (next: DramaStage, id = project?.id ?? null) =>
    setView({ id, stage: next })
  const noTokens = isAuthed && !token.isLoading && token.tokens.length === 0
  const language =
    INTERFACE_LANGUAGE_OPTIONS.find(
      (option) =>
        option.code === normalizeInterfaceLanguage(i18n.resolvedLanguage)
    )?.label ?? 'English'

  const goTo = (next: DramaStage) => setViewStage(next)
  const advance = (target: DramaProject, next: DramaStage) => {
    updateProject(target.id, { stage: laterStage(target.stage, next) })
    setViewStage(next)
  }

  const handleStart = async (values: DramaSetupValues) => {
    if (!isAuthed) {
      setSignInOpen(true)
      return
    }
    // Rewriting an existing project keeps its id and history.
    const id = project?.id ?? createDramaId('drama')
    const now = Date.now()
    const base = {
      logline: values.logline,
      genre: values.genre,
      style: values.style,
      aspect: values.aspect,
      shotCount: values.shotCount,
      models: values.models,
    }
    if (project) updateProject(id, base)
    else {
      addProject({
        id,
        title: '',
        synopsis: '',
        characters: [],
        shots: [],
        stage: 'idea',
        tokenId: token.selectedToken?.id,
        createdAt: now,
        updatedAt: now,
        ...base,
      })
    }
    setViewStage('idea', id)
    setWriting(true)
    try {
      await pipeline.writeScript(id, { ...base, language })
      setViewStage('script', id)
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? `${t('Could not write the script')}: ${error.message}`
          : t('Could not write the script')
      )
    } finally {
      setWriting(false)
    }
  }

  const handleNew = () => {
    setActive(null)
    setView(null)
  }

  const renderStage = () => {
    if (writing) return <WritingScript />
    if (!project || stage === 'idea') {
      if (noTokens) {
        return (
          <EmptyState
            bordered
            icon={KeyRound}
            className='bg-background/70 min-h-[220px] rounded-2xl backdrop-blur'
            title={t('Create an API key to start')}
            description={t('Creations are billed to the API key you choose, just like API calls.')}
            action={<Button render={<Link to='/keys' />}>{t('Manage API keys')}</Button>}
          />
        )
      }
      return (
        <DramaSetupForm
          key={project?.id ?? 'new'}
          models={{
            text: models.textModels,
            image: models.groups.image,
            video: models.groups.video,
          }}
          defaults={
            project
              ? {
                  logline: project.logline,
                  genre: project.genre,
                  style: project.style as DramaSetupValues['style'],
                  aspect: project.aspect,
                  shotCount: project.shotCount,
                  models: project.models,
                }
              : undefined
          }
          guest={!isAuthed}
          disabled={writing || (isAuthed && models.isLoading)}
          onStart={(values) => void handleStart(values)}
        />
      )
    }
    if (stage === 'script') return <DramaScriptEditor project={project} />
    if (stage === 'cast') {
      return (
        <DramaCastBoard
          project={project}
          disabled={!token.apiKey}
          onDrawPortrait={(characterId) =>
            void pipeline.generatePortrait(project.id, characterId)
          }
        />
      )
    }
    if (stage === 'final') return <DramaFinalCut project={project} />
    return (
      <DramaShotBoard
        project={project}
        mode={stage === 'storyboard' ? 'storyboard' : 'shots'}
        disabled={!token.apiKey}
        onRegenerateFrame={(shotId) => void pipeline.generateFrame(project.id, shotId)}
        onGenerateClip={(shotId) => void pipeline.generateClip(project.id, shotId)}
      />
    )
  }

  const renderActions = () => {
    if (!project || writing) return null
    const frames = project.shots.filter((shot) => shot.image.status === 'succeeded').length
    const clips = project.shots.filter((shot) => shot.video.status === 'succeeded').length
    const drawing = project.shots.some((shot) => shot.image.status === 'running')
    const filming = project.shots.some((shot) => shot.video.status === 'running')
    const total = project.shots.length
    const cast = project.characters.length
    const portraits = project.characters.filter(
      (character) => character.portrait?.status === 'succeeded'
    ).length
    const designing = project.characters.some(
      (character) => character.portrait?.status === 'running'
    )
    const drawStoryboard = () => {
      advance(project, 'storyboard')
      void pipeline.generateAllFrames(project.id, true)
    }

    if (stage === 'script') {
      if (cast === 0) {
        return (
          <ActionBar
            hint={t('Edit anything above, then draw one frame per shot.')}
            primary={t('Draw the storyboard ({{count}} images)', { count: total })}
            onPrimary={drawStoryboard}
            secondary={t('Rewrite the script')}
            onSecondary={() => goTo('idea')}
          />
        )
      }
      return (
        <ActionBar
          hint={t('Edit anything above, then design a look for every character.')}
          primary={t('Design the characters ({{count}} portraits)', { count: cast })}
          onPrimary={() => {
            advance(project, 'cast')
            void pipeline.generateAllPortraits(project.id, true)
          }}
          secondary={t('Rewrite the script')}
          onSecondary={() => goTo('idea')}
        />
      )
    }
    if (stage === 'cast') {
      return (
        <ActionBar
          hint={t('{{done}} of {{total}} portraits ready. They keep characters consistent across frames.', {
            done: portraits,
            total: cast,
          })}
          busy={designing}
          primary={t('Draw the storyboard ({{count}} images)', { count: total })}
          primaryDisabled={designing}
          onPrimary={drawStoryboard}
          secondary={portraits < cast ? t('Draw missing portraits') : undefined}
          onSecondary={() => void pipeline.generateAllPortraits(project.id, true)}
        />
      )
    }
    if (stage === 'storyboard') {
      return (
        <ActionBar
          hint={t('{{done}} of {{total}} frames ready', { done: frames, total })}
          busy={drawing}
          primary={t('Shoot the clips ({{count}} videos)', { count: frames })}
          primaryDisabled={frames === 0 || drawing}
          onPrimary={() => {
            advance(project, 'shots')
            void pipeline.generateAllClips(project.id, true)
          }}
          secondary={frames < total ? t('Draw missing frames') : undefined}
          onSecondary={() => void pipeline.generateAllFrames(project.id, true)}
        />
      )
    }
    if (stage === 'shots') {
      return (
        <ActionBar
          hint={t('{{done}} of {{total}} clips ready', { done: clips, total })}
          busy={filming}
          primary={t('Watch the final cut')}
          primaryDisabled={clips === 0}
          onPrimary={() => advance(project, 'final')}
          secondary={clips < frames && !filming ? t('Shoot missing clips') : undefined}
          onSecondary={() => void pipeline.generateAllClips(project.id, true)}
        />
      )
    }
    return null
  }

  return (
    <div className='flex min-h-[calc(100svh-4rem)]'>
      <DramaProjectList onNew={handleNew} />
      <div className='mx-auto w-full max-w-[1400px] min-w-0 flex-1 space-y-6 px-3 py-6 sm:px-6 sm:py-8 xl:px-10'>
        <StudioHero
          view='drama'
          eyebrow={t('Idea → script → characters → storyboard → shots → final cut')}
          title={project?.title || t('Short drama')}
          description={
            project?.logline ||
            t('Turn one idea into a multi-shot short film: script, character portraits, storyboard, shot videos and a final cut, all running on the models you already use.')
          }
          actions={
            token.tokens.length > 0 ? (
              <StudioTokenSelect
                tokens={token.tokens}
                value={token.selectedToken?.id}
                onChange={token.selectToken}
              />
            ) : undefined
          }
        />

        {project && (
          <DramaStepper current={stage} reached={project.stage} onSelect={goTo} />
        )}

        <AnimatePresence mode='wait'>
          <motion.div
            key={`${project?.id ?? 'new'}-${writing ? 'writing' : stage}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={MOTION_TRANSITION.default}
          >
            {renderStage()}
          </motion.div>
        </AnimatePresence>

        {renderActions()}

        <StudioSignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
      </div>
    </div>
  )
}

function ActionBar(props: {
  hint: string
  busy?: boolean
  primary: string
  primaryDisabled?: boolean
  onPrimary: () => void
  secondary?: string
  onSecondary?: () => void
}) {
  const accent = STUDIO_ACCENTS.drama
  return (
    <div className='bg-background/80 sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border p-3 shadow-lg backdrop-blur-xl'>
      <span className='text-muted-foreground flex items-center gap-2 text-sm'>
        {props.busy && <Loader2 className='size-4 animate-spin' aria-hidden='true' />}
        {props.hint}
      </span>
      <div className='ml-auto flex items-center gap-2'>
        {props.secondary && (
          <Button variant='outline' size='sm' onClick={props.onSecondary}>
            <RefreshCw className='size-3.5' aria-hidden='true' />
            {props.secondary}
          </Button>
        )}
        <button
          type='button'
          disabled={props.primaryDisabled}
          onClick={props.onPrimary}
          className={`studio-shine studio-pan relative inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-lg bg-gradient-to-r px-4 text-sm font-semibold text-white shadow-md transition-[transform,box-shadow] hover:shadow-lg active:scale-95 disabled:bg-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none ${accent.gradient}`}
        >
          {props.primary}
          <ArrowRight className='size-4' aria-hidden='true' />
        </button>
      </div>
    </div>
  )
}
