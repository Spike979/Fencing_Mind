import { withMovementDefaults, type MovementPreset, type StoredMovementConfig } from '../modules/movement-model.ts'
import { normalizeStopDelay, normalizeStopShare } from '../modules/reaction-model.ts'
import { insertRankingEntry, rankCandidate, rankingKey, type RankingBucket, type RankingPlacement } from '../modules/ranking-model.ts'
import { protectUpdate } from '../update-protection.ts'
import { backupFormat, backupVersion, validateBackup, type BackupV1 } from './backup.ts'
import { hasSessionHistory, isExpiredSession } from './history.ts'
import { defaults, type Settings, type TrainingSession } from './model.ts'
import { defaultCopy, validateWarmup, type WarmupCopy } from '../modules/warmup-plan.ts'

const storeNames = ['settings', 'presets', 'sessions', 'rankings'] as const
type StoreName = typeof storeNames[number]
let connection: Promise<IDBDatabase> | undefined
const warmupKey = 'warmup.v1'

export async function readWarmup(): Promise<WarmupCopy> {
  const value = await transaction<unknown>('settings', 'readonly', store => store.get(warmupKey))
  return value === undefined ? defaultCopy() : validateWarmup(value,'read')
}
const changedMessage='Plan się zmienił w innej karcie. Otwórz go ponownie.'
export function writeWarmup(input: unknown,expected?:WarmupCopy,restore=false) {
  const copy = validateWarmup(structuredClone(input),restore?undefined:expected)
  const snapshot=JSON.stringify(expected)
  return protectUpdate(async()=>{
    const db=await openDatabase()
    return new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('settings','readwrite')
      const store=tx.objectStore('settings')
      const read=store.get(warmupKey)
      tx.oncomplete=()=>resolve()
      tx.onabort=()=>reject(tx.error??Error(changedMessage))
      read.onsuccess=()=>{
        if(expected&&JSON.stringify(read.result??defaultCopy())!==snapshot){tx.abort();return}
        store.put(copy,warmupKey)
      }
    })
  })
}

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

function transaction<T>(
  name: StoreName,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  async function execute() {
    const database = await openDatabase()
    return new Promise<T>((resolve, reject) => {
      const operation = database.transaction(name, mode)
      const request = run(operation.objectStore(name))
      operation.oncomplete = () => resolve(request.result)
      operation.onabort = () => reject(operation.error ?? request.error)
    })
  }
  return mode === 'readwrite' ? protectUpdate(execute) : execute()
}

export function readSetting<K extends keyof Settings>(key: K): Promise<Settings[K] | undefined> {
  return transaction<Settings[K] | undefined>('settings', 'readonly', (store) => store.get(key))
    .then((stored) => stored === undefined ? undefined : withSettingDefaults(key, stored))
}

function withSettingDefaults<K extends keyof Settings>(key: K, stored: Settings[K]): Settings[K] {
  const options = { ...defaults[key], ...stored }
  if (key === 'stop-signal' && 'stopDelay' in options && 'stopShare' in options) {
    return { ...options, stopDelay: normalizeStopDelay(options.stopDelay), stopShare: normalizeStopShare(options.stopShare) }
  }
  return options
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

async function maintainHistory(now: number, collect?: (session: TrainingSession) => void) {
  const database = await openDatabase()
  return new Promise<number>((resolve, reject) => {
    const operation = database.transaction('sessions', 'readwrite')
    const request = operation.objectStore('sessions').openCursor()
    let removed = 0
    request.onsuccess = () => {
      const cursor = request.result
      if (!cursor) return
      const session: TrainingSession = cursor.value
      if (hasSessionHistory(session)) {
        if (isExpiredSession(session, now)) {
          cursor.delete()
          removed += 1
        } else collect?.(session)
      }
      cursor.continue()
    }
    operation.oncomplete = () => resolve(removed)
    operation.onabort = () => reject(operation.error)
  })
}

export function pruneHistory(now = Date.now()) {
  return maintainHistory(now)
}

export async function readSessions(now = Date.now()) {
  const sessions: TrainingSession[] = []
  await maintainHistory(now, (session) => sessions.push(session))
  return sessions.sort((left, right) => right.completedAt - left.completedAt)
}

export function readRankings(): Promise<RankingBucket[]> {
  return transaction('rankings', 'readonly', (store) => store.getAll())
}

export async function writeSession(session: TrainingSession, now = Date.now()): Promise<RankingPlacement | undefined> {
  if (!hasSessionHistory(session)) return
  const keepHistory = !isExpiredSession(session, now)
  const candidate = rankCandidate(session)
  if (!candidate) {
    if (keepHistory) await transaction('sessions', 'readwrite', (store) => store.put(session))
    return
  }

  return protectUpdate(() => writeRankedSession(session, candidate, keepHistory))
}

async function writeRankedSession(
  session: TrainingSession,
  candidate: NonNullable<ReturnType<typeof rankCandidate>>,
  keepHistory: boolean,
) {
  const database = await openDatabase()
  const key = rankingKey(candidate.group)
  return new Promise<RankingPlacement | undefined>((resolve, reject) => {
    const operation = database.transaction(['sessions', 'rankings'], 'readwrite')
    const sessions = operation.objectStore('sessions')
    const rankings = operation.objectStore('rankings')
    let placement: RankingPlacement | undefined

    const existing = sessions.getKey(session.id)
    existing.onsuccess = () => {
      if (existing.result !== undefined) return
      if (keepHistory) sessions.add(session)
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

export async function exportBackup(now = Date.now()): Promise<BackupV1> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const operation = database.transaction(storeNames, 'readonly')
    const settings = operation.objectStore('settings')
    const settingKeys = settings.getAllKeys()
    const settingValues = settings.getAll()
    const presets = operation.objectStore('presets').getAll()
    const sessions = operation.objectStore('sessions').getAll()
    const rankings = operation.objectStore('rankings').getAll()

    operation.oncomplete = () => {
      try {
        const warmupIndex = settingKeys.result.indexOf(warmupKey)
        const warmup = warmupIndex < 0 ? undefined : validateWarmup(settingValues.result[warmupIndex],'read')
        const savedSettings = Object.fromEntries(settingKeys.result.flatMap((key, index) => {
          if (key === warmupKey) return []
          if (typeof key !== 'string' || !Object.hasOwn(defaults, key)) {
            throw new Error('Znaleziono ustawienie w nieobsługiwanym formacie.')
          }
          const value = settingValues.result[index]
          if (value === null || typeof value !== 'object' || Array.isArray(value)) {
            throw new Error('Znaleziono ustawienie w nieobsługiwanym formacie.')
          }
          return [[key, withSettingDefaults(key as keyof Settings, value)]]
        }))
        const records: TrainingSession[] = sessions.result
        resolve(validateBackup({
          format: backupFormat, version: backupVersion, exportedAt: new Date(now).toISOString(),
          data: {
            settings: savedSettings, presets: presets.result, rankings: rankings.result, ...(warmup ? { warmup } : {}),
            sessions: records.filter((session) => hasSessionHistory(session) && !isExpiredSession(session, now)),
            archivedSessions: records.filter((session) => !hasSessionHistory(session)),
          },
        },true))
      } catch (error) {
        reject(error)
      }
    }
    operation.onabort = () => reject(operation.error)
  })
}

export function importBackup(input: unknown, now = Date.now(),expected?:WarmupCopy) {
  return protectUpdate(() => restoreBackup(input, now,expected))
}

async function restoreBackup(input: unknown, now: number,expected?:WarmupCopy) {
  const { data } = validateBackup(structuredClone(input))
  const database = await openDatabase()
  return new Promise<void>((resolve, reject) => {
    const operation = database.transaction(storeNames, 'readwrite')
    operation.oncomplete = () => resolve()
    operation.onabort = () => reject(operation.error)
    try {
      const settings = operation.objectStore('settings')
      const presets = operation.objectStore('presets')
      const sessions = operation.objectStore('sessions')
      const rankings = operation.objectStore('rankings')

      for (const name of storeNames) if (name !== 'settings') operation.objectStore(name).clear()
      if(data.warmup&&expected){
        const read=settings.get(warmupKey)
        read.onsuccess=()=>{if(JSON.stringify(read.result??defaultCopy())!==JSON.stringify(expected))operation.abort()}
      }
      // A pre-LANG backup carries no decision about the local language form.
      for (const key of Object.keys(defaults)) {
        if (key !== 'language' || data.settings.language) settings.delete(key)
      }
      if (data.warmup) settings.put(data.warmup, warmupKey)
      for (const [key, value] of Object.entries(data.settings)) settings.add(value, key)
      for (const preset of data.presets) presets.add(preset)
      for (const session of data.sessions) {
        if (!isExpiredSession(session, now)) sessions.add(session)
      }
      for (const session of data.archivedSessions) sessions.add(session)
      for (const ranking of data.rankings) rankings.add(ranking)
    } catch (error) {
      operation.abort()
      reject(error)
    }
  })
}
