export type DanceStyle = 'Bollywood' | 'K-Pop' | 'Hip-Hop' | 'Pop' | 'Afrobeats'
export type Difficulty = 'Beginner' | 'Intermediate' | 'Sharp'
export type FeedTab = 'for-you' | 'saved'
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
  isCustom?: boolean
}

export interface HookstepState {
  likedIds: string[]
  savedIds: string[]
  learnedIds: string[]
  customSteps: HookStepItem[]
  isMuted: boolean
  seenPeek: boolean
}
