import type { Shortcut } from '../navigation-layout.ts'
import type { LanguageForm } from '../language.ts'
import type { ModuleId } from '../modules/catalog'
import { defaultMovementConfig } from '../modules/movement-model.ts'
import type { MovementConfig } from '../modules/movement-model'
import { defaultStopDelay, defaultStopShare, type GoNoGoConfig, type ReactionDetails, type StopSignalConfig } from '../modules/reaction-model.ts'
import type { GoRankingConfig } from '../modules/ranking-model.ts'
import type { SchulteConfig, SchulteSize } from '../modules/schulte-engine.ts'

export interface Settings {
  'go-no-go': GoNoGoConfig
  'reakcje-ruchowe': MovementConfig
  'tablice-schultego': SchulteConfig
  'stop-signal': StopSignalConfig
  language: { form?: LanguageForm }
  preferences: { reducedMotion: boolean; rewardSounds: boolean; shortcuts?: Shortcut[] }
}

export const defaults: Settings = {
  'go-no-go': { trials: 30, difficulty: 'medium', yellow: false, sound: true, volume: 70 },
  'reakcje-ruchowe': defaultMovementConfig,
  'tablice-schultego': { boardSize: 5, boardCount: 1, showTimer: true },
  'stop-signal': { mode: 'stop-screen', trials: 30, stopShare: defaultStopShare, stopDelay: defaultStopDelay, delayMode: 'fixed', sound: true, volume: 70 },
  language: {},
  preferences: { reducedMotion: false, rewardSounds: true },
}

export interface TrainingSession {
  id: string
  module: ModuleId
  completedAt: number
  elapsedMs: number
  metrics: {
    accuracy?: number
    reactionTimeMs?: number
  }
  movement?: MovementSessionDetails
  reaction?: ReactionDetails
  schulte?: { size: SchulteSize; errors: number }
  goRanking?: GoRankingConfig
}

export interface MovementSessionDetails {
  presetName?: string
  roundSeconds: number
  completedRounds: number
  restSeconds: number
  signalCount: number
  colorCount: number
  order: MovementConfig['order']
}
