import type { CatalogPayload, HookStepItem } from '../types'

// Auto-refresh directly from GitHub raw JSON (zero backend server required!)
export const REMOTE_CATALOG_URL =
  'https://raw.githubusercontent.com/sajin767/hookstep/main/public/catalog.json'

function isValidItem(x: unknown): x is HookStepItem {
  if (!x || typeof x !== 'object') return false
  const o = x as Record<string, unknown>
  return (
    typeof o.id === 'string' &&
    typeof o.title === 'string' &&
    typeof o.song === 'string' &&
    typeof o.clipVideoId === 'string' &&
    o.clipVideoId.length === 11 &&
    typeof o.tutorialVideoId === 'string' &&
    o.tutorialVideoId.length === 11 &&
    Array.isArray(o.counts)
  )
}

export async function fetchRemoteCatalog(): Promise<CatalogPayload | null> {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), 7000)
  try {
    const res = await fetch(`${REMOTE_CATALOG_URL}?t=${Date.now()}`, {
      signal: ctrl.signal,
      cache: 'no-store',
    })
    if (!res.ok) return null
    const data = (await res.json()) as Partial<CatalogPayload>
    if (!Array.isArray(data.items)) return null
    const valid = data.items.filter(isValidItem)
    if (valid.length === 0) return null
    return {
      version: typeof data.version === 'number' ? data.version : 2,
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      count: valid.length,
      items: valid,
    }
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}

export function mergeCatalogs(
  customSteps: HookStepItem[],
  remoteItems: HookStepItem[],
  bundledItems: HookStepItem[]
): HookStepItem[] {
  const seen = new Set<string>()
  const merged: HookStepItem[] = []
  for (const list of [customSteps, remoteItems, bundledItems]) {
    for (const item of list) {
      if (!seen.has(item.id)) {
        seen.add(item.id)
        merged.push(item)
      }
    }
  }
  return merged
}

// Seeded deterministic PRNG (Mulberry32) so reshuffles stay stable during a session
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffleWithSeed<T>(arr: T[], seed: number): T[] {
  const out = [...arr]
  const rand = mulberry32(seed)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/**
 * HackerTube-style smart feed order:
 * 1) Custom user-added steps stay pinned at top when freshly added (or mixed naturally).
 * 2) Unseen steps shuffled cleanly across styles (avoids 3 of same style back-to-back).
 * 3) Already-watched steps shuffled behind unseen ones.
 */
export function buildSmartFeedOrder(
  items: HookStepItem[],
  watchedIds: string[],
  seed: number
): HookStepItem[] {
  const watchedSet = new Set(watchedIds)
  const custom = items.filter((i) => i.isCustom)
  const unseen = shuffleWithSeed(
    items.filter((i) => !i.isCustom && !watchedSet.has(i.id)),
    seed
  )
  const seen = shuffleWithSeed(
    items.filter((i) => !i.isCustom && watchedSet.has(i.id)),
    seed + 97
  )

  // Light style diversity pass on unseen items
  const spread: HookStepItem[] = []
  const pool = [...unseen]
  while (pool.length > 0) {
    const lastStyle = spread[spread.length - 1]?.style
    const diffIdx = lastStyle ? pool.findIndex((x) => x.style !== lastStyle) : 0
    const pick = diffIdx >= 0 ? diffIdx : 0
    spread.push(pool.splice(pick, 1)[0])
  }

  return [...custom, ...spread, ...seen]
}
