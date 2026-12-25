import { motion } from 'framer-motion'
import { CheckCircle, FilmStrip, GraduationCap } from '@phosphor-icons/react'
import type { HookStepItem, SlidePanel } from '../types'

interface DesktopLeftRailProps {
  totalSteps: number
  learnedCount: number
  unseenCount: number
}

export function DesktopLeftRail({ totalSteps, learnedCount, unseenCount }: DesktopLeftRailProps) {
  return (
    <aside className="hidden md:flex h-full flex-col justify-between py-6 text-right select-none">
      <div>
        <div className="inline-flex items-center gap-2">
          <span className="font-display text-[15px] font-bold tracking-[0.14em] text-zinc-100 uppercase">
            HOOKSTEP
          </span>
          <span className="h-2 w-2 rounded-full bg-[#E11D48]" />
        </div>
        <p className="mt-1.5 text-[12px] text-zinc-400">
          Hook steps only. Slide right to learn.
        </p>
        <div className="mt-4 flex flex-col items-end gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono-num text-[11px] text-zinc-300">
            <CheckCircle size={13} weight="fill" className="text-[#E11D48]" />
            <span>
              {learnedCount} / {totalSteps} learned
            </span>
          </div>
          <span className="font-mono-num text-[10.5px] text-zinc-500">
            {unseenCount} unseen in catalog
          </span>
        </div>
      </div>

      <div className="border-t border-white/[0.08] pt-4 text-[11px] text-zinc-400 space-y-2.5">
        <div className="flex items-center justify-end gap-2">
          <span>Next / prev step</span>
          <span className="inline-flex gap-1">
            <kbd className="font-mono-num rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-200">
              ↑
            </kbd>
            <kbd className="font-mono-num rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-200">
              ↓
            </kbd>
          </span>
        </div>
        <div className="flex items-center justify-end gap-2">
          <span>Slide to tutorial</span>
          <kbd className="font-mono-num rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-200">
            →
          </kbd>
        </div>
        <div className="flex items-center justify-end gap-2">
          <span>Back to clip</span>
          <kbd className="font-mono-num rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-200">
            ←
          </kbd>
        </div>
        <div className="flex items-center justify-end gap-2">
          <span>Play / pause</span>
          <kbd className="font-mono-num rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-200">
            Space
          </kbd>
        </div>
        <div className="flex items-center justify-end gap-2">
          <span>Refresh / shuffle</span>
          <kbd className="font-mono-num rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-200">
            R
          </kbd>
        </div>
        <div className="flex items-center justify-end gap-2">
          <span>Save / mute</span>
          <span className="inline-flex gap-1">
            <kbd className="font-mono-num rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-200">
              S
            </kbd>
            <kbd className="font-mono-num rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-200">
              M
            </kbd>
          </span>
        </div>
      </div>
    </aside>
  )
}

interface DesktopRightRailProps {
  items: HookStepItem[]
  activeIndex: number
  activePanel: SlidePanel
  learnedIds: string[]
  onPanelChange: (panel: SlidePanel) => void
  onSelectIndex: (index: number) => void
}

const SPRING_MODE = { type: 'spring' as const, stiffness: 340, damping: 30 }

export function DesktopRightRail({
  items,
  activeIndex,
  activePanel,
  learnedIds,
  onPanelChange,
  onSelectIndex,
}: DesktopRightRailProps) {
  const progressPct = items.length > 0 ? ((activeIndex + 1) / items.length) * 100 : 0
  const queueItems = items.slice(
    Math.max(0, activeIndex - 1),
    Math.min(items.length, activeIndex + 4)
  )
  const queueOffset = Math.max(0, activeIndex - 1)

  return (
    <aside className="hidden md:flex h-full flex-col justify-between py-6 select-none">
      {/* Mode switcher synced with Clip <-> Tutorial slide */}
      <div>
        <p className="mb-2 font-mono-num text-[10px] tracking-[0.14em] text-zinc-500 uppercase">
          Stage View
        </p>
        <div className="liquid-glass inline-flex items-center rounded-full p-0.5">
          <button
            type="button"
            onClick={() => onPanelChange('clip')}
            className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
              activePanel === 'clip' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {activePanel === 'clip' && (
              <motion.span
                layoutId="desktopStagePill"
                transition={SPRING_MODE}
                className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/15"
              />
            )}
            <FilmStrip size={14} weight={activePanel === 'clip' ? 'fill' : 'regular'} className="relative z-10" />
            <span className="relative z-10">Clip</span>
          </button>

          <button
            type="button"
            onClick={() => onPanelChange('tutorial')}
            className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors ${
              activePanel === 'tutorial' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {activePanel === 'tutorial' && (
              <motion.span
                layoutId="desktopStagePill"
                transition={SPRING_MODE}
                className="absolute inset-0 rounded-full bg-[#E11D48] border border-[#E11D48]/50"
              />
            )}
            <GraduationCap size={14} weight={activePanel === 'tutorial' ? 'fill' : 'regular'} className="relative z-10" />
            <span className="relative z-10">Tutorial</span>
          </button>
        </div>
      </div>

      {/* Upcoming queue (hairline rows, zero enclosing card boxes) */}
      <div className="flex items-stretch gap-3.5">
        <div className="relative w-[2px] shrink-0 overflow-hidden rounded-full bg-white/10">
          <div
            className="w-full rounded-full bg-[#E11D48] transition-transform duration-300 origin-top"
            style={{
              height: '100%',
              transform: `scaleY(${Math.max(0.08, progressPct / 100)})`,
            }}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono-num text-[10px] tracking-[0.14em] text-zinc-500 uppercase">
              Queue
            </span>
            <span className="font-mono-num text-[10px] text-zinc-400">
              {items.length > 0 ? `${activeIndex + 1} / ${items.length}` : '0 / 0'}
            </span>
          </div>

          <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {queueItems.map((qItem, idx) => {
              const realIndex = queueOffset + idx
              const isCur = realIndex === activeIndex
              const isDone = learnedIds.includes(qItem.id)
              return (
                <li key={qItem.id}>
                  <button
                    type="button"
                    onClick={() => onSelectIndex(realIndex)}
                    className={`group flex w-full items-center justify-between gap-2 py-2.5 text-left transition-opacity ${
                      isCur ? 'opacity-100' : 'opacity-55 hover:opacity-90'
                    }`}
                  >
                    <div className="min-w-0 pl-2 relative">
                      {isCur && (
                        <span className="absolute left-0 top-1 bottom-1 w-[2px] rounded-full bg-[#E11D48]" />
                      )}
                      <p className="truncate text-[12.5px] font-semibold text-zinc-100">
                        {qItem.title}
                      </p>
                      <p className="truncate text-[11px] text-zinc-400">
                        {qItem.song}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isDone && (
                        <CheckCircle size={12} weight="fill" className="text-[#E11D48]" />
                      )}
                      <span className="font-mono-num text-[10px] text-zinc-400">
                        {qItem.bpm}
                      </span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </aside>
  )
}
