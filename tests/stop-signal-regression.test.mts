import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ReactionEngine } from '../src/modules/reaction-engine.ts'
import { normalizeStopDelay, scoreReactions, type ReactionOptions } from '../src/modules/reaction-model.ts'
import { watchSessionVisibility } from '../src/modules/session-visibility.ts'

const config = { mode: 'stop-screen', trials: 10, stopShare: 30, stopDelay: 250, delayMode: 'adaptive' } as const

function openFirstStop(options: ReactionOptions = config, random = () => 0.99) {
  const engine = new ReactionEngine(options, 0, random)
  const go = engine.frame().nextAt
  assert.equal(engine.advance(go).signal, 'green')
  return { engine, go }
}

function finish(engine: ReactionEngine) {
  while (engine.frame().phase !== 'complete') engine.advance(engine.frame().nextAt)
  return engine.result().details
}

function delays(engine: ReactionEngine) {
  return finish(engine).trials.filter((trial) => trial.kind === 'stop' && !trial.interrupted).map((trial) => trial.stopDelayMs)
}

function screenScore(engine: ReactionEngine) {
  const score = scoreReactions(engine.result().details)
  assert.equal(score.mode, 'screen')
  return score
}

test('dotknięcie przed faktycznym STOP obniża adaptacyjne opóźnienie', () => {
  const { engine, go } = openFirstStop()
  engine.respond(go + 270)
  assert.equal(engine.advance(go + 300).signal, 'red')
  engine.advance(go + 1000)
  assert.equal(screenScore(engine).beforeStop, 1)
  assert.equal(delays(engine)[1], 225)
})

test('pierwsze dotknięcie dokładnie w chwili STOP jest liczone od STOP', () => {
  const { engine, go } = openFirstStop()
  engine.advance(go + 250)
  engine.respond(go + 250)
  engine.advance(go + 1000)
  assert.equal(screenScore(engine).afterStop, 1)
  assert.equal(delays(engine)[1], 225)
})

test('opóźniona dostawa zdarzenia na granicy okna koryguje STOP i adaptację', () => {
  const { engine, go } = openFirstStop()
  engine.advance(go + 250)
  engine.advance(go + 1000)
  engine.respond(go + 1000)
  assert.equal(engine.result().details.trials[0].responseAtMs, go + 1000)
  assert.equal(screenScore(engine).withheld, 0)
  assert.equal(delays(engine)[1], 225)
})

test('dotknięcie po terminie pozostaje poza próbą, również podczas przerwy', () => {
  const { engine, go } = openFirstStop()
  engine.advance(go + 250)
  engine.advance(go + 1000)
  engine.respond(go + 1001)
  assert.equal(engine.result().details.trials[0].responseAtMs, undefined)
  assert.equal(delays(engine)[1], 275)
})

test('przy odwróconej kolejności dostawy liczy się jedno najwcześniejsze dotknięcie z właściwej próby', () => {
  const { engine, go } = openFirstStop()
  engine.advance(go + 250)
  engine.advance(go + 1000)
  const nextGo = engine.frame().nextAt
  engine.advance(nextGo)
  engine.respond(nextGo + 50)
  engine.respond(go + 350)
  engine.respond(go + 180)
  engine.respond(go + 180)
  engine.advance(engine.frame().nextAt)
  engine.advance(nextGo + 1000)
  const [first, second] = engine.result().details.trials
  assert.equal(first.responseAtMs, go + 180)
  assert.equal(second.responseAtMs, nextGo + 50)
  assert.equal(second.stopDelayMs, 275)
  assert.equal(screenScore(engine).falseAlarm, 2)
  assert.equal(delays(engine)[2], 200)
})

test('ostatnia próba zachowuje okno obsługi kolejki przed utrwaleniem wyniku', () => {
  const engine = new ReactionEngine(config, 0, () => 0)
  while (engine.frame().index < config.trials || engine.frame().phase !== 'signal') engine.advance(engine.frame().nextAt)
  let deadline = 0
  while (engine.frame().phase === 'signal') {
    deadline = engine.frame().nextAt
    engine.advance(deadline)
  }
  assert.equal(engine.frame().phase, 'settling')
  engine.respond(deadline - 1)
  const atDeadline = engine.result().details.trials.at(-1)?.responseAtMs
  assert.equal(atDeadline, deadline - 1)
  engine.advance(engine.frame().nextAt)
  engine.respond(deadline - 2)
  assert.equal(engine.result().details.trials.at(-1)?.responseAtMs, atDeadline)
})

test('dolna i górna granica ograniczają kolejne kroki adaptacji', () => {
  const low = openFirstStop({ ...config, stopDelay: 100 })
  low.engine.respond(low.go + 40)
  assert.equal(delays(low.engine)[1], 100)
  const high = openFirstStop({ ...config, stopDelay: 600 })
  assert.equal(delays(high.engine)[1], 600)
})

test('stałe opóźnienie ekranowe pozostaje takie samo mimo różnych wyników', () => {
  const { engine, go } = openFirstStop({ ...config, delayMode: 'fixed' })
  engine.respond(go + 40)
  assert.deepEqual(delays(engine), [250, 250, 250])
})

test('nowa sesja używa początkowych ustawień, a nie poprzedniej adaptacji', () => {
  const { engine, go } = openFirstStop()
  engine.respond(go + 40)
  assert.equal(delays(engine)[1], 225)
  assert.equal(delays(openFirstStop().engine)[0], 250)
})

test('wartości początkowe spoza zakresu, spoza kroku lub nienumeryczne są normalizowane', () => {
  assert.deepEqual([undefined, null, '500', NaN, Infinity, -50, 900, 263].map(normalizeStopDelay),
    [250, 250, 250, 250, 250, 100, 600, 275])
  assert.equal(delays(openFirstStop({ ...config, stopDelay: 900 }).engine)[0], 600)
})

for (const revealed of [false, true]) {
  test(`pauza ${revealed ? 'po' : 'przed'} czerwonym wyklucza próbę i losuje pozostały rozkład GO/STOP`, () => {
    let randomValue = 0.99
    const { engine, go } = openFirstStop(config, () => randomValue)
    if (revealed) engine.advance(go + 250)
    randomValue = 0
    engine.pause(go + (revealed ? 300 : 100))
    engine.resume(go + 2000)
    const replacementGo = engine.frame().nextAt
    engine.advance(replacementGo)
    const details = finish(engine)
    const scored = details.trials.filter((trial) => !trial.interrupted)
    assert.equal(details.trials[0].kind, 'stop')
    assert.equal(details.trials[0].interrupted, true)
    assert.equal(scored[0].kind, 'go')
    assert.equal(scored[0].shownAtMs, replacementGo)
    assert.equal(scored.length, 10)
    assert.equal(scored.filter((trial) => trial.kind === 'stop').length, 3)
    assert.equal(scored.find((trial) => trial.kind === 'stop')?.stopDelayMs, 250)
  })
}

test('przejście strony w tło pauzuje aktywną próbę, powrót wymaga wznowienia', () => {
  class Page extends EventTarget { visibilityState: DocumentVisibilityState = 'visible' }
  const page = new Page()
  const lifecycle = new EventTarget()
  const { engine, go } = openFirstStop()
  const cleanup = watchSessionVisibility(page, lifecycle, () => { engine.pause(go + 100) })
  page.visibilityState = 'hidden'
  page.dispatchEvent(new Event('visibilitychange'))
  assert.equal(engine.frame().phase, 'paused')
  page.visibilityState = 'visible'
  page.dispatchEvent(new Event('visibilitychange'))
  assert.equal(engine.frame().phase, 'paused')
  engine.resume(go + 1000)
  cleanup()
  lifecycle.dispatchEvent(new Event('pagehide'))
  assert.equal(engine.frame().phase, 'waiting')
})
