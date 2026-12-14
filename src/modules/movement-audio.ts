import type { MovementCue } from './movement-engine'

type TrainingCue = MovementCue | 'rank-first' | 'rank-second' | 'rank-third'

const patterns: Record<TrainingCue, readonly (readonly [frequency: number, duration: number])[]> = {
  'round-start': [[930, 0.12], [1320, 0.17]],
  'round-end': [[880, 0.115], [660, 0.15]],
  warning: [[1110, 0.115]],
  'session-end': [[750, 0.13], [1000, 0.15], [1250, 0.22]],
  'rank-first': [[523, 0.09], [659, 0.09], [784, 0.21]],
  'rank-second': [[494, 0.1], [659, 0.18]],
  'rank-third': [[523, 0.15]],
}

const maxGain = 0.56

export function createMovementAudio(volume: number) {
  if (volume === 0) return
  const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Audio) return

  let context: AudioContext
  try {
    context = new Audio()
  } catch {
    return
  }

  const master = context.createGain()
  master.gain.value = maxGain * Math.min(100, Math.max(0, volume)) / 100
  master.connect(context.destination)

  const playing = new Set<{ oscillator: OscillatorNode; gain: GainNode }>()
  let unlocking: Promise<void> | undefined
  let revision = 0
  let nextToneAt = 0

  function unlock() {
    if (context.state === 'running') return
    unlocking = context.resume().catch(() => undefined)
  }

  function play(cues: readonly TrainingCue[]) {
    if (!cues.length) return
    const request = revision
    const requestedAt = performance.now()

    function schedule() {
      if (request !== revision || context.state !== 'running') return
      const earliest = context.currentTime + 0.012
      const wantedAt = Math.max(earliest, nextToneAt)
      let start = wantedAt
      for (const cue of cues) {
        if (cue === 'warning' && (wantedAt - earliest > 0.22 || performance.now() - requestedAt > 220)) continue
        for (const [frequency, duration] of patterns[cue]) {
          const oscillator = context.createOscillator()
          const gain = context.createGain()
          const tone = { oscillator, gain }
          oscillator.type = 'triangle'
          oscillator.frequency.value = frequency
          gain.gain.setValueAtTime(0, start)
          gain.gain.linearRampToValueAtTime(1, start + 0.012)
          gain.gain.setValueAtTime(1, start + duration * 0.35)
          gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
          oscillator.connect(gain).connect(master)
          oscillator.onended = () => {
            playing.delete(tone)
            oscillator.disconnect()
            gain.disconnect()
          }
          playing.add(tone)
          oscillator.start(start)
          oscillator.stop(start + duration)
          start += duration + 0.04
        }
        start += 0.02
      }
      nextToneAt = start
    }

    if (context.state === 'running') schedule()
    else if (unlocking) {
      void unlocking.then(() => {
        if (performance.now() - requestedAt <= 220) schedule()
      })
    }
  }

  function silence() {
    revision += 1
    nextToneAt = 0
    for (const { oscillator, gain } of playing) {
      gain.disconnect()
      oscillator.stop()
    }
    playing.clear()
  }

  function close() {
    silence()
    master.disconnect()
    void context.close().catch(() => undefined)
  }

  unlock()
  return { unlock, play, silence, close }
}

export type MovementAudio = NonNullable<ReturnType<typeof createMovementAudio>>
