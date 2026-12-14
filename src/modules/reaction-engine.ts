import {
  createTrialPlan, difficultyTiming, normalizeStopDelay, randomInteger, redrawStopTrials, stopDelayStep,
  type ReactionDetails, type ReactionOptions, type TrialKind, type TrialRecord, type TrialSignal,
} from './reaction-model.ts'

type Phase = 'waiting' | 'signal' | 'settling' | 'paused' | 'complete'
type Trial = { kind: TrialKind; shownAt: number; stopAt?: number; responseAt?: number; stopDelay?: number }
type ClosedTrial = { trial: Trial; until: number; interrupted?: true }
const finalInputGraceMs = 300

export interface ReactionFrame {
  phase: Phase
  index: number
  signal?: TrialSignal
  nextAt: number
}

export class ReactionEngine {
  readonly options: ReactionOptions
  private readonly random: () => number
  private readonly startedAt: number
  private readonly plan: TrialKind[]
  private readonly records: ClosedTrial[] = []
  private phase: Phase = 'waiting'
  private index = 0
  private trial?: Trial
  private nextAt: number
  private deadline = 0
  private readonly initialStopDelay: number
  private finishedElapsedMs?: number
  private pausedAt = 0
  private pausedMs = 0

  constructor(options: ReactionOptions, now: number, random = Math.random) {
    this.options = options
    this.random = random
    this.startedAt = now
    this.plan = createTrialPlan(options, random)
    this.nextAt = now + this.wait()
    this.initialStopDelay = options.mode === 'go-no-go' ? 0 : normalizeStopDelay(options.stopDelay)
  }

  private wait() {
    const timing = this.options.mode === 'go-no-go'
      ? difficultyTiming[this.options.difficulty].waitMs
      : [650, 1500] as const
    return randomInteger(timing[0], timing[1], this.random)
  }

  frame(): ReactionFrame {
    const trial = this.trial
    let signal: TrialSignal | undefined
    if (trial) {
      if (trial.kind === 'red-no-go' || trial.stopAt !== undefined) signal = 'red'
      else if (trial.kind === 'yellow-no-go') signal = 'yellow'
      else signal = 'green'
    }
    return { phase: this.phase, index: Math.min(this.index + 1, this.plan.length), signal, nextAt: this.nextAt }
  }

  // The caller commits the returned frame during the current animation frame.
  advance(now: number): ReactionFrame {
    if (now < this.nextAt || this.phase === 'paused' || this.phase === 'complete') return this.frame()

    if (this.phase === 'settling') {
      this.phase = 'complete'
      this.nextAt = now
      return this.frame()
    }

    if (this.phase === 'waiting') {
      const kind = this.plan[this.index]
      const stopDelay = kind === 'stop' ? this.nextStopDelay() : undefined
      this.trial = { kind, shownAt: now, stopDelay }
      this.phase = 'signal'
      const windowMs = this.options.mode === 'go-no-go'
        ? difficultyTiming[this.options.difficulty].responseMs
        : 1000
      this.deadline = now + windowMs
      this.nextAt = stopDelay === undefined ? this.deadline : now + stopDelay
      return this.frame()
    }

    const trial = this.trial
    if (!trial) return this.frame()
    if (trial.kind === 'stop' && trial.stopAt === undefined) {
      trial.stopAt = now
      this.deadline = Math.max(this.deadline, now + 300)
      this.nextAt = this.deadline
      return this.frame()
    }

    this.records.push({ trial, until: this.deadline })
    this.trial = undefined
    this.index += 1
    if (this.index === this.plan.length) {
      this.finishedElapsedMs = now - this.startedAt - this.pausedMs
      this.phase = this.options.mode === 'stop-screen' ? 'settling' : 'complete'
      this.nextAt = this.phase === 'settling' ? now + finalInputGraceMs : now
    } else {
      this.phase = 'waiting'
      this.nextAt = now + randomInteger(280, 450, this.random) + this.wait()
    }
    return this.frame()
  }

  private nextStopDelay() {
    let delay = this.initialStopDelay
    if (this.options.mode !== 'stop-screen' || this.options.delayMode !== 'adaptive') return delay
    // Reconcile late responses before scheduling the next STOP. Earlier presentations retain their recorded delay.
    for (const { trial, interrupted } of this.records) {
      if (trial.kind === 'stop' && !interrupted) {
        delay = normalizeStopDelay(delay + (trial.responseAt === undefined ? stopDelayStep : -stopDelayStep))
      }
    }
    return delay
  }

  stampPresentation(now: number) {
    const trial = this.trial
    if (!trial) return
    if (trial.stopAt !== undefined) {
      trial.stopAt = now
      this.deadline = Math.max(this.deadline, now + 300)
      this.nextAt = this.deadline
      return
    }

    const renderMs = now - trial.shownAt
    trial.shownAt = now
    this.deadline += renderMs
    this.nextAt += renderMs
  }

  respond(at: number) {
    if (!Number.isFinite(at) || this.phase === 'complete' || this.options.mode === 'stop-movement') return
    const active = this.trial
    const eligible = active && at >= active.shownAt &&
      (at <= this.deadline || (active.kind === 'stop' && active.stopAt === undefined))
    const trial = eligible ? active : this.options.mode === 'stop-screen'
      ? this.records.find((entry) => entry.trial.shownAt <= at && at <= entry.until)?.trial
      : undefined
    if (trial && (trial.responseAt === undefined || at < trial.responseAt)) trial.responseAt = at
  }

  pause(now: number) {
    if (this.phase === 'complete' || this.phase === 'paused') return this.frame()
    if (this.trial) {
      this.records.push({ trial: this.trial, until: Math.min(now, this.deadline), interrupted: true })
      if (this.options.mode !== 'go-no-go') redrawStopTrials(this.plan, this.index, this.random)
    }
    this.trial = undefined
    this.phase = 'paused'
    this.pausedAt = now
    return this.frame()
  }

  resume(now: number) {
    if (this.phase !== 'paused') return this.frame()
    this.pausedMs += now - this.pausedAt
    this.phase = this.index === this.plan.length ? 'settling' : 'waiting'
    this.nextAt = now + (this.phase === 'settling' ? finalInputGraceMs : this.wait())
    return this.frame()
  }

  private serialize({ trial, interrupted }: ClosedTrial): TrialRecord {
    return {
      kind: trial.kind,
      shownAtMs: trial.shownAt - this.startedAt,
      ...(trial.stopAt === undefined ? {} : { stopAtMs: trial.stopAt - this.startedAt }),
      ...(trial.responseAt === undefined ? {} : { responseAtMs: trial.responseAt - this.startedAt }),
      ...(trial.stopDelay === undefined ? {} : { stopDelayMs: trial.stopDelay }),
      ...(interrupted ? { interrupted } : {}),
    }
  }

  result(): { elapsedMs: number; details: ReactionDetails } {
    return {
      elapsedMs: Math.round(this.finishedElapsedMs ?? (this.nextAt - this.startedAt - this.pausedMs)),
      details: { mode: this.options.mode, trials: this.records.map((entry) => this.serialize(entry)) },
    }
  }
}
