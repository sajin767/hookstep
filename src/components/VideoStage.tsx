import { forwardRef, useEffect, useState } from 'react'
import { ArrowClockwise, ArrowSquareOut, VideoCameraSlash } from '@phosphor-icons/react'
import {
  buildYouTubeEmbedUrl,
  getYouTubeThumbUrl,
  getYouTubeWatchUrl,
} from '../utils/youtube'

interface VideoStageProps {
  videoId: string
  title: string
  shouldMount: boolean
  autoplay: boolean
  mute: boolean
  loop?: boolean
  controls?: boolean
  mirrored?: boolean
  isDragging?: boolean
  label: string
}

export const VideoStage = forwardRef<HTMLIFrameElement, VideoStageProps>(
  function VideoStage(
    {
      videoId,
      title,
      shouldMount,
      autoplay,
      mute,
      loop = false,
      controls = false,
      mirrored = false,
      isDragging = false,
      label,
    },
    ref
  ) {
    const [loaded, setLoaded] = useState(false)
    const [timedOut, setTimedOut] = useState(false)
    const [retryKey, setRetryKey] = useState(0)

    useEffect(() => {
      setLoaded(false)
      setTimedOut(false)
    }, [videoId, retryKey])

    useEffect(() => {
      if (!shouldMount || loaded) return
      const timer = window.setTimeout(() => {
        setTimedOut(true)
      }, 9000)
      return () => window.clearTimeout(timer)
    }, [shouldMount, loaded, retryKey])

    const thumbUrl = getYouTubeThumbUrl(videoId)
    const embedUrl = buildYouTubeEmbedUrl(videoId, {
      autoplay,
      mute,
      loop,
      controls,
    })

    return (
      <div className="relative h-full w-full overflow-hidden bg-[#111114]">
        {/* Background thumbnail preview (fast visual anchor before iframe paints) */}
        <img
          src={thumbUrl}
          alt={title}
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
            mirrored ? '-scale-x-100' : ''
          } ${loaded ? 'opacity-20' : 'opacity-65'}`}
        />

        {/* Skeleton shimmer while video frame initializes */}
        {shouldMount && !loaded && !timedOut && (
          <div className="skeleton-shimmer absolute inset-0 z-10 opacity-45" aria-hidden="true" />
        )}

        {/* Active YouTube iframe */}
        {shouldMount && (
          <iframe
            key={`${videoId}-${retryKey}`}
            ref={ref}
            src={embedUrl}
            title={`${title} — ${label}`}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onLoad={() => {
              setLoaded(true)
              setTimedOut(false)
            }}
            className={`absolute inset-0 z-20 h-full w-full border-0 bg-[#0B0B0E] transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            } ${mirrored ? '-scale-x-100' : ''} ${
              isDragging ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          />
        )}

        {/* Fallback overlay if iframe fails/times out */}
        {shouldMount && timedOut && !loaded && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0B0B0E]/88 px-6 text-center backdrop-blur-md">
            <div className="liquid-glass mb-4 flex h-12 w-12 items-center justify-center rounded-2xl text-zinc-300">
              <VideoCameraSlash size={24} weight="regular" />
            </div>
            <h3 className="font-display text-lg font-semibold tracking-tight text-zinc-100">
              Embed took too long
            </h3>
            <p className="mt-1.5 max-w-[26ch] text-xs leading-relaxed text-zinc-400">
              Some clips block web playback or stall on slow networks. You can retry or open directly on YouTube.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <a
                href={getYouTubeWatchUrl(videoId)}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass inline-flex items-center gap-1.5 rounded-full bg-[#E11D48]/90 px-4 py-2 text-xs font-semibold text-white transition-transform active:scale-[0.97]"
              >
                <ArrowSquareOut size={14} weight="bold" />
                <span>Watch on YouTube</span>
              </a>
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-zinc-200 transition-transform active:scale-[0.97]"
              >
                <ArrowClockwise size={14} weight="regular" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }
)
