import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { BookmarkSimple, FunnelX } from '@phosphor-icons/react'
import { INITIAL_HOOK_STEPS } from './data/hookSteps'
import { useHookstepStore } from './hooks/useHookstepStore'
import type { FeedTab, HookStepItem, SlidePanel } from './types'
import { AddStepModal } from './components/AddStepModal'
import { DesktopLeftRail, DesktopRightRail } from './components/DesktopRails'
import { FilterSheet } from './components/FilterSheet'
import { ReelCard } from './components/ReelCard'
import { TopBar } from './components/TopBar'

export default function App() {
  const {
    state,
    toggleLike,
    setLiked,
    toggleSave,
    toggleLearned,
    toggleMute,
    markPeekSeen,
    addCustomStep,
    removeCustomStep,
  } = useHookstepStore()

  const [tab, setTab] = useState<FeedTab>('for-you')
  const [styleFilter, setStyleFilter] = useState<string>('All')
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All')
  const [filterOpen, setFilterOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [panelById, setPanelById] = useState<Record<string, SlidePanel>>({})
  const [toast, setToast] = useState<string | null>(null)

  const feedRef = useRef<HTMLDivElement | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2000)
  }, [])

  const allSteps = useMemo<HookStepItem[]>(
    () => [...state.customSteps, ...INITIAL_HOOK_STEPS],
    [state.customSteps]
  )

  const filteredSteps = useMemo(() => {
    return allSteps.filter((step) => {
      if (tab === 'saved' && !state.savedIds.includes(step.id)) return false
      if (styleFilter !== 'All' && step.style !== styleFilter) return false
      if (difficultyFilter !== 'All' && step.difficulty !== difficultyFilter) return false
      return true
    })
  }, [allSteps, tab, state.savedIds, styleFilter, difficultyFilter])

  // Keep activeIndex in bounds whenever list shrinks
  useEffect(() => {
    if (filteredSteps.length === 0) {
      setActiveIndex(0)
    } else if (activeIndex >= filteredSteps.length) {
      setActiveIndex(filteredSteps.length - 1)
    }
  }, [filteredSteps.length, activeIndex])

  // Deep link via URL hash (#step=id)
  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (!hash.startsWith('step=')) return
    const targetId = hash.slice(5)
    const idx = filteredSteps.findIndex((s) => s.id === targetId)
    if (idx >= 0 && feedRef.current) {
      setActiveIndex(idx)
      feedRef.current.scrollTo({ top: idx * feedRef.current.clientHeight, behavior: 'auto' })
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const activeItem = filteredSteps[activeIndex] ?? null
  const activePanel: SlidePanel = activeItem ? panelById[activeItem.id] ?? 'clip' : 'clip'

  const setActivePanel = useCallback(
    (panel: SlidePanel) => {
      if (!activeItem) return
      setPanelById((prev) => ({ ...prev, [activeItem.id]: panel }))
    },
    [activeItem]
  )

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(filteredSteps.length - 1, idx))
      setActiveIndex(clamped)
      if (feedRef.current) {
        feedRef.current.scrollTo({
          top: clamped * feedRef.current.clientHeight,
          behavior: 'smooth',
        })
      }
    },
    [filteredSteps.length]
  )

  // Track vertical snap scroll cleanly
  const handleScroll = useCallback(() => {
    const el = feedRef.current
    if (!el || el.clientHeight === 0) return
    const idx = Math.round(el.scrollTop / el.clientHeight)
    const clamped = Math.max(0, Math.min(filteredSteps.length - 1, idx))
    if (clamped !== activeIndex) {
      setActiveIndex(clamped)
      const nextStep = filteredSteps[clamped]
      if (nextStep) {
        window.history.replaceState(null, '', `#step=${nextStep.id}`)
      }
    }
  }, [activeIndex, filteredSteps])

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'Escape') {
        setFilterOpen(false)
        setAddOpen(false)
        return
      }
      if (filterOpen || addOpen) return

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault()
        scrollToIndex(activeIndex + 1)
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault()
        scrollToIndex(activeIndex - 1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setActivePanel('tutorial')
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setActivePanel('clip')
      } else if (e.key.toLowerCase() === 's' && activeItem) {
        toggleSave(activeItem.id)
        showToast(state.savedIds.includes(activeItem.id) ? 'Removed from Saved' : 'Saved hook step')
      } else if (e.key.toLowerCase() === 'l' && activeItem) {
        toggleLike(activeItem.id)
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute()
        showToast(state.isMuted ? 'Sound on' : 'Muted')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    activeIndex,
    activeItem,
    addOpen,
    filterOpen,
    scrollToIndex,
    setActivePanel,
    showToast,
    state.isMuted,
    state.savedIds,
    toggleLike,
    toggleMute,
    toggleSave,
  ])

  const handleShare = useCallback(
    async (item: HookStepItem) => {
      const url = `${window.location.origin}${window.location.pathname}#step=${item.id}`
      try {
        if (navigator.share) {
          await navigator.share({ title: `${item.title} — Hookstep`, url })
          return
        }
      } catch {
        // Fallback to clipboard copy
      }
      try {
        await navigator.clipboard.writeText(url)
        showToast('Link copied')
      } catch {
        showToast(`Step: #step=${item.id}`)
      }
    },
    [showToast]
  )

  const hasActiveFilter = styleFilter !== 'All' || difficultyFilter !== 'All'

  const resetFilters = () => {
    setStyleFilter('All')
    setDifficultyFilter('All')
  }

  const handleAddStep = (item: HookStepItem) => {
    addCustomStep(item)
    setTab('for-you')
    resetFilters()
    showToast(`Added "${item.title}"`)
    window.setTimeout(() => scrollToIndex(0), 120)
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* L0: Studio ambient floor */}
      <div className="relative h-[100dvh] w-full overflow-hidden bg-[#09090B]">
        {/* L9: Fixed 2% grain texture (never inside scroll container) */}
        <div className="film-grain pointer-events-none fixed inset-0 z-70" aria-hidden="true" />

        {/* Subtle radial studio spotlight (neutral zinc, zero neon) */}
        <div
          className="pointer-events-none fixed inset-0 z-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(39,39,42,0.34) 0%, rgba(9,9,11,0) 62%)',
          }}
        />

        {/* Desktop 3-track studio grid | Mobile full-bleed 100dvh */}
        <div className="relative z-10 mx-auto h-[100dvh] w-full md:grid md:max-w-[1280px] md:grid-cols-[minmax(220px,1fr)_auto_minmax(220px,1fr)] md:items-center md:gap-10 md:px-8">
          <DesktopLeftRail
            totalSteps={allSteps.length}
            learnedCount={state.learnedIds.length}
          />

          {/* Center 9:16 stage */}
          <main className="relative mx-auto h-[100dvh] w-full overflow-hidden bg-[#0B0B0E] md:h-[min(calc(100dvh-40px),860px)] md:w-auto md:aspect-[9/16] md:rounded-[28px] md:device-frame">
            <TopBar
              tab={tab}
              savedCount={state.savedIds.length}
              hasActiveFilter={hasActiveFilter}
              onTabChange={(next) => {
                setTab(next)
                setActiveIndex(0)
                if (feedRef.current) feedRef.current.scrollTo({ top: 0, behavior: 'auto' })
              }}
              onOpenFilter={() => setFilterOpen(true)}
              onOpenAdd={() => setAddOpen(true)}
            />

            {/* Vertical snap-scroll feed */}
            {filteredSteps.length > 0 ? (
              <div
                ref={feedRef}
                onScroll={handleScroll}
                data-testid="reel-feed"
                className="no-scrollbar h-full w-full overflow-y-scroll snap-y snap-mandatory"
                style={{ overscrollBehaviorY: 'contain' }}
              >
                {filteredSteps.map((item, idx) => (
                  <ReelCard
                    key={item.id}
                    item={item}
                    isActive={idx === activeIndex}
                    isNear={Math.abs(idx - activeIndex) <= 1}
                    activePanel={panelById[item.id] ?? 'clip'}
                    onPanelChange={(p) =>
                      setPanelById((prev) => ({ ...prev, [item.id]: p }))
                    }
                    isLiked={state.likedIds.includes(item.id)}
                    isSaved={state.savedIds.includes(item.id)}
                    isLearned={state.learnedIds.includes(item.id)}
                    isMuted={state.isMuted}
                    showPeekHint={idx === 0 && !state.seenPeek && tab === 'for-you'}
                    onPeekDone={markPeekSeen}
                    onToggleLike={() => toggleLike(item.id)}
                    onDoubleTapLike={() => setLiked(item.id, true)}
                    onToggleSave={() => {
                      toggleSave(item.id)
                      showToast(
                        state.savedIds.includes(item.id)
                          ? 'Removed from Saved'
                          : 'Saved hook step'
                      )
                    }}
                    onToggleLearned={() => {
                      toggleLearned(item.id)
                      showToast(
                        state.learnedIds.includes(item.id)
                          ? 'Marked to practice'
                          : 'Marked as learned'
                      )
                    }}
                    onToggleMute={toggleMute}
                    onShare={() => handleShare(item)}
                    onDeleteCustom={
                      item.isCustom
                        ? () => {
                            removeCustomStep(item.id)
                            showToast('Removed custom step')
                          }
                        : undefined
                    }
                  />
                ))}
              </div>
            ) : (
              /* Clean empty states for Saved tab or strict filters */
              <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center">
                <div className="liquid-glass mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-zinc-400">
                  {tab === 'saved' ? (
                    <BookmarkSimple size={28} weight="regular" />
                  ) : (
                    <FunnelX size={28} weight="regular" />
                  )}
                </div>
                <h2 className="font-display text-[22px] font-semibold tracking-tight text-zinc-100">
                  {tab === 'saved' ? 'No saved hooks yet' : 'No matching steps'}
                </h2>
                <p className="mt-1.5 max-w-[28ch] text-[13px] leading-relaxed text-zinc-400">
                  {tab === 'saved'
                    ? 'Tap Save on any hook step to build your personal practice queue.'
                    : 'Loosen your style or difficulty filter to see more hook steps.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetFilters()
                    setTab('for-you')
                  }}
                  className="mt-5 rounded-full border border-[#E11D48]/50 bg-[#E11D48] px-5 py-2 text-xs font-semibold text-white transition-transform active:scale-[0.97]"
                >
                  Browse feed
                </button>
              </div>
            )}

            {/* Toast feedback */}
            <AnimatePresence>
              {toast && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="liquid-glass-strong pointer-events-none absolute left-1/2 top-16 z-60 -translate-x-1/2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11.5px] font-medium text-zinc-100"
                >
                  {toast}
                </motion.div>
              )}
            </AnimatePresence>

            <FilterSheet
              open={filterOpen}
              styleFilter={styleFilter}
              difficultyFilter={difficultyFilter}
              matchCount={filteredSteps.length}
              onStyleChange={setStyleFilter}
              onDifficultyChange={setDifficultyFilter}
              onReset={resetFilters}
              onClose={() => setFilterOpen(false)}
            />

            <AddStepModal
              open={addOpen}
              onClose={() => setAddOpen(false)}
              onAdd={handleAddStep}
            />
          </main>

          <DesktopRightRail
            items={filteredSteps}
            activeIndex={activeIndex}
            activePanel={activePanel}
            learnedIds={state.learnedIds}
            onPanelChange={setActivePanel}
            onSelectIndex={scrollToIndex}
          />
        </div>
      </div>
    </MotionConfig>
  )
}
