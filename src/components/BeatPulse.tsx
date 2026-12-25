import { memo } from 'react'
import { motion } from 'framer-motion'

interface BeatPulseProps {
  bpm: number
  active: boolean
}

export const BeatPulse = memo(function BeatPulse({ bpm, active }: BeatPulseProps) {
  const beatSeconds = Math.max(0.32, Math.min(0.9, 60 / Math.max(bpm, 60)))

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/10 px-2 py-0.5 font-mono-num text-[10px] font-medium tracking-wider text-zinc-200">
      <motion.span
        className="h-1.5 w-1.5 rounded-full bg-[#E11D48]"
        animate={
          active
            ? {
                scale: [1, 1.55, 1],
                opacity: [0.7, 1, 0.7],
              }
            : { scale: 1, opacity: 0.45 }
        }
        transition={
          active
            ? {
                duration: beatSeconds,
                repeat: Infinity,
                ease: 'easeInOut',
              }
            : { duration: 0.2 }
        }
      />
      <span>{bpm} BPM</span>
    </span>
  )
})
