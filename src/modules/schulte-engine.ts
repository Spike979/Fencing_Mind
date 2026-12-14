export type SchulteSize = 4 | 5 | 6
export type SchulteBoardCount = 1 | 3
export interface SchulteResult { elapsedMs: number; errors: number }
export interface SchulteConfig {
  boardSize: SchulteSize
  boardCount: SchulteBoardCount
  showTimer: boolean
}

export function shuffleSchulteBoard(size: SchulteSize, random = Math.random) {
  const cells = Array.from({ length: size * size }, (_, index) => index + 1)
  for (let index = cells.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    const value = cells[index]
    cells[index] = cells[swap]
    cells[swap] = value
  }
  return cells
}

const seconds = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function formatSchulteTime(elapsedMs: number) {
  return `${seconds.format(Math.round(elapsedMs / 10) / 100)} s`
}

export class SchulteSeries {
  readonly config: SchulteConfig
  private readonly random: () => number
  private cells: number[]
  private expected = 1
  private errors = 0
  private startAt?: number
  private pausedAt?: number
  private inputSince = 0
  private pausedMs = 0
  private phase: 'ready' | 'playing' | 'paused' | 'result' = 'ready'
  private readonly results: SchulteResult[] = []

  constructor(config: SchulteConfig, random = Math.random) {
    this.config = config
    this.random = random
    this.cells = shuffleSchulteBoard(config.boardSize, random)
  }

  frame() {
    return {
      phase: this.phase,
      cells: this.cells,
      expected: this.expected,
      errors: this.errors,
      boardNumber: this.phase === 'result' ? this.results.length : this.results.length + 1,
      results: this.results.slice(),
    }
  }

  start(now: number) {
    if (this.phase !== 'ready') return
    this.startAt = now
    this.inputSince = now
    this.phase = 'playing'
  }

  elapsed(now: number) {
    if (this.phase === 'result') return this.results.at(-1)?.elapsedMs ?? 0
    if (this.startAt === undefined) return 0
    return (this.pausedAt ?? Math.max(now, this.inputSince)) - this.startAt - this.pausedMs
  }

  timer(now: number) {
    return this.config.showTimer ? this.elapsed(now) : undefined
  }

  press(value: number, at: number): 'ignored' | 'error' | 'correct' | SchulteResult {
    if (this.phase !== 'playing' || !Number.isFinite(at) || at < this.inputSince) return 'ignored'
    if (value !== this.expected) {
      this.errors += 1
      return 'error'
    }
    this.expected += 1
    if (value < this.cells.length) return 'correct'

    const result = { elapsedMs: this.elapsed(at), errors: this.errors }
    this.results.push(result)
    this.phase = 'result'
    return result
  }

  pause(now: number) {
    if (this.phase !== 'playing') return
    this.pausedAt = now
    this.phase = 'paused'
  }

  resume(now: number) {
    if (this.pausedAt === undefined) return
    this.pausedMs += now - this.pausedAt
    this.pausedAt = undefined
    this.inputSince = now
    this.phase = 'playing'
  }

  next() {
    if (this.phase !== 'result' || this.results.length >= this.config.boardCount) return false
    this.cells = shuffleSchulteBoard(this.config.boardSize, this.random)
    this.expected = 1
    this.errors = 0
    this.startAt = undefined
    this.pausedMs = 0
    this.phase = 'ready'
    return true
  }
}
