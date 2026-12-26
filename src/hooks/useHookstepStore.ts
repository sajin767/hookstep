import { useCallback, useEffect, useState } from 'react'
import type { HookStepItem, HookstepState } from '../types'

const STORAGE_KEY = 'hookstep_state_v2'

const DEFAULT_STATE: HookstepState = {
  likedIds: [],
  savedIds: [],
  learnedIds: [],
  watchedIds: [],
  brokenIds: [],
  customSteps: [],
  remoteCatalog: [],
  remoteUpdatedAt: null,
  isMuted: true,
  seenPeek: false,
  mirrorTutorial: false,
  autoSkipBroken: true,
}

function readStorage(): HookstepState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem('hookstep_state_v1')
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<HookstepState>
    return {
      likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : [],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      learnedIds: Array.isArray(parsed.learnedIds) ? parsed.learnedIds : [],
      watchedIds: Array.isArray(parsed.watchedIds) ? parsed.watchedIds : [],
      brokenIds: Array.isArray(parsed.brokenIds) ? parsed.brokenIds : [],
      customSteps: Array.isArray(parsed.customSteps) ? parsed.customSteps : [],
      remoteCatalog: Array.isArray(parsed.remoteCatalog) ? parsed.remoteCatalog : [],
      remoteUpdatedAt: typeof parsed.remoteUpdatedAt === 'string' ? parsed.remoteUpdatedAt : null,
      isMuted: typeof parsed.isMuted === 'boolean' ? parsed.isMuted : true,
      seenPeek: typeof parsed.seenPeek === 'boolean' ? parsed.seenPeek : false,
      mirrorTutorial: typeof parsed.mirrorTutorial === 'boolean' ? parsed.mirrorTutorial : false,
      autoSkipBroken: typeof parsed.autoSkipBroken === 'boolean' ? parsed.autoSkipBroken : true,
    }
  } catch {
    return DEFAULT_STATE
  }
}

export function useHookstepStore() {
  const [state, setState] = useState<HookstepState>(() => readStorage())

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage quota or privacy mode fallback
    }
  }, [state])

  const toggleLike = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      likedIds: prev.likedIds.includes(id)
        ? prev.likedIds.filter((x) => x !== id)
        : [...prev.likedIds, id],
    }))
  }, [])

  const setLiked = useCallback((id: string, liked: boolean) => {
    setState((prev) => {
      const has = prev.likedIds.includes(id)
      if (liked && !has) return { ...prev, likedIds: [...prev.likedIds, id] }
      if (!liked && has) return { ...prev, likedIds: prev.likedIds.filter((x) => x !== id) }
      return prev
    })
  }, [])

  const toggleSave = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedIds: prev.savedIds.includes(id)
        ? prev.savedIds.filter((x) => x !== id)
        : [...prev.savedIds, id],
    }))
  }, [])

  const toggleLearned = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      learnedIds: prev.learnedIds.includes(id)
        ? prev.learnedIds.filter((x) => x !== id)
        : [...prev.learnedIds, id],
    }))
  }, [])

  const markWatched = useCallback((id: string) => {
    setState((prev) => {
      if (prev.watchedIds.includes(id)) return prev
      // Keep last 400 watched IDs so storage stays tiny
      const next = [...prev.watchedIds, id].slice(-400)
      return { ...prev, watchedIds: next }
    })
  }, [])

  const markBroken = useCallback((id: string) => {
    setState((prev) =>
      prev.brokenIds.includes(id) ? prev : { ...prev, brokenIds: [...prev.brokenIds, id] }
    )
  }, [])

  const clearBroken = useCallback(() => {
    setState((prev) => ({ ...prev, brokenIds: [] }))
  }, [])

  const clearWatched = useCallback(() => {
    setState((prev) => ({ ...prev, watchedIds: [] }))
  }, [])

  const setRemoteCatalog = useCallback((items: HookStepItem[], updatedAt: string) => {
    setState((prev) => ({
      ...prev,
      remoteCatalog: items,
      remoteUpdatedAt: updatedAt,
    }))
  }, [])

  const toggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, isMuted: !prev.isMuted }))
  }, [])

  const setMuted = useCallback((muted: boolean) => {
    setState((prev) => (prev.isMuted === muted ? prev : { ...prev, isMuted: muted }))
  }, [])

  const markPeekSeen = useCallback(() => {
    setState((prev) => (prev.seenPeek ? prev : { ...prev, seenPeek: true }))
  }, [])

  const toggleMirrorTutorial = useCallback(() => {
    setState((prev) => ({ ...prev, mirrorTutorial: !prev.mirrorTutorial }))
  }, [])

  const toggleAutoSkipBroken = useCallback(() => {
    setState((prev) => ({ ...prev, autoSkipBroken: !prev.autoSkipBroken }))
  }, [])

  const addCustomStep = useCallback((item: HookStepItem) => {
    setState((prev) => ({
      ...prev,
      customSteps: [item, ...prev.customSteps],
    }))
  }, [])

  const removeCustomStep = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customSteps: prev.customSteps.filter((x) => x.id !== id),
      likedIds: prev.likedIds.filter((x) => x !== id),
      savedIds: prev.savedIds.filter((x) => x !== id),
      learnedIds: prev.learnedIds.filter((x) => x !== id),
    }))
  }, [])

  return {
    state,
    toggleLike,
    setLiked,
    toggleSave,
    toggleLearned,
    markWatched,
    markBroken,
    clearBroken,
    clearWatched,
    setRemoteCatalog,
    toggleMute,
    setMuted,
    markPeekSeen,
    toggleMirrorTutorial,
    toggleAutoSkipBroken,
    addCustomStep,
    removeCustomStep,
  }
}
