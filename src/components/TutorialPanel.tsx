import { forwardRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowSquareOut,
  CaretDown,
  CaretUp,
  CheckCircle,
  FlipHorizontal,
  GraduationCap,
} from '@phosphor-icons/react'
import type { HookStepItem } from '../types'
import { getYouTubeWatchUrl } from '../utils/youtube'
import { BeatPulse } from './BeatPulse'
import { VideoStage } from './VideoStage'

interface TutorialPanelProps {
  item: HookStepItem
  isActive: boolean
  isTutorialVisible: boolean
  shouldMountVideo: boolean
  isMuted: boolean
  isLearned: boolean
  isDragging: boolean
  onBackToClip: () => void
  onToggleLearned: () => void
  onSkipNext?: () => void
  onHideBroken?: () => void
  onGutterPointerDown: (e: React.PointerEvent) => void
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
      isDragging,
      onBackToClip,
      onToggleLearned,
      onSkipNext,
      onHideBroken,
      onGutterPointerDown,
      onGutterPointerMove,
      onGutterPointerUp,
    },
    ref
  ) {
    const [mirrored, setMirrored] = useState(false)
    const [showCounts, setShowCounts] = useState(true)

    return (
      <div className="relative flex h-full w-full flex-col bg-[#0B0B0E]">
        {/* Top controls bar (sits cleanly above video player) */}
        <div className="relative z-40 flex items-center justify-between gap-2 bg-[#111114] px-3 pt-[max(3.6rem,calc(env(safe-area-inset-top)+3.25rem))] pb-2.5 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={onBackToClip}
            aria-label="Back to clip"
            className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-100 transition-transform active:scale-[0.96]"
          >
            <ArrowLeft size={14} weight="bold" />
            <span>Clip</span>
          </button>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E11D48]/14 border border-[#E11D48]/30 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
              <GraduationCap size={13} weight="fill" className="text-[#E11D48]" />
              <span>Tutorial</span>
            </span>

            <button
              type="button"
              onClick={() => setMirrored((m) => !m)}
              aria-pressed={mirrored}
              title="Mirror video for easier practice"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all active:scale-[0.96] ${
                mirrored
                  ? 'border-[#E11D48]/45 bg-[#E11D48]/20 text-white'
                  : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/[0.09]'
              }`}
            >
              <FlipHorizontal size={13} weight={mirrored ? 'fill' : 'regular'} />
              <span>Mirror</span>
            </button>
          </div>
        </div>

        {/* Video tutorial stage (interactive YouTube controls enabled!) */}
        <div className="relative min-h-0 flex-1 bg-[#111114]">
          <VideoStage
            ref={ref}
            videoId={item.tutorialVideoId}
            title={item.title}
            shouldMount={shouldMountVideo && isTutorialVisible}
            autoplay={isActive && isTutorialVisible}
            mute={isMuted}
            controls={true}
            mirrored={mirrored}
            isDragging={isDragging}
            label="Step-by-Step Tutorial"
            onSkipNext={onSkipNext}
            onHideBroken={onHideBroken}
          />

          {/* Right-edge transparent drag gutter: lets user swipe LEFT back to clip while center player stays 100% clickable */}
          <div
            role="presentation"
            aria-label="Swipe left to return to clip"
            onPointerDown={onGutterPointerDown}
            onPointerMove={onGutterPointerMove}
            onPointerUp={onGutterPointerUp}
            onPointerCancel={onGutterPointerUp}
            style={{ touchAction: 'pan-y' }}
            className="absolute right-0 top-0 bottom-0 z-30 flex w-9 cursor-grab items-center justify-end pr-1 active:cursor-grabbing"
          >
            <div className="h-12 w-1 rounded-full bg-white/30 backdrop-blur-sm" />
          </div>
        </div>

        {/* Step-by-step 8-count breakdown sheet */}
        <div className="relative z-40 border-t border-white/[0.08] bg-[#111114] px-3.5 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display truncate text-[15px] font-semibold tracking-tight text-zinc-100">
                  {item.title}
                </h3>
                <BeatPulse bpm={item.bpm} active={isActive && isTutorialVisible} />
              </div>
              <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                By {item.tutorialCreator} · {item.difficulty} · {item.style}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowCounts((s) => !s)}
              aria-expanded={showCounts}
              className="liquid-glass inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-300 transition-transform active:scale-[0.94]"
              title={showCounts ? 'Hide counts' : 'Show counts'}
            >
              {showCounts ? <CaretDown size={15} weight="bold" /> : <CaretUp size={15} weight="bold" />}
            </button>
          </div>

          {showCounts && (
            <ol className="mt-2.5 divide-y divide-white/[0.06] border-t border-white/[0.06]">
              {item.counts.map((step) => (
                <li key={step.count} className="flex items-start gap-2.5 py-2">
                  <span className="font-mono-num shrink-0 rounded-md border border-[#E11D48]/30 bg-[#E11D48]/12 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
                    {step.count}
                  </span>
                  <span className="text-[12px] leading-snug text-zinc-300">{step.cue}</span>
                </li>
              ))}
            </ol>
          )}

          {/* Action footer */}
          <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onToggleLearned}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border py-2 text-xs font-semibold transition-all active:scale-[0.98] ${
                isLearned
                  ? 'border-[#E11D48]/45 bg-[#E11D48] text-white'
                  : 'border-white/10 bg-white/[0.05] text-zinc-100 hover:bg-white/[0.09]'
              }`}
            >
              <CheckCircle size={15} weight={isLearned ? 'fill' : 'regular'} />
              <span>{isLearned ? 'Learned' : 'Mark as learned'}</span>
            </button>

            <a
              href={getYouTubeWatchUrl(item.tutorialVideoId)}
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-glass inline-flex items-center justify-center gap-1 rounded-full px-3.5 py-2 text-xs font-medium text-zinc-300 transition-transform hover:text-white active:scale-[0.97]"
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
