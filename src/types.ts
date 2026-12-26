export type DanceStyle =
  | 'Bollywood'
  | 'South Indian'
  | 'Punjabi'
  | 'K-Pop'
  | 'Hip-Hop'
  | 'Pop'
  | 'Afrobeats'

export type Difficulty = 'Beginner' | 'Intermediate' | 'Sharp'
export type FeedTab = 'fresh' | 'gems' | 'saved'
export type SlidePanel = 'clip' | 'tutorial'

export interface CountStep {
  count: string
  cue: string
}

export interface HookStepItem {
  id: string
  title: string
  song: string
  artist: string
  creatorHandle: string
  tutorialCreator: string
  style: DanceStyle
  difficulty: Difficulty
  bpm: number
  durationLabel: string
  likesBase: number
  clipVideoId: string
  tutorialVideoId: string
  clipNote: string
  counts: CountStep[]
  isGem?: boolean
  isCustom?: boolean
}

export interface CatalogPayload {
  version: number
  updatedAt: string
  count: number
  items: HookStepItem[]
}

export interface HookstepState {
  likedIds: string[]
  savedIds: string[]
  learnedIds: string[]
  watchedIds: string[]
  brokenIds: string[]
  customSteps: HookStepItem[]
  remoteCatalog: HookStepItem[]
  remoteUpdatedAt: string | null
  isMuted: boolean
  seenPeek: boolean
  mirrorTutorial: boolean
  autoSkipBroken: boolean
}
