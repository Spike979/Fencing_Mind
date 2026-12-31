import { isNavigationLayout } from '../navigation-layout.ts'
import { isLanguageForm } from '../language.ts'
import { colorIds, exercises, intervalLimits, intervalStepMs, roundLimits, type MovementPreset, type StoredMovementConfig } from '../modules/movement-model.ts'
import { stopDelayRange, stopDelayStep, stopShareRange, stopShareStep, trialRange } from '../modules/reaction-model.ts'
import { compareRankingEntries, rankingKey, type RankingBucket } from '../modules/ranking-model.ts'
import { hasSessionHistory, isExpiredSession } from './history.ts'
import type { Settings, TrainingSession } from './model.ts'
import { validateWarmup, type WarmupCopy } from '../modules/warmup-plan.ts'

export const backupFormat = 'fencing-mind-backup'
export const backupVersion = 1

type StoredSettings = Omit<Settings, 'reakcje-ruchowe'> & { 'reakcje-ruchowe': StoredMovementConfig }

export interface BackupV1 {
  format: typeof backupFormat
  version: typeof backupVersion
  exportedAt: string
  data: {
    settings: Partial<StoredSettings>
    presets: Array<Omit<MovementPreset, 'config'> & { config: StoredMovementConfig }>
    sessions: TrainingSession[]
    archivedSessions: TrainingSession[]
    rankings: RankingBucket[]
    warmup?: WarmupCopy
  }
}

type Check = (value: unknown) => boolean
type Fields = Record<string, Check>

function isObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function fields(value: unknown, required: Fields, optional: Fields = {}): value is Record<string, unknown> {
  return isObject(value) &&
    Object.entries(required).every(([key, check]) => Object.hasOwn(value, key) && check(value[key])) &&
    Object.keys(value).every((key) => Object.hasOwn(required, key) ||
      (Object.hasOwn(optional, key) && (value[key] === undefined || optional[key](value[key]))))
}

const oneOf = (...values: unknown[]): Check => (value) => values.includes(value)
const boolean: Check = (value) => typeof value === 'boolean'
const text = (max: number, min = 0): Check => (value) =>
  typeof value === 'string' && value.length <= max && value.trim().length >= min
const inRange = (min: number, max: number) => (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
const integer = (min: number, max: number, step = 1): Check => (value) =>
  inRange(min, max)(value) && Number.isInteger(value) && (value - min) % step === 0
const nonnegative = inRange(0, Number.MAX_SAFE_INTEGER)
const count = integer(0, Number.MAX_SAFE_INTEGER)
const timestamp = integer(0, 8.64e15)
const id = text(128, 1)
const volume = integer(0, 100)
const accuracy = inRange(0, 1)
const size = oneOf(4, 5, 6)
const order = oneOf('random', 'sequence')
const reactionCount = integer(...trialRange)
const difficulty = oneOf('easy', 'medium', 'hard')
const goConfig = { difficulty, trials: reactionCount, yellow: boolean }
const audio = { sound: boolean, volume }
const arrayOf = (item: Check): Check => (value) => {
  if (!Array.isArray(value)) return false
  const keys = Object.keys(value)
  return keys.length === value.length && keys.every((key, index) => key === String(index) && item(value[index]))
}

const assignment: Check = (value) => fields(value, {
  active: boolean,
  exercise: (exercise) => fields(exercise, { kind: oneOf('suggested'), name: oneOf(...exercises) }) ||
    fields(exercise, { kind: oneOf('custom'), name: text(80) }),
})
const colors = Object.fromEntries(colorIds.map((color) => [color, assignment]))
const movementOptions = {
  ...audio,
  allowRepeat: boolean,
  roundSeconds: integer(...roundLimits.roundSeconds),
  roundCount: integer(...roundLimits.roundCount),
  restSeconds: integer(...roundLimits.restSeconds),
  showExercise: boolean,
}
const movementConfig: Check = (value) => fields(value, {
  colors: (value) => fields(value, colors),
  order,
  sequence: arrayOf(oneOf(...colorIds)),
  interval: (value) => fields(value, {
    minMs: integer(intervalStepMs, intervalLimits.minMs, intervalStepMs),
    maxMs: integer(intervalStepMs, intervalLimits.maxMs, intervalStepMs),
  }),
}, movementOptions)

const settingChecks: Fields = {
  'go-no-go': (value) => fields(value, { ...goConfig, ...audio }),
  'stop-signal': (value) => fields(value, {
    ...audio, mode: oneOf('stop-screen', 'stop-movement'), delayMode: oneOf('fixed', 'adaptive'),
    trials: reactionCount, stopShare: integer(...stopShareRange, stopShareStep),
    stopDelay: integer(...stopDelayRange, stopDelayStep),
  }),
  'reakcje-ruchowe': movementConfig,
  'tablice-schultego': (value) => fields(value, { boardSize: size, boardCount: oneOf(1, 3), showTimer: boolean },
    { direction: oneOf('ascending', 'descending') }),
  language: (value) => fields(value, { form: isLanguageForm }),
  preferences: (value) => fields(value, { reducedMotion: boolean, rewardSounds: boolean }, { shortcuts: isNavigationLayout }),
}

const trial: Check = (value) => {
  if (!fields(value, { kind: oneOf('go', 'red-no-go', 'yellow-no-go', 'stop'), shownAtMs: nonnegative }, {
    stopAtMs: nonnegative, responseAtMs: nonnegative, stopDelayMs: integer(...stopDelayRange, stopDelayStep),
    interrupted: oneOf(true),
  })) return false
  const shown = Number(value.shownAtMs)
  return (value.responseAtMs === undefined || Number(value.responseAtMs) >= shown) &&
    (value.stopAtMs === undefined || (value.kind === 'stop' && Number(value.stopAtMs) >= shown)) &&
    (value.stopDelayMs === undefined || value.kind === 'stop')
}

const reaction: Check = (value) => {
  if (!fields(value, { mode: oneOf('go-no-go', 'stop-screen', 'stop-movement'), trials: arrayOf(trial) })) return false
  const { mode, trials } = value as unknown as NonNullable<TrainingSession['reaction']>
  return trials.filter((entry) => !entry.interrupted).length <= trialRange[1] && trials.every((entry, index) =>
    (index === 0 || entry.shownAtMs >= trials[index - 1].shownAtMs) &&
    (mode === 'go-no-go' ? entry.kind !== 'stop' : entry.kind === 'go' || entry.kind === 'stop') &&
    (mode !== 'stop-movement' || entry.responseAtMs === undefined))
}

const session: Check = (value) => {
  if (!fields(value, {
    id, completedAt: timestamp, elapsedMs: nonnegative,
    module: oneOf('go-no-go', 'stop-signal', 'reakcje-ruchowe', 'tablice-schultego'),
    metrics: (value) => fields(value, {}, { accuracy, reactionTimeMs: nonnegative }),
  }, {
    movement: (value) => fields(value, {
      roundSeconds: integer(...roundLimits.roundSeconds), completedRounds: integer(0, roundLimits.roundCount[1]),
      restSeconds: integer(...roundLimits.restSeconds), signalCount: count, colorCount: integer(0, colorIds.length), order,
    }, { presetName: text(60) }),
    reaction,
    schulte: (value) => fields(value, { size, errors: count }),
    goRanking: (value) => fields(value, goConfig),
  })) return false
  const record = value as unknown as TrainingSession
  return (!record.movement || record.module === 'reakcje-ruchowe') &&
    (!record.schulte || record.module === 'tablice-schultego') &&
    (!record.goRanking || record.module === 'go-no-go') &&
    (!record.reaction || record.module === (record.reaction.mode === 'go-no-go' ? 'go-no-go' : 'stop-signal'))
}

const ranking: Check = (value) => {
  const base = { id, completedAt: timestamp, timeMs: nonnegative }
  if (!fields(value, {
    key: text(128, 1),
    group: (value) => fields(value, { module: oneOf('tablice-schultego'), size }) ||
      fields(value, { module: oneOf('go-no-go'), ...goConfig }),
    entries: Array.isArray,
  })) return false
  const { key, group, entries } = value as unknown as RankingBucket
  const entryFields = group.module === 'tablice-schultego' ? { ...base, errors: count } : { ...base, accuracy: inRange(0.9, 1) }
  return key === rankingKey(group) && entries.length > 0 && entries.length <= 10 &&
    arrayOf((entry) => fields(entry, entryFields))(entries) &&
    entries.every((entry, index) => index === 0 || compareRankingEntries(entries[index - 1], entry) <= 0)
}

function unique(values: string[]) {
  return new Set(values).size === values.length
}

function validDate(value: unknown) {
  if (typeof value !== 'string') return false
  const time = Date.parse(value)
  return Number.isFinite(time) && new Date(time).toISOString() === value
}

function validateV1(value: unknown, reading=false): BackupV1 {
  if (!fields(value, {
    format: oneOf(backupFormat), version: oneOf(backupVersion), exportedAt: validDate, data: isObject,
  })) throw new Error('Nagłówek kopii zapasowej jest niepoprawny.')
  if (!fields(value.data, {
    settings: (value) => fields(value, {}, settingChecks) && Object.values(value).every((item) => item !== undefined),
    presets: arrayOf((value) => fields(value, { id, name: text(60, 1), config: movementConfig })),
    sessions: arrayOf(session),
    archivedSessions: arrayOf(session),
    rankings: arrayOf(ranking),
  }, { warmup: (value) => { validateWarmup(value,reading?'read':undefined); return true } })) throw new Error('Kopia zawiera niepoprawne ustawienia, zestawy, sesje lub rankingi.')
  const backup = value as unknown as BackupV1
  const { presets, sessions, archivedSessions, rankings } = backup.data
  if (!unique(presets.map(({ id }) => id)) || !unique(rankings.map(({ key }) => key)) ||
    !unique(rankings.flatMap(({ entries }) => entries.map(({ id }) => id))) ||
    !unique([...sessions, ...archivedSessions].map(({ id }) => id)) ||
    !sessions.every(hasSessionHistory) || archivedSessions.some(hasSessionHistory)) {
    throw new Error('Kopia zawiera powtórzone identyfikatory lub niepoprawny podział sesji.')
  }
  return backup
}

export function validateBackup(value: unknown, reading=false): BackupV1 {
  if (!isObject(value) || value.format !== backupFormat) throw new Error('To nie jest kopia zapasowa Fencing Mind.')
  switch (value.version) {
    case 1: return validateV1(value,reading)
    default: throw new Error('Ta wersja kopii zapasowej nie jest obsługiwana.')
  }
}

export function parseBackup(text: string) {
  let value: unknown
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('Plik nie zawiera poprawnego JSON.')
  }
  return validateBackup(value)
}

export function summarizeBackup({ data }: BackupV1, now = Date.now()) {
  const sessions = data.sessions.filter((session) => !isExpiredSession(session, now)).length
  return {
    settings: Object.keys(data.settings).length,
    presets: data.presets.length,
    rankingEntries: data.rankings.reduce((count, group) => count + group.entries.length, 0),
    sessions,
    expiredSessions: data.sessions.length - sessions,
    archivedSessions: data.archivedSessions.length,
    ...(data.warmup ? { warmupPlans: data.warmup.plany.length } : {}),
  }
}
