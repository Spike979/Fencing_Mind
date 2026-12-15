import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseBackup } from '../src/data/backup.ts'
import { exportBackup, importBackup, readPresets, readRankings, readSessions, readSetting, writeSession } from '../src/data/db.ts'
import type { TrainingSession } from '../src/data/model.ts'
import { defaultMovementConfig } from '../src/modules/movement-model.ts'

function open(version: number, upgrade?: (database: IDBDatabase) => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('fencing-mind', version)
    request.onupgradeneeded = () => upgrade?.(request.result)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function withStores<T>(database: IDBDatabase, names: string[], mode: IDBTransactionMode, operation: (transaction: IDBTransaction) => T) {
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(names, mode)
    const value = operation(transaction)
    transaction.oncomplete = () => resolve(value)
    transaction.onabort = () => reject(transaction.error)
  })
}

test('migracja zachowuje dane v1, a wynik i ranking zapisują się atomowo bez duplikatów', async () => {
  const legacy = await open(1, (database) => {
    database.createObjectStore('settings')
    database.createObjectStore('presets', { keyPath: 'id' })
    database.createObjectStore('sessions', { keyPath: 'id' })
  })
  const old = { id: 'old', module: 'go-no-go', completedAt: 1, elapsedMs: 9000, metrics: {} }
  await withStores(legacy, ['settings', 'presets', 'sessions'], 'readwrite', (tx) => {
    tx.objectStore('settings').put({ reducedMotion: true }, 'preferences')
    tx.objectStore('settings').put({ boardSize: 6, direction: 'descending' }, 'tablice-schultego')
    const { colors, order, sequence, interval } = defaultMovementConfig
    tx.objectStore('presets').put({ id: 'saved-preset', name: 'Stary zestaw', config: { colors, order, sequence, interval } })
    tx.objectStore('settings').put({ stopShare: 23, stopDelay: 253 }, 'stop-signal')
    tx.objectStore('sessions').put(old)
  })
  legacy.close()
  assert.deepEqual(await readSessions(2), [old])
  assert.equal((await readPresets())[0].id, 'saved-preset')
  assert.deepEqual(await readSetting('preferences'), { reducedMotion: true, rewardSounds: true })
  const settings = await readSetting('tablice-schultego')
  assert.equal(settings?.boardSize, 6)
  assert.equal(settings?.boardCount, 1)
  assert.equal(settings?.showTimer, true)
  const stop = await readSetting('stop-signal')
  assert.equal(stop?.stopShare, 25)
  assert.equal(stop?.stopDelay, 250)
  assert.deepEqual(await readRankings(), [])

  const backup = parseBackup(JSON.stringify(await exportBackup(2)))
  await importBackup(backup, 2)
  assert.deepEqual(await readSessions(2), [old])
  assert.deepEqual(await readPresets(), [{ id: 'saved-preset', name: 'Stary zestaw', config: defaultMovementConfig }])
  assert.deepEqual(await readSetting('tablice-schultego'), settings)

  const result: TrainingSession = {
    id: 'one-board', module: 'tablice-schultego', completedAt: 2, elapsedMs: 12344.5, schulte: { size: 4, errors: 1 }, metrics: {},
  }
  const [first, duplicate] = await Promise.all([writeSession(result, 2), writeSession(result, 2)])
  assert.deepEqual(first, { position: 1, newRecord: false })
  assert.equal(duplicate, undefined)
  assert.equal((await readSessions(2)).filter((session) => session.id === result.id).length, 1)

  const reopened = await open(2)
  const stored = await withStores(reopened, ['rankings'], 'readonly', (tx) => tx.objectStore('rankings').get('schulte:4'))
  assert.deepEqual(stored.result.entries, [{ id: 'one-board', completedAt: 2, timeMs: 12340, errors: 1 }])
  await withStores(reopened, ['sessions'], 'readwrite', (tx) => tx.objectStore('sessions').delete(result.id))
  assert.equal((await readRankings())[0].entries[0].id, result.id)
  assert.equal(await writeSession(result, 2), undefined)
  assert.equal((await readRankings())[0].entries.length, 1)
  reopened.close()
})
