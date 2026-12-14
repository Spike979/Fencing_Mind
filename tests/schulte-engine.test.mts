import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatSchulteTime, SchulteSeries, shuffleSchulteBoard } from '../src/modules/schulte-engine.ts'

test('tablice 4×4, 5×5 i 6×6 zawierają każdą liczbę dokładnie raz', () => {
  for (const size of [4, 5, 6] as const) {
    const expected = Array.from({ length: size * size }, (_, index) => index + 1)
    const shuffled = shuffleSchulteBoard(size, () => 0)
    assert.notDeepEqual(shuffled, expected)
    assert.deepEqual([...shuffled].sort((a, b) => a - b), expected)
    assert.deepEqual(shuffleSchulteBoard(size, () => 0.99999), expected)
  }
})

test('błędne dotknięcia nie przesuwają celu ani nie zmieniają czasu', () => {
  const series = new SchulteSeries({ boardSize: 4, boardCount: 1, showTimer: true })
  assert.equal(series.press(1, 100), 'ignored')
  series.start(200)
  assert.equal(series.press(1, 199), 'ignored')
  assert.equal(series.press(2, 300), 'error')
  assert.equal(series.frame().expected, 1)
  assert.equal(series.press(1, 400), 'correct')
  assert.equal(series.press(1, 500), 'error')
  assert.equal(series.frame().expected, 2)
  for (let value = 2; value < 16; value += 1) assert.equal(series.press(value, 500 + value * 10), 'correct')
  assert.deepEqual(series.press(16, 1245.5), { elapsedMs: 1045.5, errors: 2 })
  assert.equal(series.frame().phase, 'result')
  assert.equal(series.press(16, 1300), 'ignored')
  assert.equal(series.frame().results.length, 1)
  assert.equal(series.next(), false)
  assert.equal(formatSchulteTime(1045.5), '1,05 s')
})

test('stoper widoczny i ukryty mają wspólny pomiar, także po przejściu w tło', () => {
  const times = [true, false].map((showTimer) => {
    const series = new SchulteSeries({ boardSize: 4, boardCount: 1, showTimer })
    series.start(100)
    assert.equal(series.timer(300), showTimer ? 200 : undefined)
    assert.equal(series.press(1, 300), 'correct')
    series.pause(350)
    assert.equal(series.press(2, 1000), 'ignored')
    assert.equal(series.timer(1500), showTimer ? 250 : undefined)
    series.resume(2000)
    assert.equal(series.timer(1500), showTimer ? 250 : undefined)
    assert.equal(series.press(2, 1990), 'ignored')
    for (let value = 2; value < 16; value += 1) series.press(value, 2000 + value)
    return series.press(16, 2600)
  })
  assert.deepEqual(times, [{ elapsedMs: 850, errors: 0 }, { elapsedMs: 850, errors: 0 }])
})

test('sesja trzech tablic kończy każdą oddzielnie i zachowuje dotychczasowe wyniki', () => {
  let draw = 0
  const series = new SchulteSeries({ boardSize: 5, boardCount: 3, showTimer: false }, () => (draw++ % 17) / 17)
  const layouts = new Set<string>()
  assert.equal(series.next(), false)
  for (let board = 1; board <= 3; board += 1) {
    assert.equal(series.frame().boardNumber, board)
    layouts.add(series.frame().cells.join(','))
    series.start(board * 1000)
    for (let value = 1; value <= 25; value += 1) series.press(value, board * 1000 + board * value)
    assert.equal(series.frame().phase, 'result')
    assert.equal(series.frame().results.length, board)
    assert.equal(series.next(), board < 3)
  }
  assert.equal(layouts.size, 3)
  assert.deepEqual(series.frame().results.map((result) => result.elapsedMs), [25, 50, 75])
})
