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
import { KeyRound, Music } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CARD_ITEM_VARIANTS, CARD_STAGGER_VARIANTS } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
import { useStudioHistoryStore } from '@/stores/studio-history-store'

import { useStudioGeneration } from '../hooks/use-studio-generation'
import { useStudioModels } from '../hooks/use-studio-models'
import { useStudioToken } from '../hooks/use-studio-token'
import {
  MUSIC_SHOWCASE,
  STUDIO_ACCENTS,
  type MusicShowcaseExample,
} from '../showcase'
import {
  StudioMusicComposer,
  type MusicComposerDraft,
} from './studio-music-composer'
import { StudioMusicGallery } from './studio-music-gallery'
import { StudioArt } from './studio-art'
import { StudioHero } from './studio-hero'
import { StudioModelList } from './studio-model-list'
import { StudioSignInDialog } from './studio-sign-in-dialog'
import { StudioTokenSelect } from './studio-token-select'

function MusicShowcase(props: {
  onUse: (example: MusicShowcaseExample) => void
}) {
  const { t } = useTranslation()
  const accent = STUDIO_ACCENTS.music

  return (
    <section aria-labelledby='studio-music-showcase' className='space-y-4'>
      <div>
        <h2 id='studio-music-showcase' className='text-lg font-semibold'>
          {t('Inspiration')}
        </h2>
        <p className='text-muted-foreground text-sm'>
          {t('Pick an example to start from its description and tags.')}
        </p>
      </div>
      <motion.ul
        variants={CARD_STAGGER_VARIANTS}
        initial='initial'
        animate='animate'
        className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'
      >
        {MUSIC_SHOWCASE.map((example) => {
          const title = t(example.titleKey)
          return (
            <motion.li key={example.id} variants={CARD_ITEM_VARIANTS}>
              <motion.button
                type='button'
                aria-label={t('Use the "{{title}}" example', { title })}
                onClick={() => props.onUse(example)}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.98 }}
                className='studio-shine bg-card/70 group focus-visible:ring-ring relative flex h-full w-full flex-col overflow-hidden rounded-2xl border text-left shadow-sm backdrop-blur transition-shadow outline-none hover:shadow-xl focus-visible:ring-2'
              >
                <StudioArt
                  art={example.art}
                  animated
                  className='h-28 w-full transition-transform duration-700 group-hover:scale-105'
                />
                <span className='absolute top-3 right-3 flex size-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur'>
                  <Music className='size-4' aria-hidden='true' />
                </span>
                <span className='flex flex-1 flex-col gap-1.5 p-4'>
                  <span className='text-sm font-semibold'>{title}</span>
                  <span className='text-muted-foreground line-clamp-2 text-xs leading-5'>
                    {t(example.promptKey)}
                  </span>
                  <span className='mt-auto flex flex-wrap gap-1 pt-2'>
                    {example.tags.split(', ').map((tag) => (
                      <span
                        key={tag}
                        className={cn(
                          'rounded-full border px-2 py-0.5 text-[10px]',
                          'border-border/70 text-muted-foreground'
                        )}
                      >
                        {tag}
                      </span>
                    ))}
                    {example.instrumental && (
                      <span
                        className={cn(
                          'rounded-full bg-gradient-to-r px-2 py-0.5 text-[10px] text-white',
                          accent.gradient
                        )}
                      >
                        {t('Instrumental')}
                      </span>
                    )}
                  </span>
                </span>
              </motion.button>
            </motion.li>
          )
        })}
      </motion.ul>
    </section>
  )
}

/** Music creation: describe a song or write lyrics, then listen and download. */
export function StudioMusicPanel() {
  const { t } = useTranslation()
  const isAuthed = useAuthStore((s) => s.auth.user != null)
  const [signInOpen, setSignInOpen] = useState(false)
  const [draft, setDraft] = useState<{
    id: number
    value: MusicComposerDraft
  } | null>(null)
  const [selectedModel, setSelectedModel] = useState<string>()

  const token = useStudioToken()
  const models = useStudioModels({
    isAuthed,
    tokenId: token.selectedToken?.id,
    apiKey: token.apiKey,
  })
  const generation = useStudioGeneration(token.selectedToken?.id, token.apiKey)
  const hasCreations = useStudioHistoryStore((s) =>
    s.jobs.some((job) => job.mode === 'music')
  )

  const musicModels = models.groups.music
  // The list can shrink when the token changes, so fall back to the first
  // available model instead of keeping a stale selection.
  const activeModel =
    selectedModel && musicModels.includes(selectedModel)
      ? selectedModel
      : (musicModels[0] ?? '')
  const noTokens = isAuthed && !token.isLoading && token.tokens.length === 0
  const noModels =
    isAuthed &&
    !models.isLoading &&
    Boolean(token.apiKey) &&
    musicModels.length === 0

  const handleUseExample = (example: MusicShowcaseExample) => {
    setDraft((current) => ({
      id: (current?.id ?? 0) + 1,
      value: {
        mode: 'inspiration',
        prompt: t(example.promptKey),
        tags: example.tags.split(', '),
        instrumental: example.instrumental,
      },
    }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const renderComposer = () => {
    if (token.isLoading || (token.apiKey && models.isLoading)) {
      return <Skeleton className='h-52 w-full rounded-2xl' />
    }
    if (noTokens) {
      return (
        <EmptyState
          bordered
          icon={KeyRound}
          className='bg-background/70 min-h-[220px] rounded-2xl backdrop-blur'
          title={t('Create an API key to start')}
          description={t(
            'Creations are billed to the API key you choose, just like API calls.'
          )}
          action={
            <Button render={<Link to='/keys' />}>{t('Manage API keys')}</Button>
          }
        />
      )
    }
    return (
      <div className='space-y-2'>
        <StudioMusicComposer
          key={draft?.id ?? 0}
          draft={draft?.value}
          model={activeModel || undefined}
          guest={!isAuthed}
          onGuestSubmit={() => setSignInOpen(true)}
          disabled={isAuthed && (!token.apiKey || noModels)}
          onCreate={(params, summary) =>
            void generation.createMusic(params, summary)
          }
        />
        {noModels && (
          <p className='text-muted-foreground px-1 text-sm' role='status'>
            {t('This API key has no music generation models available.')}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className='flex min-h-[calc(100svh-4rem)]'>
      <StudioModelList
        view='music'
        models={musicModels}
        value={activeModel}
        onChange={setSelectedModel}
        isLoading={token.isLoading || models.isLoading}
        emptyText={t('No music generation models available.')}
      />
      <div className='mx-auto w-full max-w-[1400px] min-w-0 flex-1 space-y-8 px-3 py-6 sm:px-6 sm:py-8 xl:px-10'>
        <StudioHero
          view='music'
          eyebrow={t('Songs, lyrics and soundtracks')}
          title={t('Music generation')}
          description={t(
            'Describe a song or write your own lyrics, pick styles, and get two versions back. Pick a model on the left.'
          )}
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

        {renderComposer()}

        {isAuthed && hasCreations && <StudioMusicGallery />}

        <MusicShowcase onUse={handleUseExample} />

        <StudioSignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
      </div>
    </div>
  )
}
