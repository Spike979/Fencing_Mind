import { activeColors, randomIntervalMs, type MovementConfig, type SignalColor } from './movement-model.ts'

export type MovementCue = 'round-start' | 'round-end' | 'warning' | 'session-end'
type Phase = 'round' | 'rest' | 'complete'
const warningSeconds = 5
const warningGraceMs = 220

export interface MovementFrame {
  phase: Phase
  round: number
  color: SignalColor
  paused: boolean
  secondsLeft: number
  nextUpdateAt: number
}

export class MovementEngine {
  readonly config: MovementConfig
  private readonly startedAt: number
  private readonly random: () => number
  private readonly colors: SignalColor[]
  private readonly usedColors = new Set<SignalColor>()
  private phase: Phase = 'round'
  private round = 1
  private sequenceIndex = 0
  private signalCount = 0
  private roundCount = 0
  private color: SignalColor
  private phaseEndsAt: number
  private signalEndsAt: number
  private lastWarning?: number
  private pausedAt?: number
  private pausedMs = 0

  constructor(config: MovementConfig, startedAt: number, random = Math.random) {
    this.config = config
    this.startedAt = startedAt
    this.random = random
    this.colors = activeColors(config)
    this.phaseEndsAt = startedAt + config.roundSeconds * 1000
    this.color = this.chooseColor()
    this.signalEndsAt = this.recordSignal(startedAt)
  }

  private chooseColor(previous?: SignalColor): SignalColor {
    if (this.config.order === 'sequence') {
      const color = this.config.sequence[this.sequenceIndex]
      this.sequenceIndex = (this.sequenceIndex + 1) % this.config.sequence.length
      return color
    }
    const choices = !this.config.allowRepeat && this.colors.length > 1
      ? this.colors.filter((color) => color !== previous)
      : this.colors
    return choices[Math.floor(this.random() * choices.length)]
  }

  private recordSignal(now: number) {
    this.usedColors.add(this.color)
    this.signalCount += 1
    return now + randomIntervalMs(this.config.interval, this.random)
  }

  private startRound(now: number, cues: MovementCue[]) {
    this.phase = 'round'
    this.round += 1
    this.phaseEndsAt = now + this.config.roundSeconds * 1000
    this.color = this.chooseColor(this.color)
    this.signalEndsAt = this.recordSignal(now)
    cues.push('round-start')
  }

  frame(now: number): MovementFrame {
    const remaining = Math.max(0, this.phaseEndsAt - (this.pausedAt ?? now))
    const secondsLeft = Math.ceil(remaining / 1000)
    const nextSecond = this.phaseEndsAt - Math.max(0, secondsLeft - 1) * 1000
    return {
      phase: this.phase, round: this.round, color: this.color, paused: this.pausedAt !== undefined, secondsLeft,
      nextUpdateAt: this.phase === 'round' ? Math.min(nextSecond, this.signalEndsAt) : nextSecond,
    }
  }

  tick(now: number): MovementCue[] {
    if (this.pausedAt !== undefined || this.phase === 'complete') return []
    const cues: MovementCue[] = []

    if (this.phase === 'round') {
      if (now >= this.phaseEndsAt) {
        this.roundCount += 1
        cues.push('round-end')
        if (this.round === this.config.roundCount) {
          this.phase = 'complete'
          cues.push('session-end')
        } else if (this.config.restSeconds === 0) {
          this.startRound(now, cues)
        } else {
          this.phase = 'rest'
          this.phaseEndsAt = now + this.config.restSeconds * 1000
          this.lastWarning = undefined
        }
      } else if (now >= this.signalEndsAt) {
        this.color = this.chooseColor(this.color)
        this.signalEndsAt = this.recordSignal(now)
      }
    }

    if (this.phase === 'rest') {
      const seconds = this.frame(now).secondsLeft
      if (seconds === 0) this.startRound(now, cues)
      else if (seconds <= warningSeconds && seconds !== this.lastWarning) {
        this.lastWarning = seconds
        const warningAt = this.phaseEndsAt - seconds * 1000
        if (now - warningAt <= warningGraceMs) cues.push('warning')
      }
    }
    return cues
  }

  pause(now: number) {
    if (this.phase !== 'complete') this.pausedAt ??= now
  }

  resume(now: number) {
    if (this.pausedAt === undefined) return
    const pauseLength = now - this.pausedAt
    this.phaseEndsAt += pauseLength
    this.signalEndsAt += pauseLength
    this.pausedMs += pauseLength
    this.pausedAt = undefined
  }

  result() {
    return {
      elapsedMs: Math.round(this.phaseEndsAt - this.startedAt - this.pausedMs),
      roundSeconds: this.config.roundSeconds,
      completedRounds: this.roundCount,
      restSeconds: this.config.restSeconds,
      signalCount: this.signalCount,
      colorCount: this.usedColors.size,
      order: this.config.order,
    }
  }
}
