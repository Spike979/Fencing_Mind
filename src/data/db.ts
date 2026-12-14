import { withMovementDefaults, type MovementPreset, type StoredMovementConfig } from '../modules/movement-model.ts'
import { normalizeStopDelay, type StopSignalConfig } from '../modules/reaction-model.ts'
import { insertRankingEntry, rankCandidate, rankingKey, type RankingBucket, type RankingPlacement } from '../modules/ranking-model.ts'
import { defaults, type Settings, type TrainingSession } from './model.ts'

type StoreName = 'settings' | 'presets' | 'sessions' | 'rankings'
let connection: Promise<IDBDatabase> | undefined

export function createRecordId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), (word) => word.toString(16).padStart(8, '0')).join('')
}

function openDatabase() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('fencing-mind', 2)

    request.onupgradeneeded = (event) => {
      if (event.oldVersion === 0) {
        request.result.createObjectStore('settings')
        request.result.createObjectStore('presets', { keyPath: 'id' })
        request.result.createObjectStore('sessions', { keyPath: 'id' })
      }
      request.result.createObjectStore('rankings', { keyPath: 'key' })
    }

    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => {
        database.close()
        connection = undefined
      }
      database.onclose = () => { connection = undefined }
      resolve(database)
    }
    request.onerror = () => reject(request.error)
  }).catch((error: unknown) => {
    connection = undefined
    throw error
  })

  return connection
}

async function transaction<T>(
  name: StoreName,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const operation = database.transaction(name, mode)
    const request = run(operation.objectStore(name))
    operation.oncomplete = () => resolve(request.result)
    operation.onabort = () => reject(operation.error ?? request.error)
  })
}

export function readSetting<K extends keyof Settings>(key: K): Promise<Settings[K] | undefined> {
  return transaction<Settings[K] | undefined>('settings', 'readonly', (store) => store.get(key)).then((stored) => {
    if (key === 'reakcje-ruchowe' && stored !== undefined) {
      return withMovementDefaults(stored as StoredMovementConfig) as Settings[K]
    }
    if (key === 'stop-signal' && stored !== undefined) {
      const options = { ...defaults[key], ...(stored as StopSignalConfig) }
      return { ...options, stopDelay: normalizeStopDelay(options.stopDelay) } as Settings[K]
    }
    if ((key === 'go-no-go' || key === 'tablice-schultego' || key === 'preferences') && stored !== undefined) {
      return { ...defaults[key], ...stored }
    }
    return stored
  })
}

export function writeSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  return transaction('settings', 'readwrite', (store) => store.put(value, key))
}

export async function readPresets(): Promise<MovementPreset[]> {
  const presets: Array<Omit<MovementPreset, 'config'> & { config: StoredMovementConfig }> =
    await transaction('presets', 'readonly', (store) => store.getAll())
  return presets.map((preset) => ({ ...preset, config: withMovementDefaults(preset.config) }))
}

export function writePreset(preset: MovementPreset) {
  return transaction('presets', 'readwrite', (store) => store.put(preset))
}

export function deletePreset(id: string) {
  return transaction('presets', 'readwrite', (store) => store.delete(id))
}

export async function readSessions(): Promise<TrainingSession[]> {
  const sessions: TrainingSession[] = await transaction('sessions', 'readonly', (store) => store.getAll())
  return sessions.sort((left, right) => right.completedAt - left.completedAt)
}

export function readRankings(): Promise<RankingBucket[]> {
  return transaction('rankings', 'readonly', (store) => store.getAll())
}

export async function writeSession(session: TrainingSession): Promise<RankingPlacement | undefined> {
  const candidate = rankCandidate(session)
  if (!candidate) {
    await transaction('sessions', 'readwrite', (store) => store.put(session))
    return
  }

  const database = await openDatabase()
  const key = rankingKey(candidate.group)
  return new Promise((resolve, reject) => {
    const operation = database.transaction(['sessions', 'rankings'], 'readwrite')
    const sessions = operation.objectStore('sessions')
    const rankings = operation.objectStore('rankings')
    let placement: RankingPlacement | undefined

    const existing = sessions.getKey(session.id)
    existing.onsuccess = () => {
      if (existing.result !== undefined) return
      sessions.add(session)
      const current: IDBRequest<RankingBucket | undefined> = rankings.get(key)
      current.onsuccess = () => {
        const updated = insertRankingEntry(current.result?.entries ?? [], candidate.entry)
        if (!updated) return
        rankings.put({ key, group: candidate.group, entries: updated.entries })
        placement = updated.placement
      }
    }

    operation.oncomplete = () => resolve(placement)
    operation.onabort = () => reject(operation.error)
  })
}
