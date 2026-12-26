import { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowSquareOut,
  CaretDown,
  CaretRight,
  CaretUp,
  CheckCircle,
  FlipHorizontal,
  GraduationCap,
  Repeat,
  X,
} from '@phosphor-icons/react'
import type { HookStepItem } from '../types'
import { hapticLight } from '../utils/haptics'
import { formatSeconds, getYouTubeWatchUrl, sendYouTubeCommand } from '../utils/youtube'
import { BeatPulse } from './BeatPulse'
import { VideoStage } from './VideoStage'

const SPEED_OPTIONS = [0.5, 0.75, 1] as const
type PlaybackSpeed = (typeof SPEED_OPTIONS)[number]

interface TutorialPanelProps {
  item: HookStepItem
  isActive: boolean
  isTutorialVisible: boolean
  shouldMountVideo: boolean
  isMuted: boolean
  isLearned: boolean
  mirrored: boolean
  isDragging: boolean
  onToggleMirror: () => void
  onBackToClip: () => void
  onToggleLearned: () => void
  onSkipNext?: () => void
  onHideBroken?: () => void
  onGutterPointerDown: (e: React.PointerEvent) => void
  onEdgePointerDown: (e: React.PointerEvent) => void
  onGutterPointerMove: (e: React.PointerEvent) => void
  onGutterPointerUp: (e: React.PointerEvent) => void
}

export const TutorialPanel = forwardRef<HTMLIFrameElement, TutorialPanelProps>(
  function TutorialPanel(
    {
      item,
      isActive,
      isTutorialVisible,
      shouldMountVideo,
      isMuted,
      isLearned,
      mirrored,
      isDragging,
      onToggleMirror,
      onBackToClip,
      onToggleLearned,
      onSkipNext,
      onHideBroken,
      onGutterPointerDown,
      onEdgePointerDown,
      onGutterPointerMove,
      onGutterPointerUp,
    },
    ref
  ) {
    const [showCounts, setShowCounts] = useState(true)
    const [speed, setSpeed] = useState<PlaybackSpeed>(1)
    const [loopA, setLoopA] = useState<number | null>(null)
    const [loopB, setLoopB] = useState<number | null>(null)
    const [drillCount, setDrillCount] = useState<string | null>(null)
    const currentTimeRef = useRef(0)
    const lastSeekRef = useRef(0)

    const getIframe = useCallback((): HTMLIFrameElement | null => {
      return typeof ref === 'function' ? null : (ref?.current ?? null)
    }, [ref])

    // Reset loop markers & active drill row when switching tutorials
    useEffect(() => {
      setLoopA(null)
      setLoopB(null)
      setDrillCount(null)
      currentTimeRef.current = 0
      lastSeekRef.current = 0
    }, [item.tutorialVideoId])

    const applyPlaybackRate = useCallback(
      (rate: PlaybackSpeed) => {
        sendYouTubeCommand(getIframe(), 'setPlaybackRate', [rate])
      },
      [getIframe]
    )

    const handleSpeedSelect = useCallback(
      (rate: PlaybackSpeed) => {
        hapticLight()
        setSpeed(rate)
        applyPlaybackRate(rate)
      },
      [applyPlaybackRate]
    )

    const handleLoopTap = useCallback(() => {
      hapticLight()
      const now = currentTimeRef.current
      if (loopA === null) {
        setLoopA(now)
        setLoopB(null)
      } else if (loopB === null) {
        if (now > loopA + 0.5) {
          setLoopB(now)
          sendYouTubeCommand(getIframe(), 'seekTo', [loopA, true])
        } else {
          // If user tapped too quickly, bump start point to current time
          setLoopA(now)
        }
      } else {
        setLoopA(null)
        setLoopB(null)
      }
    }, [getIframe, loopA, loopB])

    const handleClearLoop = useCallback(() => {
      hapticLight()
      setLoopA(null)
      setLoopB(null)
    }, [])

    const handleTimeUpdate = useCallback(
      (currentTime: number) => {
        currentTimeRef.current = currentTime
        if (
          isActive &&
          isTutorialVisible &&
          loopA !== null &&
          loopB !== null &&
          currentTime >= loopB
        ) {
          const wallNow = Date.now()
          if (wallNow - lastSeekRef.current > 650) {
            lastSeekRef.current = wallNow
            sendYouTubeCommand(getIframe(), 'seekTo', [loopA, true])
          }
        }
      },
      [getIframe, isActive, isTutorialVisible, loopA, loopB]
    )

    const loopActive = loopA !== null && loopB !== null

    return (
      <div className="relative flex h-full w-full flex-col bg-[#0B0B0E]">
        {/* Top controls bar (swipe right anywhere here to return to clip) */}
        <div
          onPointerDown={onGutterPointerDown}
          onPointerMove={onGutterPointerMove}
          onPointerUp={onGutterPointerUp}
          onPointerCancel={onGutterPointerUp}
          style={{ touchAction: 'pan-y' }}
          className="relative z-40 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#111114] px-3 pt-[max(3.75rem,calc(env(safe-area-inset-top)+3.35rem))] pb-2"
        >
          <button
            type="button"
            onClick={onBackToClip}
            aria-label="Back to clip"
            className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-100 active:scale-[0.96]"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>Clip</span>
          </button>

          {/* 2-dot panel indicator mirroring the Clip pill (Clip ○ | Tutorial ●) */}
          <div className="inline-flex items-center gap-1.5" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
            <span className="h-1.5 w-3 rounded-full bg-[#E11D48]" />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                hapticLight()
                onToggleMirror()
              }}
              aria-pressed={mirrored}
              title="Mirror video for easier practice (saved across steps)"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-all active:scale-[0.96] ${
                mirrored
                  ? 'border-[#E11D48]/50 bg-[#E11D48]/20 text-white'
                  : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/[0.09]'
              }`}
            >
              <FlipHorizontal size={13} weight={mirrored ? 'fill' : 'regular'} />
              <span>Mirror</span>
            </button>
          </div>
        </div>

        {/* Video tutorial stage (interactive YouTube controls enabled!) */}
        <div className="relative min-h-0 flex-1 bg-[#0E0E11]">
          <VideoStage
            ref={ref}
            videoId={item.tutorialVideoId}
            title={item.title}
            shouldMount={shouldMountVideo}
            autoplay={isActive && isTutorialVisible}
            mute={isMuted || !isTutorialVisible}
            controls={true}
            mirrored={mirrored}
            isDragging={isDragging}
            label="Step-by-Step Tutorial"
            onTimeUpdate={handleTimeUpdate}
            onReady={() => {
              if (speed !== 1) applyPlaybackRate(speed)
            }}
            onSkipNext={onSkipNext}
            onHideBroken={onHideBroken}
          />

          {/* Clear visual badge when Mirror mode is active */}
          <AnimatePresence>
            {mirrored && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="liquid-glass-strong pointer-events-none absolute left-3 top-3 z-30 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-rose-200"
              >
                <FlipHorizontal size={12} weight="fill" className="text-[#E11D48]" />
                <span>Mirrored</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Left-edge transparent drag gutter: captures immediately on pointerdown so fast flicks never leak into iframe */}
          <div
            role="presentation"
            aria-label="Swipe right to return to clip"
            onPointerDown={onEdgePointerDown}
            onPointerMove={onGutterPointerMove}
            onPointerUp={onGutterPointerUp}
            onPointerCancel={onGutterPointerUp}
            style={{ touchAction: 'pan-y' }}
            className="absolute left-0 top-0 bottom-0 z-30 flex w-9 cursor-grab items-center justify-start pl-0.5 active:cursor-grabbing"
          >
            <div className="flex flex-col items-center gap-0.5 rounded-r-lg border border-l-0 border-white/15 bg-zinc-950/55 py-2.5 pl-0.5 pr-1 opacity-75">
              <CaretRight size={11} weight="bold" className="text-zinc-200" />
              <div className="h-5 w-[2px] rounded-full bg-white/40" />
            </div>
          </div>
        </div>

        {/* Step-by-step 8-count breakdown sheet (also swipeable right to return to clip) */}
        <div
          onPointerDown={onGutterPointerDown}
          onPointerMove={onGutterPointerMove}
          onPointerUp={onGutterPointerUp}
          onPointerCancel={onGutterPointerUp}
          style={{ touchAction: 'pan-y' }}
          className="relative z-40 border-t border-white/[0.08] bg-[#111114] px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#E11D48]/15 text-[#E11D48]">
                  <GraduationCap size={12} weight="fill" />
                </span>
                <h3 className="font-display truncate text-[15px] font-semibold tracking-tight text-zinc-100">
                  {item.title}
                </h3>
                <BeatPulse bpm={item.bpm} active={isActive && isTutorialVisible} />
              </div>
              <p className="mt-0.5 truncate pl-7 text-[11px] text-zinc-400">
                By {item.tutorialCreator} · {item.style} · {item.difficulty}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowCounts((s) => !s)}
              aria-expanded={showCounts}
              aria-label={showCounts ? 'Hide 8-count breakdown' : 'Show 8-count breakdown'}
              className="liquid-glass inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-300 active:scale-[0.94]"
              title={showCounts ? 'Hide counts' : 'Show counts'}
            >
              {showCounts ? <CaretDown size={15} weight="bold" /> : <CaretUp size={15} weight="bold" />}
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showCounts && (
              <motion.ol
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="mt-2.5 divide-y divide-white/[0.06] overflow-hidden border-t border-white/[0.06]"
              >
                {item.counts.map((step) => {
                  const focused = drillCount === step.count
                  return (
                    <li
                      key={step.count}
                      onClick={() => {
                        hapticLight()
                        setDrillCount((prev) => (prev === step.count ? null : step.count))
                      }}
                      className={`-mx-2 flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 transition-colors ${
                        focused ? 'bg-[#E11D48]/12' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <span
                        className={`font-mono-num shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                          focused
                            ? 'border-[#E11D48]/60 bg-[#E11D48] text-white'
                            : 'border-[#E11D48]/30 bg-[#E11D48]/12 text-rose-200'
                        }`}
                      >
                        {step.count}
                      </span>
                      <span
                        className={`text-[12px] leading-snug ${
                          focused ? 'font-medium text-zinc-100' : 'text-zinc-300'
                        }`}
                      >
                        {step.cue}
                      </span>
                    </li>
                  )
                })}
              </motion.ol>
            )}
          </AnimatePresence>

          {/* Compact practice strip: slow-mo speed + A-B loop */}
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
            <div
              className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] p-0.5"
              role="group"
              aria-label="Tutorial playback speed"
            >
              {SPEED_OPTIONS.map((rate) => {
                const active = speed === rate
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => handleSpeedSelect(rate)}
                    aria-pressed={active}
                    data-testid={`speed-${rate}`}
                    className={`font-mono-num rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-all active:scale-[0.95] ${
                      active
                        ? 'bg-[#E11D48] text-white'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {rate}×
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleLoopTap}
                aria-pressed={loopA !== null}
                data-testid="ab-loop-btn"
                title="Tap once to mark loop start A, again for end B"
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10.5px] font-semibold transition-all active:scale-[0.95] ${
                  loopActive
                    ? 'border-emerald-400/45 bg-emerald-600/25 text-emerald-200'
                    : loopA !== null
                      ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                      : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.09]'
                }`}
              >
                <Repeat size={12} weight={loopA !== null ? 'bold' : 'regular'} />
                <span className="font-mono-num">
                  {loopActive
                    ? `${formatSeconds(loopA!)}-${formatSeconds(loopB!)}`
                    : loopA !== null
                      ? `A ${formatSeconds(loopA)} · Set B`
                      : 'A-B loop'}
                </span>
              </button>
              {loopA !== null && (
                <button
                  type="button"
                  onClick={handleClearLoop}
                  aria-label="Clear A-B loop"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white active:scale-[0.94]"
                >
                  <X size={11} weight="bold" />
                </button>
              )}
            </div>
          </div>

          {/* Action footer */}
          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
            <button
              type="button"
              onClick={onToggleLearned}
              className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition-all active:scale-[0.97] ${
                isLearned
                  ? 'border-emerald-400/45 bg-emerald-600/90 text-white'
                  : 'border-white/12 bg-white/[0.06] text-zinc-100 hover:bg-white/[0.11]'
              }`}
            >
              <CheckCircle size={15} weight={isLearned ? 'fill' : 'regular'} />
              <span>{isLearned ? 'Learned' : 'Mark as learned'}</span>
            </button>

            <a
              href={getYouTubeWatchUrl(item.tutorialVideoId)}
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-glass inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-medium text-zinc-200 hover:text-white active:scale-[0.97]"
              title="Open tutorial on YouTube for speed controls & fullscreen"
            >
              <ArrowSquareOut size={14} weight="regular" />
              <span>YouTube</span>
            </a>
          </div>
        </div>
      </div>
    )
  }
)
