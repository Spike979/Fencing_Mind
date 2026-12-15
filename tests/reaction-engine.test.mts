import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ReactionEngine } from '../src/modules/reaction-engine.ts'
import { createTrialPlan, normalizeStopShare, redrawStopTrials, scoreReactions, type ReactionOptions } from '../src/modules/reaction-model.ts'

const goNoGo = { mode: 'go-no-go', trials: 10, difficulty: 'medium', yellow: true } as const
const stop = { mode: 'stop-screen', trials: 10, stopShare: 30, stopDelay: 200, delayMode: 'fixed' } as const

test('pule GO i NO-GO zachowują udział, dzielą kolory i ograniczają serie', () => {
  for (const random of [() => 0, () => 0.99999, Math.random]) {
    for (let total = 10; total <= 100; total += 1) {
      const plan = createTrialPlan({ ...goNoGo, trials: total }, random)
      const reds = plan.filter((kind) => kind === 'red-no-go').length
      const yellows = plan.filter((kind) => kind === 'yellow-no-go').length
      assert.equal(reds + yellows, Math.round(total * 30 / 100))
      assert.ok(Math.abs(reds - yellows) <= 1)
      const series = plan.map((kind) => kind === 'go' ? 'G' : 'N').join('')
      assert.doesNotMatch(series, /G{5}|N{4}/)
    }
  }
  assert.ok(createTrialPlan({ ...goNoGo, yellow: false }).every((kind) => kind !== 'yellow-no-go'))
})

test('losowanie STOP zachowuje udział dla całego zakresu konfiguracji', () => {
  for (let total = 10; total <= 100; total += 1) {
    for (let stopShare = 20; stopShare <= 40; stopShare += 1) {
      const result = createTrialPlan({ ...stop, trials: total, stopShare }, () => 0.99)
      assert.equal(result.filter((kind) => kind === 'stop').length, Math.round(total * stopShare / 100))
      assert.doesNotMatch(result.map((kind) => kind === 'go' ? 'G' : 'S').join(''), /G{7}|S{4}/)
    }
  }
})

test('suwak STOP zachowuje dokładną kwotę także przy 10% i po przelosowaniu', () => {
  for (let total = 10; total <= 100; total += 1) {
    for (let stopShare = 10; stopShare <= 50; stopShare += 5) {
      const count = Math.round(total * stopShare / 100)
      const maxGo = Math.max(6, Math.ceil((total - count) / (count + 1)))
      for (const random of [() => 0, () => 0.99999, Math.random]) {
        const plan = createTrialPlan({ ...stop, trials: total, stopShare }, random)
        const start = Math.floor(total / 2)
        const prefix = plan.slice(0, start)
        redrawStopTrials(plan, start, random)
        assert.deepEqual(plan.slice(0, start), prefix)
        assert.equal(plan.filter((kind) => kind === 'stop').length, count)
        assert.doesNotMatch(plan.map((kind) => kind === 'go' ? 'G' : 'S').join(''), new RegExp(`G{${maxGo + 1}}|S{4}`))
      }
    }
  }
})

test('wartości zapisane przed dodaniem suwaka są wyświetlane w dostępnych krokach', () => {
  assert.deepEqual([undefined, NaN, 9, 22, 23, 39, 51].map(normalizeStopShare), [25, 25, 10, 20, 25, 40, 50])
})

test('GO mierzy od rzeczywistej prezentacji i respektuje okno odpowiedzi', () => {
  const engine = new ReactionEngine(goNoGo, 100, () => 0)
  engine.respond(650)
  assert.equal(engine.advance(749).phase, 'waiting')
  assert.equal(engine.advance(800).signal, 'green')
  engine.respond(799)
  engine.stampPresentation(816)
  engine.respond(810)
  engine.respond(1020)
  engine.respond(1100)
  assert.equal(engine.advance(1715).signal, 'green')
  assert.equal(engine.advance(1716).phase, 'waiting')
  assert.deepEqual(engine.result().details.trials, [{ kind: 'go', shownAtMs: 716, responseAtMs: 920 }])
})

test('STOP zachowuje pierwsze dotknięcie przed spóźnioną prezentacją STOP', () => {
  const engine = new ReactionEngine(stop, 0, () => 0.99)
  const first = engine.frame().nextAt
  assert.equal(engine.advance(first).signal, 'green')
  engine.respond(first + 215)
  assert.equal(engine.advance(first + 240).signal, 'red')
  engine.stampPresentation(first + 253)
  engine.respond(first + 410)
  engine.advance(first + 1000)
  const { details } = engine.result()
  assert.deepEqual(details.trials, [{ kind: 'stop', shownAtMs: first, responseAtMs: first + 215, stopAtMs: first + 253, stopDelayMs: 200 }])
  const score = scoreReactions(details)
  assert.equal(score.mode, 'screen')
  if (score.mode === 'screen') {
    assert.equal(score.beforeStop, 1)
    assert.equal(score.afterStop, 0)
    assert.equal(score.accuracy, 0)
    assert.equal(score.averageMs, undefined)
  }
})

test('adaptacja zmienia opóźnienie po udanym i nieudanym powstrzymaniu, ruchowy zapisuje sygnały', () => {
  const run = (options: ReactionOptions, tap: boolean) => {
    const engine = new ReactionEngine(options, 0, () => 0.99)
    while (engine.frame().phase !== 'complete') {
      const now = engine.frame().nextAt
      const frame = engine.advance(now)
      if (tap && frame.signal === 'red') engine.respond(now + 50)
    }
    return engine.result().details
  }
  const success = run({ ...stop, stopDelay: 575, delayMode: 'adaptive' }, false)
  const failures = run({ ...stop, stopDelay: 125, delayMode: 'adaptive' }, true)
  const movement = run({ ...stop, mode: 'stop-movement', delayMode: 'adaptive' }, true)
  assert.deepEqual(success.trials.filter((trial) => trial.kind === 'stop').map((trial) => trial.stopDelayMs), [575, 600, 600])
  assert.deepEqual(failures.trials.filter((trial) => trial.kind === 'stop').map((trial) => trial.stopDelayMs), [125, 100, 100])
  assert.deepEqual(movement.trials.filter((trial) => trial.kind === 'stop').map((trial) => trial.stopDelayMs), [200, 200, 200])
  assert.ok(movement.trials.every((trial) => trial.responseAtMs === undefined))
  assert.deepEqual(scoreReactions(movement), { mode: 'movement', completed: 10, go: 7, stop: 3 })
})

test('pauza zapisuje przerwaną prezentację i umożliwia powtórzenie tej samej próby', () => {
  const engine = new ReactionEngine(stop, 0, () => 0.99)
  const first = engine.frame().nextAt
  engine.advance(first)
  engine.respond(first + 95)
  assert.equal(engine.pause(first + 100).phase, 'paused')
  assert.equal(engine.advance(first + 500).phase, 'paused')
  assert.equal(engine.resume(first + 600).index, 1)
  const second = engine.frame().nextAt
  engine.advance(second)
  engine.advance(second + 200)
  engine.advance(second + 1000)
  const details = engine.result().details
  assert.equal(details.trials.length, 2)
  assert.equal(details.trials[0].responseAtMs, first + 95)
  assert.equal(details.trials[0].interrupted, true)
  assert.equal(details.trials[1].kind, 'stop')
  assert.equal(scoreReactions(details).completed, 1)
})

test('średnia, mediana i najszybsza reakcja obejmują tylko poprawne odpowiedzi GO', () => {
  const score = scoreReactions({
    mode: 'go-no-go',
    trials: [
      { kind: 'go', shownAtMs: 100, responseAtMs: 350 },
      { kind: 'go', shownAtMs: 1500, responseAtMs: 1850 },
      { kind: 'go', shownAtMs: 2800 },
      { kind: 'red-no-go', shownAtMs: 4300, responseAtMs: 4350 },
      { kind: 'yellow-no-go', shownAtMs: 5500 },
      { kind: 'go', shownAtMs: 6800, responseAtMs: 6801, interrupted: true },
    ],
  })
  assert.deepEqual(score, {
    mode: 'screen', go: 2, missed: 1, withheld: 1, falseAlarm: 1, beforeStop: 0, afterStop: 0,
    completed: 5, accuracy: 0.6, fastestMs: 250, medianMs: 300, averageMs: 300,
  })
})
