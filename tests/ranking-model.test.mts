import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { TrainingSession } from '../src/data/model.ts'
import { insertRankingEntry, medalPlace, rankCandidate, rankingKey, type RankingEntry } from '../src/modules/ranking-model.ts'

const board = (id: string, timeMs: number, errors: number): RankingEntry => ({ id, completedAt: 1, timeMs, errors })
const go = (id: string, timeMs: number, accuracy: number): RankingEntry => ({ id, completedAt: 1, timeMs, accuracy })

test('TOP 10 zachowuje pojemność i wynik może wyprzeć dziesiąte miejsce', () => {
  let entries: RankingEntry[] = []
  for (let index = 0; index < 10; index += 1) {
    const result = insertRankingEntry(entries, board(String(index), 5100 + index * 10, 0))
    assert.ok(result)
    entries = result.entries
  }
  const updated = insertRankingEntry(entries, board('szybszy', 5185, 0))
  assert.ok(updated)
  assert.equal(updated.entries.length, 10)
  assert.equal(updated.placement.position, 10)
  assert.equal(updated.entries.at(-1)?.id, 'szybszy')
  assert.equal(insertRankingEntry(updated.entries, board('wolny', 5200, 0)), undefined)
})

test('remis czasowy rozstrzygają błędy lub poprawność, pełny remis jest stabilny', () => {
  const entries = [board('a', 2500, 1), board('b', 2500, 2)]
  assert.deepEqual(insertRankingEntry(entries, board('c', 2500, 1))?.entries.map((entry) => entry.id), ['a', 'c', 'b'])
  assert.deepEqual(insertRankingEntry(entries, board('d', 2500, 0))?.placement, { position: 1, newRecord: true })
  assert.deepEqual(insertRankingEntry([go('a', 250, 0.9)], go('b', 250, 0.95))?.entries.map((entry) => entry.id), ['b', 'a'])
})

test('pierwszy wynik i ponowny TOP 3 dają medal, a nowy rekord wymaga poprawy', () => {
  const one = insertRankingEntry([], board('a', 2500, 0))
  assert.ok(one)
  assert.deepEqual(one.placement, { position: 1, newRecord: false })
  assert.equal(medalPlace(one.placement), 1)
  const two = insertRankingEntry(one.entries, board('b', 2600, 0))
  assert.ok(two)
  assert.equal(medalPlace(two.placement), 2)
  const repeat = insertRankingEntry(two.entries, board('c', 2550, 0))
  assert.ok(repeat)
  assert.equal(medalPlace(repeat.placement), 2)
  assert.equal(medalPlace(insertRankingEntry(repeat.entries, board('d', 2580, 0))?.placement), 3)
  assert.equal(medalPlace(insertRankingEntry(repeat.entries, board('e', 2800, 0))?.placement), undefined)
  assert.deepEqual(insertRankingEntry(repeat.entries, board('f', 2400, 0))?.placement, { position: 1, newRecord: true })
  assert.equal(insertRankingEntry(repeat.entries, board('c', 2000, 0)), undefined)
})

function goSession(errors: number): TrainingSession {
  return {
    id: 'go',
    module: 'go-no-go',
    completedAt: 1,
    elapsedMs: 30000,
    metrics: {},
    goRanking: { difficulty: 'easy', trials: 20, yellow: false },
    reaction: {
      mode: 'go-no-go',
      trials: Array.from({ length: 20 }, (_, index) => {
        const shownAtMs = index * 1000
        if (index < 14) return { kind: 'go', shownAtMs, responseAtMs: shownAtMs + 225 }
        return { kind: 'red-no-go', shownAtMs, ...(index - 14 < errors ? { responseAtMs: shownAtMs + 150 } : {}) }
      }),
    },
  }
}

test('GO / NO-GO wymaga co najmniej 90%, pełnej konfiguracji i odpowiedzi GO', () => {
  const qualified = rankCandidate(goSession(2))
  assert.ok(qualified)
  assert.deepEqual(qualified.entry, go('go', 225, 0.9))
  assert.equal(rankCandidate(goSession(3)), undefined)
  assert.equal(rankCandidate({ ...goSession(0), goRanking: undefined }), undefined)
  const incomplete = goSession(0)
  incomplete.reaction?.trials.pop()
  assert.equal(rankCandidate(incomplete), undefined)
  const tooFewGo = goSession(0)
  if (tooFewGo.reaction) {
    tooFewGo.reaction.trials = tooFewGo.reaction.trials.map((trial, index) => index > 3 ? { kind: 'red-no-go', shownAtMs: trial.shownAtMs } : trial)
  }
  assert.equal(rankCandidate(tooFewGo), undefined)
})

test('klucz GO / NO-GO rozdziela trudność, liczbę prób i żółty sygnał', () => {
  const base = { module: 'go-no-go', difficulty: 'medium', trials: 30, yellow: false } as const
  assert.equal(new Set([
    rankingKey(base), rankingKey({ ...base, difficulty: 'hard' }), rankingKey({ ...base, trials: 20 }),
    rankingKey({ ...base, yellow: true }),
  ]).size, 4)
  assert.equal(new Set(([4, 5, 6] as const).map((size) => rankingKey({ module: 'tablice-schultego', size }))).size, 3)
})
