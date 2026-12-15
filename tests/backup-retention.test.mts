import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { parseBackup, summarizeBackup } from '../src/data/backup.ts'
import {
  exportBackup, importBackup, pruneHistory, readPresets, readRankings, readSessions, readSetting,
  writePreset, writeSession, writeSetting,
} from '../src/data/db.ts'
import { defaults, type TrainingSession } from '../src/data/model.ts'
import { defaultMovementConfig } from '../src/modules/movement-model.ts'

const now = Date.UTC(2026, 11, 15, 12)
const week = 7 * 24 * 60 * 60 * 1000
const preset = { id: 'my-preset', name: 'Szybkie nogi', config: defaultMovementConfig }
const board = (id: string, completedAt: number, elapsedMs = 2000): TrainingSession => ({
  id, completedAt, elapsedMs, module: 'tablice-schultego', metrics: {}, schulte: { size: 4, errors: 0 },
})
const physical: TrainingSession = {
  id: 'legacy-physical', module: 'stop-signal', completedAt: now - 2 * week, elapsedMs: 2000, metrics: {},
  reaction: { mode: 'stop-movement', trials: [{ kind: 'stop', shownAtMs: 680, stopAtMs: 930, stopDelayMs: 250 }] },
}
const screen: TrainingSession = {
  id: 'screen', module: 'stop-signal', completedAt: now, elapsedMs: 1800, metrics: { accuracy: 0, reactionTimeMs: 150 },
  reaction: { mode: 'stop-screen', trials: [
    { kind: 'stop', shownAtMs: 680, stopAtMs: 930, stopDelayMs: 250, responseAtMs: 830 },
  ] },
}

async function seedSessions(...items: TrainingSession[]) {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('fencing-mind', 2)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction('sessions', 'readwrite')
      for (const item of items) tx.objectStore('sessions').add(item)
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    database.close()
  }
}

beforeEach(async () => {
  const backup = await exportBackup(now)
  await importBackup({ ...backup, data: { settings: {}, presets: [], rankings: [], sessions: [], archivedSessions: [] } }, now)
})

test('retencja obejmuje trzy moduły i pozostawia dokładną granicę siedmiu dób', async () => {
  await seedSessions(
    board('boundary', now - week), board('old-board', now - week - 1),
    { ...screen, id: 'old-screen', completedAt: now - week - 1 },
    { id: 'legacy-go', module: 'go-no-go', completedAt: now - week - 1, elapsedMs: 1000, metrics: {} },
  )
  await writeSession(screen, now)
  assert.equal(await pruneHistory(now), 3)
  assert.deepEqual((await readSessions(now)).map(({ id }) => id), ['screen', 'boundary'])
  assert.equal(await pruneHistory(now), 0)
  assert.equal(await pruneHistory(now + 1), 1)
})

test('TOP 10 i presety przeżywają usunięcie sesji źródłowych', async () => {
  await writePreset(preset)
  const start = now - 2 * week
  for (let index = 0; index < 11; index += 1) {
    await writeSession(board(`schulte-${index}`, start, 2000 + index * 10), start)
  }
  await writeSession({
    id: 'go-ranked', module: 'go-no-go', completedAt: start, elapsedMs: 21000, metrics: {},
    goRanking: { difficulty: 'easy', trials: 10, yellow: false },
    reaction: { mode: 'go-no-go', trials: Array.from({ length: 10 }, (_, index) => {
      const shownAtMs = 1000 + index * 1800
      return index < 7 ? { kind: 'go', shownAtMs, responseAtMs: shownAtMs + 220 } : { kind: 'red-no-go', shownAtMs }
    }) },
  }, start)
  await pruneHistory(now)
  assert.deepEqual(await readSessions(now), [])
  const rankings = await readRankings()
  assert.equal(rankings.find(({ key }) => key === 'schulte:4')?.entries.length, 10)
  assert.equal(rankings.find(({ key }) => key === 'go:v1:easy:10:0')?.entries[0].id, 'go-ranked')
  assert.deepEqual(await readPresets(), [preset])
})

test('nowe treningi ruchowe nie zapisują historii, wcześniejsze dane pozostają w archiwum kopii', async () => {
  const movement: TrainingSession = { id: 'legacy-move', module: 'reakcje-ruchowe', completedAt: now - 3 * week, elapsedMs: 90000, metrics: {} }
  await seedSessions(physical, movement)
  await writeSession({ ...physical, id: 'new-physical', completedAt: now }, now)
  await writeSession({ ...movement, id: 'new-move', completedAt: now }, now)
  assert.equal(await pruneHistory(now), 0)
  assert.deepEqual(await readSessions(now), [])
  assert.deepEqual((await exportBackup(now)).data.archivedSessions, [movement, physical])
})

test('eksport i ponowny import odtwarzają historię, nagrody, ustawienia, presety i archiwum', async () => {
  await writeSetting('preferences', { reducedMotion: true, rewardSounds: false })
  await writeSetting('stop-signal', { ...defaults['stop-signal'], stopShare: 35, delayMode: 'adaptive' })
  await writePreset(preset)
  await seedSessions(physical)
  await writeSession(screen, now)
  await writeSession(board('fresh', now), now)
  await writeSession(board('aged-but-ranked', now - 2 * week, 1230), now - 2 * week)
  const backup = await exportBackup(now)
  const parsed = parseBackup(JSON.stringify(backup))
  assert.deepEqual(parsed, backup)
  assert.deepEqual(summarizeBackup(parsed, now), {
    settings: 2, presets: 1, rankingEntries: 2, sessions: 2, expiredSessions: 0, archivedSessions: 1,
  })
  await writeSetting('go-no-go', { ...defaults['go-no-go'], trials: 55 })
  await writePreset({ ...preset, id: 'temporary' })
  await importBackup(parsed, now)
  assert.equal(await readSetting('go-no-go'), undefined)
  assert.deepEqual(await exportBackup(now), backup)
})

test('import stosuje retencję od oryginalnej daty i zachowuje starsze dane rankingowe', async () => {
  await writeSession(board('older', now - week), now)
  const parsed = parseBackup(JSON.stringify(await exportBackup(now)))
  assert.equal(summarizeBackup(parsed, now + 1).expiredSessions, 1)
  await importBackup(parsed, now + 1)
  assert.deepEqual(await readSessions(now + 1), [])
  assert.equal((await readRankings())[0].entries[0].id, 'older')
})

test('błędny format, dane lub klucze nie nadpisują bieżącej zawartości bazy', async () => {
  await writePreset(preset)
  await writeSession(screen, now)
  await writeSession(board('board', now), now)
  const backup = await exportBackup(now)
  assert.throws(() => parseBackup('{'), /JSON/)
  assert.throws(() => parseBackup(JSON.stringify({ ...backup, version: 99 })), /wersj/)
  const invalid = [
    { ...backup.data, settings: { ...backup.data.settings, 'stop-signal': { ...defaults['stop-signal'], stopShare: 52 } } },
    { ...backup.data, settings: { 'go-no-go': { ...defaults['go-no-go'], volume: '70' } } },
    { ...backup.data, sessions: [screen, { ...screen, completedAt: now - 100 }] },
    { ...backup.data, sessions: [{ ...screen, reaction: { mode: 'stop-screen', trials: [
      { kind: 'go', shownAtMs: 200, responseAtMs: 100 },
    ] } }] },
    { ...backup.data, presets: [{ ...preset, config: { ...preset.config, roundSeconds: 301 } }] },
    { ...backup.data, rankings: [{ ...backup.data.rankings[0], key: 'schulte:5' }] },
    { ...backup.data, rankings: [{ ...backup.data.rankings[0], entries: [
      { ...backup.data.rankings[0].entries[0], errors: -1 },
    ] }] },
    { ...backup.data, archivedSessions: [screen] },
  ]
  for (const data of invalid) {
    const value = { ...backup, data }
    assert.throws(() => parseBackup(JSON.stringify(value)))
    await assert.rejects(importBackup(value, now))
    assert.deepEqual(await exportBackup(now), backup)
  }
})

test('awaria żądania zapisu cofa cały import, łącznie z czyszczeniem magazynów', async () => {
  await writePreset(preset)
  await writeSession(screen, now)
  const backup = await exportBackup(now)
  const original = IDBObjectStore.prototype.add
  IDBObjectStore.prototype.add = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore['add']>) {
    if (this.name === 'presets') return original.call(this, { id: 'duplicate' })
    return original.apply(this, args)
  }
  try {
    await assert.rejects(importBackup({
      ...backup,
      data: { settings: {}, presets: [preset, { ...preset, id: 'other' }], sessions: [], rankings: [], archivedSessions: [] },
    }, now))
  } finally {
    IDBObjectStore.prototype.add = original
  }
  assert.deepEqual(await exportBackup(now), backup)
})
