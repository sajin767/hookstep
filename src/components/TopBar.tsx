import { motion } from 'framer-motion'
import {
  ArrowsClockwise,
  MagnifyingGlass,
  Plus,
  SlidersHorizontal,
} from '@phosphor-icons/react'
import type { FeedTab } from '../types'

interface TopBarProps {
  tab: FeedTab
  savedCount: number
  hasActiveFilter: boolean
  isRefreshing: boolean
  hasSearch: boolean
  onTabChange: (tab: FeedTab) => void
  onRefresh: () => void
  onOpenSearch: () => void
  onOpenFilter: () => void
  onOpenAdd: () => void
}

const SPRING_PILL = { type: 'spring' as const, stiffness: 340, damping: 30 }

export function TopBar({
  tab,
  savedCount,
  hasActiveFilter,
  isRefreshing,
  hasSearch,
  onTabChange,
  onRefresh,
  onOpenSearch,
  onOpenFilter,
  onOpenAdd,
}: TopBarProps) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-50 flex items-center justify-between gap-1.5 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
      {/* Left compact actions: Add + Search */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenAdd}
          aria-label="Add custom hook step"
          title="Add custom hook step"
          data-testid="add-step-btn"
          className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-zinc-100 active:scale-[0.92]"
        >
          <Plus size={15} weight="bold" />
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search hook steps"
          title="Search hook steps"
          data-testid="search-btn"
          className={`liquid-glass relative flex h-9 w-9 items-center justify-center rounded-full active:scale-[0.92] ${
            hasSearch ? 'border-[#E11D48]/50 text-white' : 'text-zinc-100'
          }`}
        >
          <MagnifyingGlass size={15} weight={hasSearch ? 'bold' : 'regular'} />
          {hasSearch && (
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
          )}
        </button>
      </div>

      {/* Center segmented feed tabs (Fresh | Gems | Saved) */}
      <nav
        aria-label="Feed tabs"
        className="liquid-glass pointer-events-auto inline-flex items-center gap-0.5 rounded-full p-0.5"
      >
        {(
          [
            { id: 'fresh', label: 'Fresh' },
            { id: 'gems', label: 'Gems' },
            { id: 'saved', label: 'Saved' },
          ] as const
        ).map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              aria-current={active ? 'page' : undefined}
              data-testid={`tab-${item.id}`}
              className={`relative inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="topTabActive"
                  transition={SPRING_PILL}
                  className="absolute inset-0 rounded-full border border-white/15 bg-white/[0.12]"
                />
              )}
              <span className="relative z-10">{item.label}</span>
              {item.id === 'saved' && savedCount > 0 && (
                <span className="relative z-10 font-mono-num rounded-full bg-[#E11D48] px-1 text-[9px] leading-[15px] font-semibold text-white">
                  {savedCount}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Right compact actions: Refresh/Shuffle + Filter */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh and shuffle feed"
          data-testid="refresh-btn"
          title="Pull latest catalog & shuffle fresh mix"
          className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-zinc-100 active:scale-[0.92]"
        >
          <ArrowsClockwise
            size={15}
            weight="bold"
            className={isRefreshing ? 'animate-spin text-[#E11D48]' : ''}
          />
        </button>

        <button
          type="button"
          onClick={onOpenFilter}
          aria-label="Filter hook steps"
          title="Filter hook steps"
          data-testid="filter-btn"
          className={`liquid-glass relative flex h-9 w-9 items-center justify-center rounded-full active:scale-[0.92] ${
            hasActiveFilter ? 'border-[#E11D48]/50 text-white' : 'text-zinc-100'
          }`}
        >
          <SlidersHorizontal size={15} weight={hasActiveFilter ? 'fill' : 'regular'} />
          {hasActiveFilter && (
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
          )}
        </button>
      </div>
    </header>
  )
}
