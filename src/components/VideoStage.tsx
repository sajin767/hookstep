import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import {
  ArrowClockwise,
  ArrowSquareOut,
  FastForward,
  VideoCameraSlash,
} from '@phosphor-icons/react'
import {
  buildYouTubeEmbedUrl,
  describeYouTubeError,
  getYouTubeThumbUrl,
  getYouTubeWatchUrl,
  sendYouTubeListening,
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
  hasActionRail?: boolean
  label: string
  onProgress?: (ratio: number) => void
  onTimeUpdate?: (currentTime: number, duration: number) => void
  onPlayerState?: (state: number) => void
  onEmbedError?: (code: number) => void
  onReady?: () => void
  onSkipNext?: () => void
  onHideBroken?: () => void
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
      hasActionRail = false,
      label,
      onProgress,
      onTimeUpdate,
      onPlayerState,
      onEmbedError,
      onReady,
      onSkipNext,
      onHideBroken,
    },
    forwardedRef
  ) {
    const localRef = useRef<HTMLIFrameElement | null>(null)
    useImperativeHandle(forwardedRef, () => localRef.current as HTMLIFrameElement)

    const [loaded, setLoaded] = useState(false)
    const [timedOut, setTimedOut] = useState(false)
    const [errorCode, setErrorCode] = useState<number | null>(null)
    const [retryKey, setRetryKey] = useState(0)

    const playerKey = `${videoId}-${label}-${retryKey}`

    useEffect(() => {
      setLoaded(false)
      setTimedOut(false)
      setErrorCode(null)
    }, [videoId, retryKey])

    useEffect(() => {
      if (!shouldMount || loaded || errorCode !== null) return
      const timer = window.setTimeout(() => {
        setTimedOut(true)
      }, 9000)
      return () => window.clearTimeout(timer)
    }, [shouldMount, loaded, errorCode, retryKey])

    // Real YouTube IFrame API postMessage listener (progress bar, state, onError)
    useEffect(() => {
      if (!shouldMount) return
      const onMessage = (event: MessageEvent) => {
        const win = localRef.current?.contentWindow
        if (!win || event.source !== win) return
        if (typeof event.data !== 'string') return
        let payload: {
          event?: string
          info?: unknown
        }
        try {
          payload = JSON.parse(event.data)
        } catch {
          return
        }

        if (payload.event === 'onError' && typeof payload.info === 'number') {
          setErrorCode(payload.info)
          onEmbedError?.(payload.info)
          return
        }

        if (payload.event === 'onStateChange' && typeof payload.info === 'number') {
          onPlayerState?.(payload.info)
          return
        }

        if (payload.event === 'infoDelivery' && payload.info && typeof payload.info === 'object') {
          const info = payload.info as {
            currentTime?: number
            duration?: number
            playerState?: number
            error?: number
          }
          if (typeof info.error === 'number' && info.error > 0) {
            setErrorCode(info.error)
            onEmbedError?.(info.error)
          }
          if (typeof info.playerState === 'number') {
            onPlayerState?.(info.playerState)
          }
          if (
            typeof info.currentTime === 'number' &&
            typeof info.duration === 'number' &&
            info.duration > 0
          ) {
            onProgress?.(Math.max(0, Math.min(1, info.currentTime / info.duration)))
            onTimeUpdate?.(info.currentTime, info.duration)
          }
        }
      }
      window.addEventListener('message', onMessage)
      return () => window.removeEventListener('message', onMessage)
    }, [shouldMount, onEmbedError, onPlayerState, onProgress, onTimeUpdate])

    const thumbUrl = getYouTubeThumbUrl(videoId)
    // Capture initial autoplay/mute per video mount so runtime play/pause/mute/preload
    // uses YouTube postMessage instead of changing iframe src and forcing a reload.
    const initOptsRef = useRef({ autoplay, mute, playerKey })
    if (initOptsRef.current.playerKey !== playerKey) {
      initOptsRef.current = { autoplay, mute, playerKey }
    }
    const embedUrl = useMemo(
      () =>
        buildYouTubeEmbedUrl(videoId, {
          autoplay: initOptsRef.current.autoplay,
          mute: initOptsRef.current.mute,
          loop,
          controls,
        }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [videoId, loop, controls, retryKey]
    )

    const hasProblem = errorCode !== null || (timedOut && !loaded)

    return (
      <div className="relative h-full w-full overflow-hidden bg-[#111114]">
        {/* Background thumbnail preview (fast visual anchor before iframe paints) */}
        <img
          src={thumbUrl}
          alt={title}
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ${
            mirrored ? '-scale-x-100' : ''
          } ${loaded && !hasProblem ? 'opacity-20' : 'opacity-65'}`}
        />

        {/* Skeleton shimmer while video frame initializes */}
        {shouldMount && !loaded && !hasProblem && (
          <div className="skeleton-shimmer absolute inset-0 z-10 opacity-45" aria-hidden="true" />
        )}

        {/* Active YouTube iframe */}
        {shouldMount && errorCode === null && (
          <iframe
            key={playerKey}
            ref={localRef}
            src={embedUrl}
            title={`${title} — ${label}`}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onLoad={() => {
              setLoaded(true)
              setTimedOut(false)
              sendYouTubeListening(localRef.current, playerKey)
              onReady?.()
              window.setTimeout(() => {
                sendYouTubeListening(localRef.current, playerKey)
                onReady?.()
              }, 600)
            }}
            className={`absolute inset-0 z-20 h-full w-full border-0 bg-[#0B0B0E] transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            } ${mirrored ? '-scale-x-100' : ''} ${
              isDragging ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          />
        )}

        {/* Crisp fallback card when YouTube reports an embed error or stalls.
            Kept at z-25 and shifted clear of the right-edge action rail so metadata, buttons, and swipe stay usable! */}
        {shouldMount && hasProblem && (
          <div
            className={`pointer-events-none absolute inset-0 z-25 flex flex-col items-center justify-center pb-36 text-center ${
              hasActionRail ? 'pl-4 pr-16' : 'px-6'
            }`}
            style={{
              background:
                'radial-gradient(circle at 46% 40%, rgba(9,9,11,0.55) 0%, rgba(9,9,11,0.84) 70%)',
            }}
          >
            <div className="liquid-glass-strong pointer-events-auto flex w-full max-w-[264px] flex-col items-center rounded-2xl px-5 py-5">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-zinc-200">
                <VideoCameraSlash size={22} weight="regular" />
              </div>
              <h3 className="font-display text-[17px] font-semibold tracking-tight text-zinc-100">
                {errorCode !== null ? 'Clip unavailable in-app' : 'Video took too long'}
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-zinc-400">
                {errorCode !== null
                  ? describeYouTubeError(errorCode)
                  : 'Network stalled loading this video. You can still swipe left for the tutorial.'}
              </p>
              <div className="mt-4 flex w-full flex-col gap-2">
                {onSkipNext && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (onHideBroken) {
                        onHideBroken()
                      } else {
                        onSkipNext()
                      }
                    }}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-transform active:scale-[0.96]"
                  >
                    <FastForward size={13} weight="fill" />
                    <span>Skip &amp; hide</span>
                  </button>
                )}
                <div className="grid w-full grid-cols-2 gap-2">
                  <a
                    href={getYouTubeWatchUrl(videoId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="liquid-glass inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-zinc-100 active:scale-[0.96]"
                  >
                    <ArrowSquareOut size={13} weight="bold" />
                    <span>YouTube</span>
                  </a>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setRetryKey((k) => k + 1)
                    }}
                    className="liquid-glass inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-zinc-300 active:scale-[0.96]"
                  >
                    <ArrowClockwise size={13} weight="regular" />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }
)
