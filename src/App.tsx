import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  ArrowsClockwise,
  BookmarkSimple,
  FunnelX,
  Shuffle,
  Sparkle,
} from '@phosphor-icons/react'
import { BUNDLED_HOOK_STEPS } from './data/hookSteps'
import { useHookstepStore } from './hooks/useHookstepStore'
import {
  buildSmartFeedOrder,
  fetchRemoteCatalog,
  mergeCatalogs,
} from './services/catalog'
import type { FeedTab, HookStepItem, SlidePanel } from './types'
import { AddStepModal } from './components/AddStepModal'
import { DesktopLeftRail, DesktopRightRail } from './components/DesktopRails'
import { FilterSheet } from './components/FilterSheet'
import { ReelCard } from './components/ReelCard'
import { SearchSheet } from './components/SearchSheet'
import { TopBar } from './components/TopBar'
import { hapticLight } from './utils/haptics'

export default function App() {
  const {
    state,
    toggleLike,
    setLiked,
    toggleSave,
    toggleLearned,
    markWatched,
    markBroken,
    clearBroken,
    clearWatched,
    setRemoteCatalog,
    toggleMute,
    markPeekSeen,
    toggleMirrorTutorial,
    toggleAutoSkipBroken,
    addCustomStep,
    removeCustomStep,
  } = useHookstepStore()

  const [tab, setTab] = useState<FeedTab>('fresh')
  const [styleFilter, setStyleFilter] = useState<string>('All')
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  // Fresh random seed every launch so feed is never stuck in the same order!
  const [shuffleSeed, setShuffleSeed] = useState<number>(() => Date.now())
  const [activeIndex, setActiveIndex] = useState(0)
  const [settledIndex, setSettledIndex] = useState(0)
  const [panelById, setPanelById] = useState<Record<string, SlidePanel>>({})
  const [toast, setToast] = useState<string | null>(null)

  const feedRef = useRef<HTMLDivElement | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const settleTimerRef = useRef<number | null>(null)
  const autoSkipTimerRef = useRef<number | null>(null)
  const consecutiveSkipsRef = useRef(0)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200)
  }, [])

  // Merge custom user steps + cached remote catalog + bundled catalog
  const allSteps = useMemo<HookStepItem[]>(
    () => mergeCatalogs(state.customSteps, state.remoteCatalog, BUNDLED_HOOK_STEPS),
    [state.customSteps, state.remoteCatalog]
  )

  // Smart unseen-first shuffle (recomputes only when catalog or seed changes!)
  const orderedSteps = useMemo(
    () => buildSmartFeedOrder(allSteps, state.watchedIds, shuffleSeed),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allSteps, shuffleSeed]
  )

  const filteredSteps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const brokenSet = new Set(state.brokenIds)
    return orderedSteps.filter((step) => {
      // Never hide user-saved or custom items on Saved tab
      if (tab !== 'saved' && !step.isCustom && brokenSet.has(step.id)) return false
      if (tab === 'saved' && !state.savedIds.includes(step.id)) return false
      if (tab === 'gems' && !step.isGem) return false
      if (styleFilter !== 'All' && step.style !== styleFilter) return false
      if (difficultyFilter !== 'All' && step.difficulty !== difficultyFilter) return false
      if (q) {
        const hay = `${step.title} ${step.song} ${step.artist} ${step.creatorHandle} ${step.tutorialCreator} ${step.style} ${step.difficulty}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [
    orderedSteps,
    tab,
    state.savedIds,
    state.brokenIds,
    styleFilter,
    difficultyFilter,
    searchQuery,
  ])

  const unseenCount = useMemo(() => {
    const watchedSet = new Set(state.watchedIds)
    return allSteps.filter((s) => !watchedSet.has(s.id)).length
  }, [allSteps, state.watchedIds])

  // Background auto-refresh from GitHub raw JSON on launch (silent offline fallback)
  useEffect(() => {
    let active = true
    ;(async () => {
      const payload = await fetchRemoteCatalog()
      if (!active || !payload) return
      if (payload.updatedAt !== state.remoteUpdatedAt) {
        const prevCount = allSteps.length
        setRemoteCatalog(payload.items, payload.updatedAt)
        if (payload.items.length > prevCount) {
          showToast(`Updated feed: ${payload.items.length} hook steps`)
        }
      }
    })()
    return () => {
      active = false
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    const payload = await fetchRemoteCatalog()
    if (payload) {
      setRemoteCatalog(payload.items, payload.updatedAt)
    }
    setShuffleSeed(Date.now())
    setActiveIndex(0)
    if (feedRef.current) feedRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    setIsRefreshing(false)
    showToast(
      payload
        ? `Fresh mix ready (${payload.items.length} steps)`
        : 'Shuffled unseen steps first'
    )
  }, [setRemoteCatalog, showToast])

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const activeItem = filteredSteps[activeIndex] ?? null
  const activePanel: SlidePanel = activeItem ? panelById[activeItem.id] ?? 'clip' : 'clip'

  // Mark active step as watched after 2.5s so next Refresh pushes fresh steps up
  useEffect(() => {
    if (!activeItem) return
    const timer = window.setTimeout(() => {
      markWatched(activeItem.id)
    }, 2500)
    return () => window.clearTimeout(timer)
  }, [activeItem, markWatched])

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

  // Debounce heavy YouTube iframe mounting until scroll settles (60fps flicking)
  useEffect(() => {
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current)
    settleTimerRef.current = window.setTimeout(() => {
      setSettledIndex(activeIndex)
    }, 120)
    return () => {
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current)
    }
  }, [activeIndex])

  // Track vertical snap scroll cleanly
  const handleScroll = useCallback(() => {
    const el = feedRef.current
    if (!el || el.clientHeight === 0) return
    const idx = Math.round(el.scrollTop / el.clientHeight)
    const clamped = Math.max(0, Math.min(filteredSteps.length - 1, idx))
    if (clamped !== activeIndex) {
      if (autoSkipTimerRef.current) {
        window.clearTimeout(autoSkipTimerRef.current)
        autoSkipTimerRef.current = null
      }
      setActiveIndex(clamped)
      const nextStep = filteredSteps[clamped]
      if (nextStep) {
        window.history.replaceState(null, '', `#step=${nextStep.id}`)
      }
    }
  }, [activeIndex, filteredSteps])

  // Android hardware Back button: close sheets/modals -> return from Tutorial -> exit app
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const handle = CapApp.addListener('backButton', () => {
      if (searchOpen) {
        setSearchOpen(false)
      } else if (filterOpen) {
        setFilterOpen(false)
      } else if (addOpen) {
        setAddOpen(false)
      } else if (activePanel === 'tutorial') {
        hapticLight()
        setActivePanel('clip')
      } else {
        void CapApp.exitApp()
      }
    })
    return () => {
      void handle.then((l) => l.remove())
    }
  }, [searchOpen, filterOpen, addOpen, activePanel, setActivePanel])

  // Cleanup pending auto-skip timer on unmount
  useEffect(() => {
    return () => {
      if (autoSkipTimerRef.current) window.clearTimeout(autoSkipTimerRef.current)
    }
  }, [])

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Escape always closes active sheets/modals, even when an input is focused
      if (e.key === 'Escape') {
        setFilterOpen(false)
        setAddOpen(false)
        setSearchOpen(false)
        return
      }
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (filterOpen || addOpen || searchOpen) return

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
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault()
        void handleRefresh()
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
    searchOpen,
    handleRefresh,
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
      const url = `https://github.com/sajin767/hookstep#step=${item.id}`
      try {
        if (navigator.share) {
          await navigator.share({
            title: `${item.title} — Hookstep`,
            text: `Learn the ${item.song} hook step`,
            url,
          })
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
    setSearchQuery('')
  }

  const handleAddStep = (item: HookStepItem) => {
    addCustomStep(item)
    setTab('fresh')
    resetFilters()
    showToast(`Added "${item.title}"`)
    window.setTimeout(() => scrollToIndex(0), 120)
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* L0: Studio ambient floor */}
      <div className="relative h-[100dvh] w-full overflow-hidden bg-[#09090B]">
        {/* Subtle radial studio spotlight */}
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
            unseenCount={unseenCount}
          />

          {/* Center 9:16 stage */}
          <main className="relative mx-auto h-[100dvh] w-full overflow-hidden bg-[#0B0B0E] md:h-[min(calc(100dvh-40px),860px)] md:w-auto md:aspect-[9/16] md:rounded-[28px] md:device-frame">
            <TopBar
              tab={tab}
              savedCount={state.savedIds.length}
              hasActiveFilter={hasActiveFilter}
              isRefreshing={isRefreshing}
              hasSearch={Boolean(searchQuery.trim())}
              onTabChange={(next) => {
                setTab(next)
                setActiveIndex(0)
                if (feedRef.current) feedRef.current.scrollTo({ top: 0, behavior: 'auto' })
              }}
              onRefresh={() => void handleRefresh()}
              onOpenSearch={() => setSearchOpen(true)}
              onOpenFilter={() => setFilterOpen(true)}
              onOpenAdd={() => setAddOpen(true)}
            />

            {/* Vertical snap-scroll feed */}
            {filteredSteps.length > 0 ? (
              <div
                ref={feedRef}
                onScroll={handleScroll}
                data-testid="reel-feed"
                className="snap-feed no-scrollbar h-full w-full overflow-y-scroll snap-y snap-mandatory"
                style={{ overscrollBehaviorY: 'contain' }}
              >
                {filteredSteps.map((item, idx) => {
                  const isNear = Math.abs(idx - activeIndex) <= 1
                  if (!isNear) {
                    return (
                      <div
                        key={item.id}
                        aria-hidden="true"
                        className="reel-slot h-full w-full shrink-0 snap-start snap-always bg-[#0B0B0E]"
                      />
                    )
                  }
                  return (
                    <ReelCard
                      key={item.id}
                      item={item}
                      isActive={idx === activeIndex}
                      isNear={isNear}
                      shouldMountIframe={idx === settledIndex}
                      activePanel={panelById[item.id] ?? 'clip'}
                      onPanelChange={(p) =>
                        setPanelById((prev) => ({ ...prev, [item.id]: p }))
                      }
                      isLiked={state.likedIds.includes(item.id)}
                      isSaved={state.savedIds.includes(item.id)}
                      isLearned={state.learnedIds.includes(item.id)}
                      isMuted={state.isMuted}
                      mirrorTutorial={state.mirrorTutorial}
                      showPeekHint={idx === 0 && !state.seenPeek && tab === 'fresh'}
                      onPeekDone={markPeekSeen}
                      onToggleMirror={toggleMirrorTutorial}
                      onToggleLike={() => {
                        hapticLight()
                        toggleLike(item.id)
                      }}
                      onDoubleTapLike={() => {
                        hapticLight()
                        setLiked(item.id, true)
                      }}
                      onToggleSave={() => {
                        hapticLight()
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
                      onToggleMute={() => {
                        hapticLight()
                        toggleMute()
                      }}
                      onShare={() => handleShare(item)}
                      onSkipNext={() => {
                        consecutiveSkipsRef.current = 0
                        scrollToIndex(idx + 1)
                      }}
                      onClipPlaying={() => {
                        consecutiveSkipsRef.current = 0
                      }}
                      onClipEmbedError={() => {
                        if (
                          !state.autoSkipBroken ||
                          tab === 'saved' ||
                          item.isCustom ||
                          idx >= filteredSteps.length - 1 ||
                          consecutiveSkipsRef.current >= 3
                        ) {
                          return
                        }
                        consecutiveSkipsRef.current += 1
                        if (autoSkipTimerRef.current) window.clearTimeout(autoSkipTimerRef.current)
                        autoSkipTimerRef.current = window.setTimeout(() => {
                          showToast('Skipped unplayable clip')
                          scrollToIndex(idx + 1)
                        }, 1100)
                      }}
                      onHideBroken={() => {
                        markBroken(item.id)
                        showToast('Hidden broken video')
                        // Removing this card pulls the next card into `idx`; keep scroll aligned
                        window.setTimeout(() => {
                          if (feedRef.current) {
                            const targetIdx = Math.min(idx, Math.max(0, filteredSteps.length - 2))
                            feedRef.current.scrollTo({
                              top: targetIdx * feedRef.current.clientHeight,
                              behavior: 'auto',
                            })
                            setActiveIndex(targetIdx)
                          }
                        }, 40)
                      }}
                      onDeleteCustom={
                        item.isCustom
                          ? () => {
                              removeCustomStep(item.id)
                              showToast('Removed custom step')
                            }
                          : undefined
                      }
                    />
                  )
                })}

                {/* End-of-feed HackerTube refresh card */}
                <section className="flex h-full w-full shrink-0 snap-start snap-always flex-col items-center justify-center bg-[#0B0B0E] px-8 text-center">
                  <div className="liquid-glass mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-[#E11D48]">
                    <Shuffle size={28} weight="bold" />
                  </div>
                  <h2 className="font-display text-[22px] font-semibold tracking-tight text-zinc-100">
                    End of this mix
                  </h2>
                  <p className="mt-1.5 max-w-[28ch] text-[13px] leading-relaxed text-zinc-400">
                    You reached all {filteredSteps.length} hook steps here. Pull the latest catalog and shuffle a fresh queue.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleRefresh()}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#E11D48] px-5 py-2.5 text-xs font-semibold text-white transition-transform active:scale-[0.97]"
                  >
                    <ArrowsClockwise size={15} weight="bold" />
                    <span>Shuffle fresh mix</span>
                  </button>
                </section>
              </div>
            ) : (
              /* Clean empty states */
              <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center">
                <div className="liquid-glass mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-zinc-400">
                  {tab === 'saved' ? (
                    <BookmarkSimple size={28} weight="regular" />
                  ) : tab === 'gems' ? (
                    <Sparkle size={28} weight="regular" />
                  ) : (
                    <FunnelX size={28} weight="regular" />
                  )}
                </div>
                <h2 className="font-display text-[22px] font-semibold tracking-tight text-zinc-100">
                  {tab === 'saved'
                    ? 'No saved hooks yet'
                    : tab === 'gems'
                      ? 'No gems match filter'
                      : 'No matching steps'}
                </h2>
                <p className="mt-1.5 max-w-[28ch] text-[13px] leading-relaxed text-zinc-400">
                  {tab === 'saved'
                    ? 'Tap Save on any hook step to build your personal practice queue.'
                    : 'Clear search or loosen your style and difficulty filter.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetFilters()
                    setTab('fresh')
                  }}
                  className="mt-5 rounded-full border border-[#E11D48]/50 bg-[#E11D48] px-5 py-2 text-xs font-semibold text-white transition-transform active:scale-[0.97]"
                >
                  Browse fresh mix
                </button>
              </div>
            )}

            {/* Toast feedback (anchored cleanly above the swipe pill so it never overlaps Tap for sound) */}
            <AnimatePresence>
              {toast && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="liquid-glass-strong pointer-events-none absolute left-1/2 bottom-[max(4.1rem,calc(env(safe-area-inset-bottom)+3.7rem))] z-60 -translate-x-1/2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11.5px] font-medium text-zinc-100"
                >
                  {toast}
                </motion.div>
              )}
            </AnimatePresence>

            <SearchSheet
              open={searchOpen}
              query={searchQuery}
              matchCount={filteredSteps.length}
              onQueryChange={(q) => {
                setSearchQuery(q)
                setActiveIndex(0)
                if (feedRef.current) feedRef.current.scrollTo({ top: 0, behavior: 'auto' })
              }}
              onClose={() => setSearchOpen(false)}
            />

            <FilterSheet
              open={filterOpen}
              styleFilter={styleFilter}
              difficultyFilter={difficultyFilter}
              matchCount={filteredSteps.length}
              watchedCount={state.watchedIds.length}
              hiddenBrokenCount={state.brokenIds.length}
              autoSkipBroken={state.autoSkipBroken}
              onStyleChange={setStyleFilter}
              onDifficultyChange={setDifficultyFilter}
              onToggleAutoSkipBroken={() => {
                hapticLight()
                toggleAutoSkipBroken()
              }}
              onRestoreHidden={() => {
                clearBroken()
                showToast('Restored hidden videos')
              }}
              onResetWatched={() => {
                clearWatched()
                setShuffleSeed(Date.now())
                showToast('All steps marked unseen')
              }}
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
