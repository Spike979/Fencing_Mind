export const signalColors = {
  green: { label: 'Zielony', hex: '#41d99e' },
  red: { label: 'Czerwony', hex: '#E85B65' },
  blue: { label: 'Niebieski', hex: '#66adff' },
  yellow: { label: 'Żółty', hex: '#f5cb5c' },
  orange: { label: 'Pomarańczowy', hex: '#ff9d59' },
  purple: { label: 'Fioletowy', hex: '#ba9bff' },
  pink: { label: 'Różowy', hex: '#ff92c4' },
  white: { label: 'Biały', hex: '#f0f3ff' },
} as const

export type SignalColor = keyof typeof signalColors
export const colorIds = Object.keys(signalColors) as SignalColor[]

export const exercises = [
  'Dwa kroki w przód',
  'Dwa kroki w tył',
  'Wypad',
  'Rzut',
  'STOP — bez ruchu',
] as const

export type ExerciseAssignment =
  | { kind: 'suggested'; name: (typeof exercises)[number] }
  | { kind: 'custom'; name: string }

export interface SignalAssignment {
  active: boolean
  exercise: ExerciseAssignment
}

export interface IntervalRange {
  minMs: number
  maxMs: number
}

export interface MovementConfig {
  colors: Record<SignalColor, SignalAssignment>
  order: 'random' | 'sequence'
  sequence: SignalColor[]
  interval: IntervalRange
  allowRepeat: boolean
  roundSeconds: number
  roundCount: number
  restSeconds: number
  showExercise: boolean
  sound: boolean
  volume: number
}

export interface MovementPreset {
  id: string
  name: string
  config: MovementConfig
}

const sessionDefaults = {
  allowRepeat: true,
  roundSeconds: 180,
  roundCount: 3,
  restSeconds: 60,
  showExercise: true,
  sound: true,
  volume: 70,
} satisfies Partial<MovementConfig>

export const defaultMovementConfig: MovementConfig = {
  colors: {
    green: { active: true, exercise: { kind: 'suggested', name: 'Dwa kroki w przód' } },
    red: { active: true, exercise: { kind: 'suggested', name: 'STOP — bez ruchu' } },
    blue: { active: true, exercise: { kind: 'suggested', name: 'Wypad' } },
    yellow: { active: false, exercise: { kind: 'suggested', name: 'Dwa kroki w tył' } },
    orange: { active: false, exercise: { kind: 'suggested', name: 'Rzut' } },
    purple: { active: false, exercise: { kind: 'custom', name: '' } },
    pink: { active: false, exercise: { kind: 'custom', name: '' } },
    white: { active: false, exercise: { kind: 'custom', name: '' } },
  },
  order: 'random',
  sequence: [],
  interval: { minMs: 2000, maxMs: 5000 },
  ...sessionDefaults,
}

export const intervalLimits = { minMs: 15000, maxMs: 30000 } as const
export const intervalStepMs = 500
const randomStepMs = 100

export const roundLimits = { roundSeconds: [30, 300], roundCount: [1, 10], restSeconds: [0, 180] } as const

type SessionOptions = keyof typeof sessionDefaults
export type StoredMovementConfig = Omit<MovementConfig, SessionOptions> & Partial<Pick<MovementConfig, SessionOptions>>

export function withMovementDefaults(config: StoredMovementConfig): MovementConfig {
  return { ...sessionDefaults, ...config }
}

export function activeColors(config: MovementConfig) {
  return colorIds.filter((color) => config.colors[color].active)
}

export function setColorActive(config: MovementConfig, color: SignalColor, active: boolean): MovementConfig {
  return {
    ...config,
    colors: { ...config.colors, [color]: { ...config.colors[color], active } },
    sequence: active ? config.sequence : config.sequence.filter((item) => item !== color),
  }
}

export function validateMovement(config: MovementConfig): string | undefined {
  const active = activeColors(config)
  if (!active.length) return 'Włącz co najmniej jeden kolor.'
  const unassigned = active.find((color) => !config.colors[color].exercise.name.trim())
  if (unassigned) return `Uzupełnij ćwiczenie dla koloru „${signalColors[unassigned].label.toLowerCase()}”.`
  if (config.order === 'sequence' && !config.sequence.length) return 'Dodaj co najmniej jeden kolor do sekwencji.'
  if (config.order === 'sequence' && config.sequence.some((color) => !active.includes(color))) {
    return 'Własna sekwencja może zawierać tylko aktywne kolory.'
  }
  const { minMs, maxMs } = config.interval
  if (minMs > maxMs) return 'Odstęp maksymalny musi być co najmniej tak długi jak minimalny.'
  if (!validInteger(minMs, intervalStepMs, intervalLimits.minMs) || minMs % intervalStepMs ||
      !validInteger(maxMs, intervalStepMs, intervalLimits.maxMs) || maxMs % intervalStepMs) {
    return 'Ustaw odstępy w dostępnych zakresach, co 0,5 s.'
  }
  if (!validInteger(config.roundSeconds, ...roundLimits.roundSeconds)) return 'Ustaw czas rundy od 30 do 300 sekund.'
  if (!validInteger(config.roundCount, ...roundLimits.roundCount)) return 'Ustaw liczbę rund od 1 do 10.'
  if (!validInteger(config.restSeconds, ...roundLimits.restSeconds)) return 'Ustaw przerwę od 0 do 180 sekund.'
  if (!validInteger(config.volume, 0, 100)) return 'Ustaw głośność od 0 do 100 procent.'
}

function validInteger(value: number, min: number, max: number) {
  return Number.isInteger(value) && value >= min && value <= max
}

export function formatSeconds(milliseconds: number) {
  return `${(milliseconds / 1000).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} s`
}

/** Zwraca odstęp z domkniętego zakresu w krokach po 100 ms. */
export function randomIntervalMs({ minMs, maxMs }: IntervalRange, random = Math.random) {
  const first = Math.ceil(minMs / randomStepMs)
  const last = Math.floor(maxMs / randomStepMs)
  if (first > last) throw new RangeError('Nieprawidłowy zakres odstępów.')
  return (first + Math.floor(random() * (last - first + 1))) * randomStepMs
}
