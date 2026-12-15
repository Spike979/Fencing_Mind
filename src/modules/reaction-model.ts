export type Difficulty = 'easy' | 'medium' | 'hard'
export type StopMode = 'stop-screen' | 'stop-movement'
export type ReactionMode = 'go-no-go' | StopMode
export type TrialKind = 'go' | 'red-no-go' | 'yellow-no-go' | 'stop'
export type TrialSignal = 'green' | 'red' | 'yellow'

export interface ReactionSound {
  sound: boolean
  volume: number
}

export interface GoNoGoConfig extends ReactionSound {
  trials: number
  difficulty: Difficulty
  yellow: boolean
}

export interface StopSignalConfig extends ReactionSound {
  mode: StopMode
  trials: number
  stopShare: number
  stopDelay: number
  delayMode: 'fixed' | 'adaptive'
}

export type ReactionOptions =
  | ({ mode: 'go-no-go' } & Pick<GoNoGoConfig, 'trials' | 'difficulty' | 'yellow'>)
  | Omit<StopSignalConfig, keyof ReactionSound>

export interface TrialRecord {
  kind: TrialKind
  shownAtMs: number
  stopAtMs?: number
  responseAtMs?: number
  stopDelayMs?: number
  interrupted?: true
}

export interface ReactionDetails {
  mode: ReactionMode
  trials: TrialRecord[]
}

export const trialRange = [10, 100] as const
export const stopShareRange = [10, 50] as const
export const stopShareStep = 5
export const defaultStopShare = 25
export const stopDelayRange = [100, 600] as const
export const stopDelayStep = 25
export const defaultStopDelay = 250

function normalizeStep(value: unknown, [min, max]: readonly [number, number], step: number, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value / step) * step))
}

export function normalizeStopDelay(value: unknown) {
  return normalizeStep(value, stopDelayRange, stopDelayStep, defaultStopDelay)
}

export function normalizeStopShare(value: unknown) {
  return normalizeStep(value, stopShareRange, stopShareStep, defaultStopShare)
}

export const difficultyTiming = {
  easy: { responseMs: 1100, waitMs: [1000, 1800] },
  medium: { responseMs: 900, waitMs: [650, 1550] },
  hard: { responseMs: 650, waitMs: [450, 1800] },
} as const

export function randomInteger(min: number, max: number, random: () => number) {
  return min + Math.floor(random() * (max - min + 1))
}

function balancedChoices(total: number, special: number, maxGo: number, random: () => number, last = -1, run = 0) {
  const left = [total - special, special]
  const limits = [maxGo, 3]
  const sequence: number[] = []

  while (sequence.length < total) {
    const candidates = [0, 1].filter((kind) => {
      if (!left[kind]) return false
      const other = 1 - kind
      const nextRun = kind === last ? run + 1 : 1
      const remaining = left[kind] - 1
      return nextRun <= limits[kind]
        && remaining <= limits[kind] * (left[other] + 1) - nextRun
        && left[other] <= limits[other] * (remaining + 1)
    })
    const weight = candidates.reduce((sum, kind) => sum + left[kind], 0)
    if (!weight) throw new RangeError('Nie można ułożyć prób w tych proporcjach.')
    const index = candidates.length === 2 && random() * weight >= left[candidates[0]] ? 1 : 0
    const kind = candidates[index]
    sequence.push(kind)
    left[kind] -= 1
    run = kind === last ? run + 1 : 1
    last = kind
  }
  return sequence
}

function stopMaxGo(total: number, stops: number) {
  // The chosen quota can require longer GO streaks at low STOP percentages.
  return Math.max(6, Math.ceil((total - stops) / (stops + 1)))
}

export function redrawStopTrials(plan: TrialKind[], start: number, random: () => number) {
  const lastKind = plan[start - 1]
  let run = 0
  for (let index = start - 1; index >= 0 && plan[index] === lastKind; index -= 1) run += 1
  const stopsLeft = plan.slice(start).filter((kind) => kind === 'stop').length
  const last = lastKind === undefined ? -1 : lastKind === 'stop' ? 1 : 0
  const maxGo = stopMaxGo(plan.length, plan.filter((kind) => kind === 'stop').length)
  const suffix = balancedChoices(plan.length - start, stopsLeft, maxGo, random, last, run)
  plan.splice(start, suffix.length, ...suffix.map((kind) => kind ? 'stop' as const : 'go' as const))
}

export function createTrialPlan(options: ReactionOptions, random = Math.random): TrialKind[] {
  const goNoGo = options.mode === 'go-no-go'
  const specialShare = goNoGo ? 30 : options.stopShare
  const special = Math.round(options.trials * specialShare / 100)
  const choices = balancedChoices(options.trials, special, goNoGo ? 4 : stopMaxGo(options.trials, special), random)
  let yellowLeft = goNoGo && options.yellow
    ? Math.floor(special / 2) + (special % 2 && random() < 0.5 ? 1 : 0)
    : 0
  let specialLeft = special
  return choices.map((kind) => {
    if (kind === 0) return 'go'
    if (!goNoGo) return 'stop'
    const yellow = yellowLeft > 0 && random() * specialLeft < yellowLeft
    specialLeft -= 1
    if (!yellow) return 'red-no-go'
    yellowLeft -= 1
    return 'yellow-no-go'
  })
}

export function scoreReactions(details: ReactionDetails) {
  const counted = details.trials.filter((trial) => !trial.interrupted)
  const times: number[] = []
  const counts = { go: 0, missed: 0, withheld: 0, falseAlarm: 0, beforeStop: 0, afterStop: 0 }

  if (details.mode === 'stop-movement') {
    return {
      mode: 'movement' as const,
      completed: counted.length,
      go: counted.filter((trial) => trial.kind === 'go').length,
      stop: counted.filter((trial) => trial.kind === 'stop').length,
    }
  }

  for (const trial of counted) {
    if (trial.kind === 'go') {
      if (trial.responseAtMs === undefined) counts.missed += 1
      else {
        counts.go += 1
        times.push(trial.responseAtMs - trial.shownAtMs)
      }
    } else if (trial.responseAtMs === undefined) counts.withheld += 1
    else {
      counts.falseAlarm += 1
      if (trial.kind === 'stop' && trial.stopAtMs !== undefined) {
        if (trial.responseAtMs < trial.stopAtMs) counts.beforeStop += 1
        else counts.afterStop += 1
      }
    }
  }

  times.sort((a, b) => a - b)
  const midpoint = Math.floor(times.length / 2)
  return {
    mode: 'screen' as const,
    ...counts,
    completed: counted.length,
    accuracy: counted.length ? (counts.go + counts.withheld) / counted.length : undefined,
    fastestMs: times[0],
    medianMs: times.length ? (times[midpoint] + times[Math.floor((times.length - 1) / 2)]) / 2 : undefined,
    averageMs: times.length ? times.reduce((sum, time) => sum + time, 0) / times.length : undefined,
  }
}
