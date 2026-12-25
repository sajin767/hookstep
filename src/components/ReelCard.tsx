import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from 'framer-motion'
import {
  ArrowRight,
  BookmarkSimple,
  CheckCircle,
  GraduationCap,
  Heart,
  MusicNotes,
  Pause,
  Play,
  ShareNetwork,
  SpeakerHigh,
  SpeakerSlash,
  Trash,
} from '@phosphor-icons/react'
import type { HookStepItem, SlidePanel } from '../types'
import { formatCount, sendYouTubeCommand } from '../utils/youtube'
import { BeatPulse } from './BeatPulse'
import { TutorialPanel } from './TutorialPanel'
import { VideoStage } from './VideoStage'

interface ReelCardProps {
  item: HookStepItem
  isActive: boolean
  isNear: boolean
  shouldMountIframe: boolean
  activePanel: SlidePanel
  onPanelChange: (panel: SlidePanel) => void
  isLiked: boolean
  isSaved: boolean
  isLearned: boolean
  isMuted: boolean
  showPeekHint: boolean
  onPeekDone: () => void
  onToggleLike: () => void
  onDoubleTapLike: () => void
  onToggleSave: () => void
  onToggleLearned: () => void
  onToggleMute: () => void
  onShare: () => void
  onSkipNext?: () => void
  onHideBroken?: () => void
  onDeleteCustom?: () => void
}

const SPRING_SLIDE = { type: 'spring' as const, stiffness: 260, damping: 28, mass: 0.9 }
const SPRING_POP = { type: 'spring' as const, stiffness: 380, damping: 24 }

export function ReelCard({
  item,
  isActive,
  isNear,
  shouldMountIframe,
  activePanel,
  onPanelChange,
  isLiked,
  isSaved,
  isLearned,
  isMuted,
  showPeekHint,
  onPeekDone,
  onToggleLike,
  onDoubleTapLike,
  onToggleSave,
  onToggleLearned,
  onToggleMute,
  onShare,
  onSkipNext,
  onHideBroken,
  onDeleteCustom,
}: ReelCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const clipIframeRef = useRef<HTMLIFrameElement | null>(null)
  const tutIframeRef = useRef<HTMLIFrameElement | null>(null)

  const [isPaused, setIsPaused] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [playProgress, setPlayProgress] = useState(0)
  const [clipPlayerState, setClipPlayerState] = useState<number>(-1)
  const [heartBursts, setHeartBursts] = useState<{ id: number; x: number; y: number }[]>([])
  const [hasMountedTutorial, setHasMountedTutorial] = useState(false)
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 })

  // Gesture tracking refs (zero React re-renders during drag)
  const dragRef = useRef<{
    active: boolean
    startX: number
    startY: number
    startTime: number
    startProgress: number
    axis: 'none' | 'x' | 'y'
    width: number
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    startProgress: 0,
    axis: 'none',
    width: 390,
  })

  // 0 = Clip visible, 1 = Tutorial visible (drag RIGHT moves 0 -> 1)
  const progress = useMotionValue(activePanel === 'tutorial' ? 1 : 0)
  const clipX = useTransform(progress, [0, 1], ['0%', '100%'])
  const clipScale = useTransform(progress, [0, 1], [1, 0.94])
  const clipOpacity = useTransform(progress, [0, 1], [1, 0.55])
  const tutX = useTransform(progress, [0, 1], ['-100%', '0%'])
  const tutScale = useTransform(progress, [0, 1], [0.96, 1])

  // Sync external panel changes (button click, keyboard arrow, desktop rail)
  useEffect(() => {
    const target = activePanel === 'tutorial' ? 1 : 0
    if (target === 1) setHasMountedTutorial(true)
    const controls = animate(progress, target, {
      ...SPRING_SLIDE,
      onComplete: () => {
        if (target === 1) {
          sendYouTubeCommand(clipIframeRef.current, 'pauseVideo')
        } else {
          sendYouTubeCommand(tutIframeRef.current, 'pauseVideo')
          if (isActive && !isPaused) {
            sendYouTubeCommand(clipIframeRef.current, 'playVideo')
          }
        }
      },
    })
    return () => controls.stop()
  }, [activePanel, progress, isActive, isPaused])

  // Reset pause & progress when moving away
  useEffect(() => {
    if (!isActive) {
      setIsPaused(false)
      setPlayProgress(0)
      setClipPlayerState(-1)
      sendYouTubeCommand(clipIframeRef.current, 'pauseVideo')
      sendYouTubeCommand(tutIframeRef.current, 'pauseVideo')
    } else if (activePanel === 'clip' && !isPaused) {
      sendYouTubeCommand(clipIframeRef.current, 'playVideo')
    }
  }, [isActive, activePanel, isPaused])

  // Sync mute state via postMessage
  useEffect(() => {
    const cmd = isMuted ? 'mute' : 'unMute'
    sendYouTubeCommand(clipIframeRef.current, cmd)
    sendYouTubeCommand(tutIframeRef.current, cmd)
  }, [isMuted, activePanel, isActive])

  // One-time subtle horizontal peek on first clip to teach swipe-right organically
  useEffect(() => {
    if (!isActive || !showPeekHint || activePanel !== 'clip') return
    const timer = window.setTimeout(() => {
      const nudge = animate(progress, [0, 0.085, 0], {
        duration: 0.9,
        times: [0, 0.45, 1],
        ease: [0.16, 1, 0.3, 1],
        onComplete: onPeekDone,
      })
      return () => nudge.stop()
    }, 650)
    return () => window.clearTimeout(timer)
  }, [isActive, showPeekHint, activePanel, progress, onPeekDone])

  // Keyboard Space toggles play/pause for active clip
  useEffect(() => {
    if (!isActive) return
    const handler = (e: KeyboardEvent) => {
      if (e.code === 'Space' && activePanel === 'clip') {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
        e.preventDefault()
        setIsPaused((prev) => {
          const next = !prev
          sendYouTubeCommand(clipIframeRef.current, next ? 'pauseVideo' : 'playVideo')
          return next
        })
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isActive, activePanel])

  const settleProgress = useCallback(
    (target: 0 | 1) => {
      if (target === 1) {
        setHasMountedTutorial(true)
        if (navigator.vibrate) {
          try {
            navigator.vibrate(8)
          } catch {
            // ignore
          }
        }
      }
      onPanelChange(target === 1 ? 'tutorial' : 'clip')
      animate(progress, target, SPRING_SLIDE)
    },
    [onPanelChange, progress]
  )

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      const rect = containerRef.current?.getBoundingClientRect()
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
        startProgress: progress.get(),
        axis: 'none',
        width: rect?.width || 390,
      }
    },
    [progress]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      const d = dragRef.current
      if (!d.active) return
      const dx = e.clientX - d.startX
      const dy = e.clientY - d.startY

      if (d.axis === 'none') {
        if (Math.hypot(dx, dy) < 8) return
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          d.axis = 'x'
          setIsDragging(true)
          setHasMountedTutorial(true)
          try {
            ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          } catch {
            // ignore
          }
        } else {
          d.axis = 'y'
          d.active = false
          return
        }
      }

      if (d.axis === 'x') {
        // Drag RIGHT (dx > 0) pulls Tutorial from left (progress 0 -> 1)
        const next = Math.max(0, Math.min(1, d.startProgress + dx / d.width))
        progress.set(next)
      }
    },
    [progress]
  )

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      const d = dragRef.current
      if (!d.active) return
      const dx = e.clientX - d.startX
      const dy = e.clientY - d.startY
      const dt = Math.max(1, (performance.now() - d.startTime) / 1000)
      const vx = dx / dt
      const wasAxisX = d.axis === 'x'
      d.active = false
      d.axis = 'none'
      setIsDragging(false)

      if (wasAxisX) {
        const cur = progress.get()
        if (d.startProgress < 0.5) {
          // Starting on Clip -> drag right past 24% or fast flick opens Tutorial
          settleProgress(cur > 0.24 || vx > 420 ? 1 : 0)
        } else {
          // Starting on Tutorial -> drag left past 24% or fast flick returns to Clip
          settleProgress(cur < 0.76 || vx < -420 ? 0 : 1)
        }
        return
      }

      // Short tap on Clip gesture shield -> single tap play/pause, double tap heart burst
      if (activePanel === 'clip' && Math.hypot(dx, dy) < 8) {
        const now = performance.now()
        const prev = lastTapRef.current
        if (now - prev.time < 270 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 40) {
          const rect = containerRef.current?.getBoundingClientRect()
          const id = Date.now()
          setHeartBursts((b) => [
            ...b,
            {
              id,
              x: e.clientX - (rect?.left ?? 0),
              y: e.clientY - (rect?.top ?? 0),
            },
          ])
          window.setTimeout(() => {
            setHeartBursts((b) => b.filter((h) => h.id !== id))
          }, 700)
          onDoubleTapLike()
          lastTapRef.current = { time: 0, x: 0, y: 0 }
        } else {
          lastTapRef.current = { time: now, x: e.clientX, y: e.clientY }
          setIsPaused((p) => {
            const next = !p
            sendYouTubeCommand(clipIframeRef.current, next ? 'pauseVideo' : 'playVideo')
            return next
          })
        }
      }
    },
    [activePanel, onDoubleTapLike, progress, settleProgress]
  )

  const displayLikes = item.likesBase + (isLiked ? 1 : 0)
  const isTutorialOpen = activePanel === 'tutorial'

  return (
    <article
      ref={containerRef}
      data-step-id={item.id}
      data-panel={activePanel}
      className="reel-slot relative h-full w-full shrink-0 snap-start snap-always overflow-hidden bg-[#0B0B0E] select-none"
      style={{ overscrollBehaviorX: 'none' }}
    >
      {/* PANEL 2 (LEFT): TUTORIAL VIDEO PANEL — revealed by sliding RIGHT */}
      <motion.div
        aria-hidden={!isTutorialOpen}
        style={{ x: tutX, scale: tutScale }}
        className="absolute inset-0 z-20 will-change-transform"
      >
        <TutorialPanel
          ref={tutIframeRef}
          item={item}
          isActive={isActive}
          isTutorialVisible={isTutorialOpen || hasMountedTutorial}
          shouldMountVideo={isActive && shouldMountIframe && isTutorialOpen}
          isMuted={isMuted}
          isLearned={isLearned}
          isDragging={isDragging}
          onBackToClip={() => settleProgress(0)}
          onToggleLearned={onToggleLearned}
          onSkipNext={onSkipNext}
          onHideBroken={onHideBroken}
          onGutterPointerDown={handlePointerDown}
          onGutterPointerMove={handlePointerMove}
          onGutterPointerUp={handlePointerUp}
        />
      </motion.div>

      {/* PANEL 1 (DEFAULT): HOOK STEP PERFORMANCE CLIP */}
      <motion.div
        aria-hidden={isTutorialOpen}
        style={{ x: clipX, scale: clipScale, opacity: clipOpacity }}
        className="absolute inset-0 z-20 will-change-transform"
      >
        <VideoStage
          ref={clipIframeRef}
          videoId={item.clipVideoId}
          title={item.title}
          shouldMount={isActive && shouldMountIframe && !isTutorialOpen && isNear}
          autoplay={isActive && !isTutorialOpen && !isPaused}
          mute={isMuted}
          loop={true}
          controls={false}
          isDragging={isDragging}
          label="Hook Step Clip"
          onProgress={(ratio) => {
            if (isActive && activePanel === 'clip') setPlayProgress(ratio)
          }}
          onPlayerState={(st) => {
            setClipPlayerState(st)
          }}
          onSkipNext={onSkipNext}
          onHideBroken={onHideBroken}
        />

        {/* L4: Gradient scrims for razor-sharp typography legibility */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-32"
          style={{
            background:
              'linear-gradient(180deg, rgba(9, 9, 11, 0.88) 0%, rgba(9, 9, 11, 0.45) 50%, rgba(9, 9, 11, 0) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-72"
          style={{ background: 'var(--scrim-bottom)' }}
        />

        {/* L5: Always-on transparent gesture shield over Clip iframe so swipe-right & tap work effortlessly */}
        <div
          role="presentation"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'pan-y' }}
          className="absolute inset-0 z-35 cursor-grab active:cursor-grabbing"
          data-testid="clip-gesture-shield"
        />

        {/* Subtle left-edge Tutorial indicator strip visible on drag peek */}
        <div className="pointer-events-none absolute left-0 top-1/2 z-40 -translate-y-1/2 flex items-center pl-1.5 opacity-60">
          <div className="h-10 w-1 rounded-full bg-white/35" />
        </div>

        {/* Play/Pause center badge when paused */}
        <AnimatePresence>
          {isPaused && (
            <motion.div
              initial={{ opacity: 0, scale: 0.78 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={SPRING_POP}
              className="pointer-events-none absolute left-1/2 top-1/2 z-40 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="liquid-glass flex h-16 w-16 items-center justify-center rounded-full text-zinc-100">
                <Play size={28} weight="fill" className="ml-0.5" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Double-tap heart burst */}
        <AnimatePresence>
          {heartBursts.map((h) => (
            <motion.div
              key={h.id}
              initial={{ opacity: 0, scale: 0.4, rotate: -10 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.25, 1.1, 1.4], rotate: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              style={{ left: h.x - 36, top: h.y - 36 }}
              className="pointer-events-none absolute z-40 text-[#E11D48]"
            >
              <Heart size={72} weight="fill" />
            </motion.div>
          ))}
        </AnimatePresence>

        {/* L6: Right-edge TikTok/Reels action rail */}
        <div className="absolute right-3 bottom-24 z-40 flex flex-col items-center gap-3.5">
          {/* Like */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleLike()
            }}
            aria-label={isLiked ? 'Unlike hook step' : 'Like hook step'}
            className="flex flex-col items-center gap-1 transition-transform active:scale-[0.88]"
          >
            <motion.span
              animate={{ scale: isLiked ? [1, 1.25, 1] : 1 }}
              transition={SPRING_POP}
              className={`liquid-glass flex h-11 w-11 items-center justify-center rounded-full ${
                isLiked ? 'text-[#E11D48] border-[#E11D48]/35' : 'text-zinc-100'
              }`}
            >
              <Heart size={22} weight={isLiked ? 'fill' : 'regular'} />
            </motion.span>
            <span className="font-mono-num text-[10px] font-medium text-zinc-200 drop-shadow">
              {formatCount(displayLikes)}
            </span>
          </button>

          {/* Direct Tutorial Jump */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              settleProgress(1)
            }}
            aria-label="Open tutorial video"
            data-testid="open-tutorial-btn"
            className="flex flex-col items-center gap-1 transition-transform active:scale-[0.88]"
          >
            <span className="liquid-glass flex h-11 w-11 items-center justify-center rounded-full border-[#E11D48]/45 bg-[#E11D48]/85 text-white">
              <GraduationCap size={21} weight="fill" />
            </span>
            <span className="text-[10px] font-semibold text-zinc-100 drop-shadow">
              Learn
            </span>
          </button>

          {/* Save */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleSave()
            }}
            aria-label={isSaved ? 'Remove bookmark' : 'Save hook step'}
            className="flex flex-col items-center gap-1 transition-transform active:scale-[0.88]"
          >
            <span
              className={`liquid-glass flex h-11 w-11 items-center justify-center rounded-full ${
                isSaved ? 'text-[#E11D48] border-[#E11D48]/35' : 'text-zinc-100'
              }`}
            >
              <BookmarkSimple size={21} weight={isSaved ? 'fill' : 'regular'} />
            </span>
            <span className="text-[10px] font-medium text-zinc-200 drop-shadow">
              {isSaved ? 'Saved' : 'Save'}
            </span>
          </button>

          {/* Learned */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleLearned()
            }}
            aria-label={isLearned ? 'Mark unlearned' : 'Mark learned'}
            className="flex flex-col items-center gap-1 transition-transform active:scale-[0.88]"
          >
            <span
              className={`liquid-glass flex h-11 w-11 items-center justify-center rounded-full ${
                isLearned ? 'text-[#E11D48] border-[#E11D48]/35' : 'text-zinc-100'
              }`}
            >
              <CheckCircle size={21} weight={isLearned ? 'fill' : 'regular'} />
            </span>
            <span className="text-[10px] font-medium text-zinc-200 drop-shadow">
              {isLearned ? 'Done' : 'Learn?'}
            </span>
          </button>

          {/* Mute / Unmute */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleMute()
            }}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            className="flex flex-col items-center gap-1 transition-transform active:scale-[0.88]"
          >
            <span className="liquid-glass flex h-10 w-10 items-center justify-center rounded-full text-zinc-100">
              {isMuted ? (
                <SpeakerSlash size={18} weight="regular" />
              ) : (
                <SpeakerHigh size={18} weight="fill" />
              )}
            </span>
          </button>

          {/* Share */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onShare()
            }}
            aria-label="Share hook step link"
            className="flex flex-col items-center gap-1 transition-transform active:scale-[0.88]"
          >
            <span className="liquid-glass flex h-10 w-10 items-center justify-center rounded-full text-zinc-100">
              <ShareNetwork size={18} weight="regular" />
            </span>
          </button>

          {item.isCustom && onDeleteCustom && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onDeleteCustom()
              }}
              aria-label="Delete custom hook step"
              className="flex flex-col items-center gap-1 transition-transform active:scale-[0.88]"
            >
              <span className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 hover:text-rose-400">
                <Trash size={16} weight="regular" />
              </span>
            </button>
          )}
        </div>

        {/* L6: Bottom-left metadata + song + rotating vinyl */}
        <div className="pointer-events-none absolute left-3.5 right-20 bottom-[max(3.6rem,calc(env(safe-area-inset-bottom)+3.3rem))] z-40">
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            <span className="liquid-glass rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide text-zinc-100 uppercase">
              {item.style}
            </span>
            <span className="liquid-glass rounded-full px-2 py-0.5 text-[10px] font-medium text-zinc-300">
              {item.difficulty}
            </span>
            {item.isGem && (
              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                Gem
              </span>
            )}
            <BeatPulse bpm={item.bpm} active={isActive && !isPaused && !isTutorialOpen} />
          </div>

          <h2 className="font-display text-[21px] leading-tight font-semibold tracking-tight text-white drop-shadow-sm">
            {item.title}
          </h2>
          <p className="mt-1 line-clamp-2 max-w-[32ch] text-[12.5px] leading-snug text-zinc-200/90">
            {item.clipNote}
          </p>

          <div className="mt-2.5 flex items-center gap-2.5">
            {/* Rotating vinyl disc */}
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/20 bg-[#18181B] shadow-inner ${
                isActive && !isPaused && !isTutorialOpen ? 'vinyl-spin' : ''
              }`}
            >
              <div className="flex h-3 w-3 items-center justify-center rounded-full bg-[#E11D48]">
                <MusicNotes size={8} weight="fill" className="text-white" />
              </div>
            </div>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-semibold text-zinc-100">
                {item.song} · <span className="font-normal text-zinc-300">{item.artist}</span>
              </p>
              <p className="truncate text-[11px] text-zinc-400">
                {item.creatorHandle} · Tutorial by {item.tutorialCreator}
              </p>
            </div>
          </div>
        </div>

        {/* L6: Signature bottom swipe-right-for-tutorial pill */}
        <div className="absolute inset-x-0 bottom-[max(0.85rem,env(safe-area-inset-bottom))] z-40 flex items-center justify-center px-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              settleProgress(1)
            }}
            data-testid="slide-right-pill"
            className="liquid-glass-strong inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11.5px] font-semibold text-zinc-100 transition-transform active:scale-[0.96]"
          >
            <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
            <span>Slide right for tutorial</span>
            <motion.span
              animate={isActive && !isTutorialOpen ? { x: [0, 4, 0] } : { x: 0 }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex text-zinc-300"
            >
              <ArrowRight size={13} weight="bold" />
            </motion.span>
          </button>
        </div>

        {/* Tiny pause indicator top-left when paused */}
        {isPaused && (
          <div className="pointer-events-none absolute left-3.5 top-14 z-40 inline-flex items-center gap-1 rounded-full bg-zinc-950/60 px-2 py-0.5 font-mono-num text-[10px] text-zinc-300 backdrop-blur-sm">
            <Pause size={10} weight="fill" />
            <span>PAUSED</span>
          </div>
        )}

        {/* Sound / Tap-to-start chip if clip is muted and active */}
        {isActive && isMuted && !isTutorialOpen && clipPlayerState === 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleMute()
            }}
            className="liquid-glass-strong absolute left-3.5 top-[max(3.5rem,calc(env(safe-area-inset-top)+3rem))] z-40 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-zinc-100 transition-transform active:scale-[0.95]"
          >
            <SpeakerSlash size={13} weight="fill" className="text-[#E11D48]" />
            <span>Tap for sound</span>
          </button>
        )}

        {/* Razor-thin bottom progress accent hairline (real YouTube playback time) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-[2px] bg-white/10">
          <div
            className="h-full bg-[#E11D48] transition-[width] duration-200 ease-linear"
            style={{
              width: isTutorialOpen
                ? '100%'
                : isActive
                  ? `${Math.max(2, Math.round(playProgress * 100))}%`
                  : '0%',
            }}
          />
        </div>
      </motion.div>
    </article>
  )
}
