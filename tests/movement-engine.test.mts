import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MovementEngine } from '../src/modules/movement-engine.ts'
import { defaultMovementConfig } from '../src/modules/movement-model.ts'

const config = {
  ...defaultMovementConfig,
  roundSeconds: 30,
  roundCount: 2,
  restSeconds: 4,
  interval: { minMs: 500, maxMs: 500 },
}

test('stała sekwencja zapętla się i trwa dalej po automatycznej przerwie', () => {
  const engine = new MovementEngine({ ...config, order: 'sequence', sequence: ['blue', 'green'] }, 0)
  assert.equal(engine.frame(0).color, 'blue')
  assert.deepEqual(engine.tick(500), [])
  assert.equal(engine.frame(500).color, 'green')
  engine.tick(1000)
  assert.equal(engine.frame(1000).color, 'blue')
  assert.deepEqual(engine.tick(30000), ['round-end', 'warning'])
  assert.equal(engine.frame(30000).phase, 'rest')
  assert.deepEqual(engine.tick(31000), ['warning'])
  assert.deepEqual(engine.tick(31010), [])
  assert.deepEqual(engine.tick(32000), ['warning'])
  assert.deepEqual(engine.tick(33000), ['warning'])
  assert.deepEqual(engine.tick(34000), ['round-start'])
  assert.equal(engine.frame(34000).color, 'green')
  assert.deepEqual(engine.tick(64000), ['round-end', 'session-end'])
  assert.equal(engine.frame(64000).phase, 'complete')
  assert.deepEqual(engine.tick(65000), [])
  assert.deepEqual(engine.result(), {
    elapsedMs: 64000, roundSeconds: 30, completedRounds: 2, restSeconds: 4,
    signalCount: 4, colorCount: 2, order: 'sequence',
  })
})

test('dźwięki odliczania przypadają na pięć ostatnich sekund przerwy', () => {
  const engine = new MovementEngine({ ...config, restSeconds: 7 }, 0)
  assert.deepEqual(engine.tick(28000), [])
  assert.deepEqual(engine.tick(29000), [])
  assert.deepEqual(engine.tick(30000), ['round-end'])
  assert.deepEqual(engine.tick(31000), [])
  for (let second = 5; second > 0; second -= 1) {
    const now = 37000 - second * 1000
    assert.equal(engine.frame(now).secondsLeft, second)
    assert.deepEqual(engine.tick(now), ['warning'])
    assert.deepEqual(engine.tick(now + 100), [])
  }
  assert.deepEqual(engine.tick(37000), ['round-start'])
})

test('krótka przerwa, opóźniony timer i pauza nie odtwarzają zaległych sygnałów', () => {
  const engine = new MovementEngine({ ...config, restSeconds: 3 }, 0)
  assert.deepEqual(engine.tick(30000), ['round-end', 'warning'])
  assert.deepEqual(engine.tick(31700), [])
  engine.pause(31800)
  assert.deepEqual(engine.tick(38000), [])
  engine.resume(41800)
  assert.deepEqual(engine.tick(41800), [])
  assert.deepEqual(engine.tick(42000), ['warning'])
  assert.deepEqual(engine.tick(43000), ['round-start'])
})

test('losowanie wyklucza poprzedni kolor i pomija sygnały, których nie wyświetlono', () => {
  const engine = new MovementEngine({ ...config, allowRepeat: false, restSeconds: 0 }, 0, () => 0)
  const first = engine.frame(0).color
  engine.tick(4000)
  assert.notEqual(engine.frame(4000).color, first)
  assert.equal(engine.frame(4000).nextUpdateAt, 4500)
  assert.equal(engine.result().signalCount, 2)
  assert.deepEqual(engine.tick(30000), ['round-end', 'round-start'])
  assert.equal(engine.frame(30000).round, 2)
  assert.equal(engine.frame(30000).phase, 'round')
})

test('pauza zachowuje termin zmiany koloru i wstrzymuje ostrzeżenia na przerwie', () => {
  const engine = new MovementEngine(config, 0)
  engine.pause(250)
  assert.deepEqual(engine.tick(5200), [])
  assert.equal(engine.frame(5200).secondsLeft, 30)
  engine.resume(5250)
  assert.equal(engine.frame(5250).nextUpdateAt, 5500)
  engine.tick(35000)
  engine.pause(35500)
  assert.deepEqual(engine.tick(45000), [])
  assert.equal(engine.frame(45000).secondsLeft, 4)
  engine.resume(45500)
  assert.deepEqual(engine.tick(45999), [])
  assert.deepEqual(engine.tick(46000), ['warning'])
  engine.tick(49000)
  engine.tick(79000)
  assert.equal(engine.result().elapsedMs, 64000)
})

test('dziesięć rund z jednym kolorem i przerwą zero kończy sesję po ostatniej rundzie', () => {
  const colors = {
    ...config.colors,
    red: { ...config.colors.red, active: false },
    blue: { ...config.colors.blue, active: false },
  }
  const engine = new MovementEngine({ ...config, colors, allowRepeat: false, roundCount: 10, restSeconds: 0 }, 0)
  engine.tick(500)
  assert.equal(engine.frame(500).color, 'green')
  for (let round = 1; round <= 10; round += 1) {
    const now = round * 30000
    const cues = engine.tick(now)
    if (round < 10) {
      assert.deepEqual(cues, ['round-end', 'round-start'])
      assert.equal(engine.frame(now).round, round + 1)
    } else {
      assert.deepEqual(cues, ['round-end', 'session-end'])
      assert.equal(engine.frame(now).phase, 'complete')
    }
  }
  assert.equal(engine.result().completedRounds, 10)
  assert.equal(engine.result().elapsedMs, 300000)
})
