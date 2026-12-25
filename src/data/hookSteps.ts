import catalogData from './catalog.json'
import type { HookStepItem } from '../types'

export const BUNDLED_HOOK_STEPS: HookStepItem[] = catalogData.items as HookStepItem[]
export const BUNDLED_UPDATED_AT: string = catalogData.updatedAt

export const ALL_STYLES = [
  'All',
  'Bollywood',
  'South Indian',
  'Punjabi',
  'K-Pop',
  'Hip-Hop',
  'Pop',
  'Afrobeats',
] as const

export const ALL_DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Sharp'] as const
