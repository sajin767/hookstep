import { useCallback, useEffect, useState } from 'react'
import type { HookStepItem, HookstepState } from '../types'

const STORAGE_KEY = 'hookstep_state_v1'

const DEFAULT_STATE: HookstepState = {
  likedIds: [],
  savedIds: [],
  learnedIds: [],
  customSteps: [],
  isMuted: true,
  seenPeek: false,
}

function readStorage(): HookstepState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STATE
    const parsed = JSON.parse(raw) as Partial<HookstepState>
    return {
      likedIds: Array.isArray(parsed.likedIds) ? parsed.likedIds : [],
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
      learnedIds: Array.isArray(parsed.learnedIds) ? parsed.learnedIds : [],
      customSteps: Array.isArray(parsed.customSteps) ? parsed.customSteps : [],
      isMuted: typeof parsed.isMuted === 'boolean' ? parsed.isMuted : true,
      seenPeek: typeof parsed.seenPeek === 'boolean' ? parsed.seenPeek : false,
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

  const toggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, isMuted: !prev.isMuted }))
  }, [])

  const markPeekSeen = useCallback(() => {
    setState((prev) => (prev.seenPeek ? prev : { ...prev, seenPeek: true }))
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
    toggleMute,
    markPeekSeen,
    addCustomStep,
    removeCustomStep,
  }
}
