export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim()
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`)
    if (url.hostname.includes('youtu.be')) {
      const seg = url.pathname.split('/').filter(Boolean)[0]
      return seg && seg.length === 11 ? seg : null
    }
    if (url.pathname.startsWith('/shorts/')) {
      const seg = url.pathname.split('/')[2]
      return seg && seg.length === 11 ? seg : null
    }
    if (url.pathname.startsWith('/embed/')) {
      const seg = url.pathname.split('/')[2]
      return seg && seg.length === 11 ? seg : null
    }
    const v = url.searchParams.get('v')
    if (v && v.length === 11) return v
  } catch {
    return null
  }
  return null
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  options: {
    autoplay?: boolean
    mute?: boolean
    loop?: boolean
    controls?: boolean
  } = {}
): string {
  const params = new URLSearchParams({
    enablejsapi: '1',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
    iv_load_policy: '3',
    autoplay: options.autoplay ? '1' : '0',
    mute: options.mute ? '1' : '0',
    controls: options.controls ? '1' : '0',
  })
  if (typeof window !== 'undefined' && window.location.origin.startsWith('http')) {
    params.set('origin', window.location.origin)
  }
  if (options.loop) {
    params.set('loop', '1')
    params.set('playlist', videoId)
  }
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`
}

export function getYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`
}

export function getYouTubeThumbUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
}

export function sendYouTubeCommand(
  iframe: HTMLIFrameElement | null,
  func:
    | 'playVideo'
    | 'pauseVideo'
    | 'mute'
    | 'unMute'
    | 'addEventListener'
    | 'setPlaybackRate'
    | 'seekTo',
  args: unknown[] = []
): void {
  if (!iframe?.contentWindow) return
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args }),
      '*'
    )
  } catch {
    // Ignore cross-origin command errors gracefully
  }
}

export function formatSeconds(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function sendYouTubeListening(iframe: HTMLIFrameElement | null, id: string): void {
  if (!iframe?.contentWindow) return
  try {
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'listening', id, channel: 'widget' }),
      '*'
    )
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onReady'], id }),
      '*'
    )
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onError'], id }),
      '*'
    )
    iframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id }),
      '*'
    )
  } catch {
    // Ignore cross-origin errors gracefully
  }
}

export function describeYouTubeError(code: number): string {
  switch (code) {
    case 2:
      return 'Invalid video link.'
    case 5:
      return 'WebView player error on this video.'
    case 100:
      return 'This video was removed or made private.'
    case 101:
    case 150:
    case 152:
    case 153:
      return 'Uploader blocked in-app playback for this song.'
    default:
      return 'This clip could not play inside the app.'
  }
}

export function formatCount(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`
  return String(num)
}
