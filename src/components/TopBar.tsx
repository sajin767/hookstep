import { motion } from 'framer-motion'
import { Plus, SlidersHorizontal } from '@phosphor-icons/react'
import type { FeedTab } from '../types'

interface TopBarProps {
  tab: FeedTab
  savedCount: number
  hasActiveFilter: boolean
  onTabChange: (tab: FeedTab) => void
  onOpenFilter: () => void
  onOpenAdd: () => void
}

const SPRING_PILL = { type: 'spring' as const, stiffness: 340, damping: 30 }

export function TopBar({
  tab,
  savedCount,
  hasActiveFilter,
  onTabChange,
  onOpenFilter,
  onOpenAdd,
}: TopBarProps) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-center justify-between px-3 pt-[max(0.7rem,env(safe-area-inset-top))] pb-2">
      {/* Left compact add custom clip button */}
      <button
        type="button"
        onClick={onOpenAdd}
        aria-label="Add custom hook step"
        data-testid="add-step-btn"
        className="liquid-glass pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full text-zinc-100 transition-transform active:scale-[0.92]"
      >
        <Plus size={16} weight="bold" />
      </button>

      {/* Center segmented feed tabs (For You | Saved) */}
      <nav
        aria-label="Feed tabs"
        className="liquid-glass pointer-events-auto inline-flex items-center gap-0.5 rounded-full p-0.5"
      >
        <button
          type="button"
          onClick={() => onTabChange('for-you')}
          data-testid="tab-for-you"
          className={`relative rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
            tab === 'for-you' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {tab === 'for-you' && (
            <motion.span
              layoutId="topTabActive"
              transition={SPRING_PILL}
              className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/15"
            />
          )}
          <span className="relative z-10">For You</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('saved')}
          data-testid="tab-saved"
          className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
            tab === 'saved' ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {tab === 'saved' && (
            <motion.span
              layoutId="topTabActive"
              transition={SPRING_PILL}
              className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/15"
            />
          )}
          <span className="relative z-10">Saved</span>
          {savedCount > 0 && (
            <span className="relative z-10 font-mono-num rounded-full bg-[#E11D48] px-1.5 text-[9.5px] leading-4 font-semibold text-white">
              {savedCount}
            </span>
          )}
        </button>
      </nav>

      {/* Right style/difficulty filter button */}
      <button
        type="button"
        onClick={onOpenFilter}
        aria-label="Filter hook steps"
        data-testid="filter-btn"
        className={`liquid-glass pointer-events-auto relative flex h-8 w-8 items-center justify-center rounded-full transition-transform active:scale-[0.92] ${
          hasActiveFilter ? 'text-white border-[#E11D48]/50' : 'text-zinc-100'
        }`}
      >
        <SlidersHorizontal size={16} weight={hasActiveFilter ? 'fill' : 'regular'} />
        {hasActiveFilter && (
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
        )}
      </button>
    </header>
  )
}
