import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  activeColors, defaultMovementConfig, randomIntervalMs, setColorActive, validateMovement, withMovementDefaults,
} from '../src/modules/movement-model.ts'

test('odstępy są losowane z krokiem 100 ms i obejmują obie granice', () => {
  const range = { minMs: 500, maxMs: 1500 }
  assert.equal(randomIntervalMs(range, () => 0), 500)
  assert.equal(randomIntervalMs(range, () => 0.42), 900)
  assert.equal(randomIntervalMs(range, () => 0.9999), 1500)
  assert.equal(randomIntervalMs({ minMs: 15000, maxMs: 15000 }), 15000)
  assert.throws(() => randomIntervalMs({ minMs: 15000, maxMs: 500 }), RangeError)
})

test('zestaw z etapu 01 zachowuje własne odstępy i otrzymuje ustawienia rund', () => {
  const { colors, order, sequence } = defaultMovementConfig
  const config = withMovementDefaults({ colors, order, sequence, interval: { minMs: 1000, maxMs: 3500 } })
  assert.deepEqual(config.interval, { minMs: 1000, maxMs: 3500 })
  assert.deepEqual([config.roundSeconds, config.roundCount, config.restSeconds], [180, 3, 60])
  assert.equal(config.volume, 70)
  assert.deepEqual(defaultMovementConfig.interval, { minMs: 2000, maxMs: 5000 })
  assert.match(validateMovement({ ...config, order: 'sequence', sequence: ['yellow'] }) ?? '', /aktywne kolory/)
  assert.match(validateMovement({ ...config, roundCount: 11 }) ?? '', /liczbę rund/)
})

test('odczyt zestawu zachowuje zapisane czasy, przełącznik dźwięku i głośność zero', () => {
  const { volume, ...olderConfig } = { ...defaultMovementConfig, roundSeconds: 145, restSeconds: 59, sound: false }
  const loaded = withMovementDefaults(olderConfig)
  assert.equal(loaded.volume, volume)
  assert.equal(loaded.roundSeconds, 145)
  assert.equal(loaded.restSeconds, 59)
  assert.equal(loaded.sound, false)
  assert.equal(withMovementDefaults({ ...olderConfig, volume: 0 }).volume, 0)
  assert.match(validateMovement({ ...loaded, volume: 101 }) ?? '', /głośność/)
})

test('wyłączenie koloru usuwa wszystkie jego wystąpienia z sekwencji', () => {
  const config = setColorActive({
    ...defaultMovementConfig,
    order: 'sequence',
    sequence: ['green', 'blue', 'green', 'red'],
  }, 'green', false)
  assert.deepEqual(activeColors(config), ['red', 'blue'])
  assert.deepEqual(config.sequence, ['blue', 'red'])
  assert.equal(config.colors.green.exercise.name, 'Dwa kroki w przód')
  assert.equal(validateMovement(config), undefined)
})

test('konfiguracja wymaga ćwiczeń dla aktywnych kolorów i niepustej własnej sekwencji', () => {
  assert.equal(validateMovement(defaultMovementConfig), undefined)
  assert.match(validateMovement(setColorActive(defaultMovementConfig, 'pink', true)) ?? '', /różowy/)
  assert.match(validateMovement({ ...defaultMovementConfig, order: 'sequence' }) ?? '', /sekwencji/)
  assert.match(validateMovement({ ...defaultMovementConfig, interval: { minMs: 1000, maxMs: 500 } }) ?? '', /maksymalny/)
})
