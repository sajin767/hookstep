import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from '@phosphor-icons/react'
import type { DanceStyle, Difficulty, HookStepItem } from '../types'
import { extractYouTubeId } from '../utils/youtube'

interface AddStepModalProps {
  open: boolean
  onClose: () => void
  onAdd: (item: HookStepItem) => void
}

export function AddStepModal({ open, onClose, onAdd }: AddStepModalProps) {
  const [title, setTitle] = useState('')
  const [song, setSong] = useState('')
  const [artist, setArtist] = useState('')
  const [clipUrl, setClipUrl] = useState('')
  const [tutorialUrl, setTutorialUrl] = useState('')
  const [style, setStyle] = useState<DanceStyle>('Bollywood')
  const [difficulty, setDifficulty] = useState<Difficulty>('Beginner')
  const [bpm, setBpm] = useState('120')
  const [cue1, setCue1] = useState('')
  const [cue2, setCue2] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clipId = extractYouTubeId(clipUrl)
    const tutId = extractYouTubeId(tutorialUrl)
    if (!title.trim() || !song.trim()) {
      setError('Enter both a hook step title and a song name.')
      return
    }
    if (!clipId || !tutId) {
      setError('Paste valid YouTube or Shorts links for both the clip and tutorial.')
      return
    }

    const newItem: HookStepItem = {
      id: `custom-${Date.now()}`,
      title: title.trim(),
      song: song.trim(),
      artist: artist.trim() || 'Custom Track',
      creatorHandle: '@you',
      tutorialCreator: 'YouTube Tutorial',
      style,
      difficulty,
      bpm: Math.max(60, Math.min(220, Number(bpm) || 120)),
      durationLabel: '0:30',
      likesBase: 1,
      clipVideoId: clipId,
      tutorialVideoId: tutId,
      clipNote: 'Added to your personal Hookstep practice feed.',
      counts: [
        { count: '1 - 2', cue: cue1.trim() || 'Watch the opening groove and lock onto the downbeat.' },
        { count: '3 - 4', cue: cue2.trim() || 'Follow the tutorial slowly, then repeat with music.' },
        { count: '5 - 6', cue: 'Connect the transition cleanly with relaxed shoulders.' },
        { count: '7 - 8', cue: 'Land on beat 8 ready to loop back to count 1.' },
      ],
      isCustom: true,
    }

    onAdd(newItem)
    setTitle('')
    setSong('')
    setArtist('')
    setClipUrl('')
    setTutorialUrl('')
    setCue1('')
    setCue2('')
    setError(null)
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-60 flex items-end bg-zinc-950/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.form
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="max-h-[86%] w-full overflow-y-auto no-scrollbar rounded-t-3xl border-t border-white/10 bg-[#111114] px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />

            <div className="flex items-center justify-between">
              <h3 className="font-display text-[17px] font-semibold tracking-tight text-zinc-100">
                Add Hook Step
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close add form"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 hover:text-white"
              >
                <X size={16} weight="bold" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-title">
                  Hook step name
                </label>
                <input
                  id="hs-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chaiyya Train Shuffle"
                  className="rounded-xl border border-white/10 bg-[#18181B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#E11D48]/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-song">
                    Song
                  </label>
                  <input
                    id="hs-song"
                    value={song}
                    onChange={(e) => setSong(e.target.value)}
                    placeholder="Song title"
                    className="rounded-xl border border-white/10 bg-[#18181B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#E11D48]/60"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-artist">
                    Artist (optional)
                  </label>
                  <input
                    id="hs-artist"
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    placeholder="Artist name"
                    className="rounded-xl border border-white/10 bg-[#18181B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#E11D48]/60"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-clip">
                  Hook step clip URL (YouTube / Shorts)
                </label>
                <input
                  id="hs-clip"
                  value={clipUrl}
                  onChange={(e) => setClipUrl(e.target.value)}
                  placeholder="https://youtube.com/shorts/..."
                  className="rounded-xl border border-white/10 bg-[#18181B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#E11D48]/60"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-tut">
                  Tutorial video URL (YouTube / Shorts)
                </label>
                <input
                  id="hs-tut"
                  value={tutorialUrl}
                  onChange={(e) => setTutorialUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="rounded-xl border border-white/10 bg-[#18181B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#E11D48]/60"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-style">
                    Style
                  </label>
                  <select
                    id="hs-style"
                    value={style}
                    onChange={(e) => setStyle(e.target.value as DanceStyle)}
                    className="rounded-xl border border-white/10 bg-[#18181B] px-2 py-2 text-xs text-zinc-100 outline-none focus:border-[#E11D48]/60"
                  >
                    <option value="Bollywood">Bollywood</option>
                    <option value="South Indian">South Indian</option>
                    <option value="Punjabi">Punjabi</option>
                    <option value="K-Pop">K-Pop</option>
                    <option value="Hip-Hop">Hip-Hop</option>
                    <option value="Pop">Pop</option>
                    <option value="Afrobeats">Afrobeats</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-diff">
                    Level
                  </label>
                  <select
                    id="hs-diff"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                    className="rounded-xl border border-white/10 bg-[#18181B] px-2 py-2 text-xs text-zinc-100 outline-none focus:border-[#E11D48]/60"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Sharp">Sharp</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-bpm">
                    BPM
                  </label>
                  <input
                    id="hs-bpm"
                    type="number"
                    min={60}
                    max={220}
                    value={bpm}
                    onChange={(e) => setBpm(e.target.value)}
                    className="font-mono-num rounded-xl border border-white/10 bg-[#18181B] px-2.5 py-2 text-xs text-zinc-100 outline-none focus:border-[#E11D48]/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-c1">
                    Count 1-2 cue (optional)
                  </label>
                  <input
                    id="hs-c1"
                    value={cue1}
                    onChange={(e) => setCue1(e.target.value)}
                    placeholder="First move cue"
                    className="rounded-xl border border-white/10 bg-[#18181B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#E11D48]/60"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-medium text-zinc-300" htmlFor="hs-c2">
                    Count 3-4 cue (optional)
                  </label>
                  <input
                    id="hs-c2"
                    value={cue2}
                    onChange={(e) => setCue2(e.target.value)}
                    placeholder="Second move cue"
                    className="rounded-xl border border-white/10 bg-[#18181B] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-[#E11D48]/60"
                  />
                </div>
              </div>

              {error && (
                <p className="text-[11.5px] font-medium text-rose-400" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="mt-2 w-full rounded-full bg-[#E11D48] py-2.5 text-xs font-semibold text-white transition-transform active:scale-[0.98]"
              >
                Add to Feed
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
