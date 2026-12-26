import { AnimatePresence, motion } from 'framer-motion'
import { MagnifyingGlass, X } from '@phosphor-icons/react'

interface SearchSheetProps {
  open: boolean
  query: string
  matchCount: number
  onQueryChange: (q: string) => void
  onClose: () => void
}

const QUICK_TAGS = ['Bollywood', 'South Indian', 'Punjabi', 'K-Pop', 'Afrobeats', 'Beginner']

export function SearchSheet({
  open,
  query,
  matchCount,
  onQueryChange,
  onClose,
}: SearchSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          onClick={onClose}
          className="absolute inset-0 z-60 bg-zinc-950/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="border-b border-white/10 bg-[#111114]/95 px-3.5 pt-[max(0.9rem,env(safe-area-inset-top))] pb-3.5 shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <div className="flex flex-1 items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3 py-2 transition-colors focus-within:border-[#E11D48]/60">
                <MagnifyingGlass size={15} className="shrink-0 text-zinc-400" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="Search song, artist, style, creator..."
                  className="w-full bg-transparent text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => onQueryChange('')}
                    aria-label="Clear search"
                    className="text-zinc-400 hover:text-white"
                  >
                    <X size={14} weight="bold" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white"
              >
                Done
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="no-scrollbar fade-right-mask flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto pr-5">
                {QUICK_TAGS.map((tag) => {
                  const active = query.trim().toLowerCase() === tag.toLowerCase()
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onQueryChange(active ? '' : tag)}
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors active:scale-[0.96] ${
                        active
                          ? 'border-[#E11D48]/60 bg-[#E11D48] text-white'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.09] hover:text-white'
                      }`}
                    >
                      {tag}
                    </button>
                  )
                })}
              </div>
              <span className="font-mono-num shrink-0 text-[10.5px] text-zinc-400">
                {matchCount} {matchCount === 1 ? 'step' : 'steps'}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
