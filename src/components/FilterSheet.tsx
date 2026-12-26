import { AnimatePresence, motion } from 'framer-motion'
import { X } from '@phosphor-icons/react'
import { ALL_DIFFICULTIES, ALL_STYLES } from '../data/hookSteps'

interface FilterSheetProps {
  open: boolean
  styleFilter: string
  difficultyFilter: string
  matchCount: number
  watchedCount: number
  hiddenBrokenCount: number
  autoSkipBroken: boolean
  onStyleChange: (style: string) => void
  onDifficultyChange: (diff: string) => void
  onToggleAutoSkipBroken: () => void
  onRestoreHidden: () => void
  onResetWatched: () => void
  onReset: () => void
  onClose: () => void
}

export function FilterSheet({
  open,
  styleFilter,
  difficultyFilter,
  matchCount,
  watchedCount,
  hiddenBrokenCount,
  autoSkipBroken,
  onStyleChange,
  onDifficultyChange,
  onToggleAutoSkipBroken,
  onRestoreHidden,
  onResetWatched,
  onReset,
  onClose,
}: FilterSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-60 flex items-end bg-zinc-950/65 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border-t border-white/10 bg-[#111114] px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />

            <div className="flex items-center justify-between">
              <h3 className="font-display text-[17px] font-semibold tracking-tight text-zinc-100">
                Filter hook steps
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close filter sheet"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 hover:text-white"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <div className="mt-4">
              <p className="mb-2 font-mono-num text-[10px] tracking-[0.14em] text-zinc-400 uppercase">
                Style
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_STYLES.map((st) => {
                  const active = styleFilter === st
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onStyleChange(st)}
                      className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all active:scale-[0.96] ${
                        active
                          ? 'border-[#E11D48]/60 bg-[#E11D48] text-white'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {st}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 font-mono-num text-[10px] tracking-[0.14em] text-zinc-400 uppercase">
                Difficulty
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_DIFFICULTIES.map((df) => {
                  const active = difficultyFilter === df
                  return (
                    <button
                      key={df}
                      type="button"
                      onClick={() => onDifficultyChange(df)}
                      className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all active:scale-[0.96] ${
                        active
                          ? 'border-[#E11D48]/60 bg-[#E11D48] text-white'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {df}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.08] pt-3">
              <button
                type="button"
                onClick={onToggleAutoSkipBroken}
                aria-pressed={autoSkipBroken}
                data-testid="autoskip-toggle"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors active:scale-[0.96] ${
                  autoSkipBroken
                    ? 'border-[#E11D48]/50 bg-[#E11D48]/18 text-rose-100'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    autoSkipBroken ? 'bg-[#E11D48]' : 'bg-zinc-500'
                  }`}
                />
                <span>Auto-skip unplayable: {autoSkipBroken ? 'On' : 'Off'}</span>
              </button>
              {watchedCount > 0 && (
                <button
                  type="button"
                  onClick={onResetWatched}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-zinc-300 hover:text-white"
                >
                  Reset watched ({watchedCount})
                </button>
              )}
              {hiddenBrokenCount > 0 && (
                <button
                  type="button"
                  onClick={onRestoreHidden}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-zinc-300 hover:text-white"
                >
                  Restore hidden ({hiddenBrokenCount})
                </button>
              )}
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onReset}
                className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-300 hover:text-white active:scale-[0.97]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full bg-[#E11D48] py-2.5 text-xs font-semibold text-white transition-transform active:scale-[0.98]"
              >
                Show {matchCount} {matchCount === 1 ? 'hook step' : 'hook steps'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
