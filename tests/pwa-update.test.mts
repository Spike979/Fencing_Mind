import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPwaUpdater, initialPwaState, resumeAfterMs } from '../src/pwa-update.ts'
import { protectUpdate, updateIsBlocked } from '../src/update-protection.ts'

const scope = new URL('https://example.test/Fencing_Mind/')

class Worker extends EventTarget {
  scriptURL = new URL('sw.js', scope).href
  state: ServiceWorkerState
  messages: unknown[] = []

  constructor(state: ServiceWorkerState) {
    super()
    this.state = state
  }

  change(state: ServiceWorkerState) {
    this.state = state
    this.dispatchEvent(new Event('statechange'))
  }

  postMessage(message: unknown) {
    this.messages.push(message)
  }
}

class Registration extends EventTarget {
  scope = scope.href
  active = new Worker('activated')
  installing: Worker | null = null
  waiting: Worker | null = null
  checks = 0
  networkError = false
  install?: () => void

  async update() {
    this.checks += 1
    if (this.networkError) throw new Error('network')
    this.install?.()
    return this
  }

  startInstall(worker: Worker) {
    this.installing = worker
    this.dispatchEvent(new Event('updatefound'))
  }

  completeInstall(worker: Worker, success = true) {
    this.installing = null
    if (success) this.waiting = worker
    worker.change(success ? 'installed' : 'redundant')
  }
}

function fixture() {
  const registration = new Registration()
  const workers = Object.assign(new EventTarget(), {
    controller: registration.active,
    getRegistration: async () => registration,
    register: async () => { throw new Error('Should reuse registration') },
  })
  let state = initialPwaState(true)
  let online = true
  let blocked = false
  let clock = 0
  let reloads = 0
  const updater = createPwaUpdater({
    workers: workers as unknown as ServiceWorkerContainer, scope,
    publish: (next) => { state = next },
    isOnline: () => online,
    isBlocked: () => blocked,
    now: () => clock,
    timeoutMs: 30,
    reload: () => { reloads += 1 },
  })
  return {
    updater, registration, workers,
    get state() { return state },
    get reloads() { return reloads },
    offline() { online = false },
    online() { online = true },
    time(elapsed: number) { clock += elapsed },
    block(next: boolean) { blocked = next },
    install() {
      const worker = new Worker('installing')
      registration.startInstall(worker)
      registration.completeInstall(worker)
      return worker
    },
    controllerChange(worker: Worker) {
      workers.controller = worker
      workers.dispatchEvent(new Event('controllerchange'))
    },
  }
}

test('sprawdzanie czeka na ukończenie precache i pokazuje pobraną wersję', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  const worker = new Worker('installing')
  const started = Promise.withResolvers<void>()
  f.registration.install = () => {
    f.registration.startInstall(worker)
    started.resolve()
  }
  const check = f.updater.check(true)
  await started.promise
  assert.equal(f.state.status, 'checking')
  assert.equal(f.state.available, false)
  f.registration.completeInstall(worker)
  await check
  assert.equal(f.state.available, true)
  assert.equal(f.reloads, 0)
})

test('aktualna wersja jest potwierdzana tylko po udanym sprawdzeniu online', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  await f.updater.check(true)
  assert.equal(f.state.status, 'current')
  assert.equal(f.state.offline, 'ready')
  f.offline()
  await f.updater.check(true)
  assert.equal(f.state.status, 'offline')
  assert.equal(f.registration.checks, 1)
  f.online()
  f.registration.networkError = true
  await f.updater.check(true)
  assert.equal(f.state.status, 'check-failed')
  assert.equal(f.state.offline, 'ready')
})

test('Później odkłada tę samą wersję, a ręczne sprawdzenie znów pokazuje pobraną aktualizację', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  await f.updater.check()
  const worker = f.install()
  f.updater.postpone()
  assert.equal(f.state.postponed, true)
  await f.updater.check()
  assert.equal(f.state.postponed, true)
  f.offline()
  await f.updater.check(true)
  assert.equal(f.state.postponed, false)
  assert.equal(f.state.available, true)
  assert.deepEqual(worker.messages, [])
})

test('sprawdzanie po odłożeniu nadal wykrywa nowszy build i pokazuje jego komunikat', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  await f.updater.check()
  const previous = f.install()
  f.updater.postpone()
  const newer = new Worker('installing')
  f.registration.install = () => {
    f.registration.startInstall(newer)
    previous.change('redundant')
    f.registration.completeInstall(newer)
  }
  await f.updater.check()
  assert.equal(f.registration.checks, 2)
  assert.equal(f.state.available, true)
  assert.equal(f.state.postponed, false)
  assert.deepEqual(previous.messages, [])
})

test('trening blokuje aktualizację, a po jego zakończeniu wersja aktywuje się offline i przeładowuje raz', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  await f.updater.check()
  const worker = f.install()
  f.block(true)
  f.updater.apply()
  assert.equal(f.state.status, 'blocked')
  assert.deepEqual(worker.messages, [])
  f.block(false)
  f.offline()
  f.updater.apply()
  const { registration } = f
  registration.waiting = null
  registration.active = worker
  worker.change('activating')
  f.controllerChange(worker)
  assert.equal(f.reloads, 0)
  worker.change('activated')
  f.controllerChange(worker)
  f.updater.apply()
  assert.equal(f.reloads, 1)
  assert.deepEqual(worker.messages, [{ type: 'FENCING_MIND_ACTIVATE_UPDATE' }])
})

test('operacja rozpoczęta w trakcie aktywacji powstrzymuje przeładowanie do kolejnego potwierdzenia', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  await f.updater.check()
  const worker = f.install()
  f.updater.apply()
  f.block(true)
  f.registration.waiting = null
  worker.change('activated')
  f.controllerChange(worker)
  assert.equal(f.state.status, 'blocked')
  assert.equal(f.reloads, 0)
  f.block(false)
  f.updater.apply()
  assert.equal(f.reloads, 1)
})

test('zmiana Workera z innej karty i pierwsze przejęcie kontroli nie przeładowują strony', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  const next = new Worker('activated')
  f.controllerChange(next)
  assert.equal(f.state.available, true)
  assert.equal(f.reloads, 0)
  f.updater.postpone()
  f.controllerChange(next)
  assert.equal(f.state.postponed, true)
  assert.equal(f.reloads, 0)

  const initiallyUncontrolled = Object.assign(new EventTarget(), { controller: null as Worker | null })
  let reloads = 0
  let state = initialPwaState(true)
  const updater = createPwaUpdater({
    scope, workers: initiallyUncontrolled as unknown as ServiceWorkerContainer, isOnline: () => true,
    isBlocked: () => false, publish: (next) => { state = next }, reload: () => { reloads += 1 },
  })
  t.after(updater.dispose)
  initiallyUncontrolled.controller = next
  initiallyUncontrolled.dispatchEvent(new Event('controllerchange'))
  assert.equal(state.available, false)
  assert.equal(state.offline, 'ready')
  assert.equal(reloads, 0)
})

test('odzyskanie sieci i długi powrót uruchamiają sprawdzenie, krótki powrót pozostaje bez żądania', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  f.offline()
  await f.updater.check()
  assert.equal(f.registration.checks, 0)
  f.online()
  f.updater.reconnect()
  await f.updater.check()
  assert.equal(f.registration.checks, 1)
  f.updater.visibility(false)
  f.time(1000)
  f.updater.visibility(true)
  assert.equal(f.registration.checks, 1)
  f.updater.visibility(false)
  f.time(resumeAfterMs)
  f.updater.visibility(true)
  await f.updater.check()
  assert.equal(f.registration.checks, 2)
})

test('błąd pobierania zasobu i limit czasu aktywacji pozostawiają bieżącą wersję', async (t) => {
  const f = fixture()
  t.after(f.updater.dispose)
  f.registration.install = () => {
    const worker = new Worker('installing')
    f.registration.startInstall(worker)
    f.registration.completeInstall(worker, false)
  }
  await f.updater.check()
  assert.equal(f.state.status, 'install-failed')
  assert.equal(f.state.offline, 'ready')
  f.install()
  f.updater.apply()
  await new Promise((resolve) => setTimeout(resolve, 45))
  assert.equal(f.state.status, 'apply-failed')
  assert.equal(f.state.available, true)
  assert.equal(f.reloads, 0)
})

test('trwające zapisy blokują przeładowanie do rozliczenia również przy błędzie', async () => {
  const document = { querySelector: () => null }
  const result = Promise.withResolvers<void>()
  assert.equal(updateIsBlocked(document), false)
  const write = protectUpdate(() => result.promise)
  assert.equal(updateIsBlocked(document), true)
  result.reject(new Error('write aborted'))
  await assert.rejects(write, /write aborted/)
  assert.equal(updateIsBlocked(document), false)
})
