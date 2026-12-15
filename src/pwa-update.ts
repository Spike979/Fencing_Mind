export type OfflineStatus = 'preparing' | 'ready' | 'unavailable' | 'failed'
export type UpdateStatus = 'idle' | 'checking' | 'current' | 'offline' | 'check-failed' | 'install-failed' |
  'applying' | 'apply-failed' | 'blocked'

export interface PwaState {
  offline: OfflineStatus
  status: UpdateStatus
  available: boolean
  postponed: boolean
}

interface UpdateEnvironment {
  workers: Pick<ServiceWorkerContainer, 'controller' | 'getRegistration' | 'register' | 'addEventListener' | 'removeEventListener'>
  scope: URL
  isOnline: () => boolean
  isBlocked: () => boolean
  publish: (state: PwaState) => void
  reload: () => void
  now?: () => number
  timeoutMs?: number
}

const checkCooldownMs = 30_000
export const resumeAfterMs = 15 * 60_000

export function initialPwaState(supported: boolean): PwaState {
  return { offline: supported ? 'preparing' : 'unavailable', status: 'idle', available: false, postponed: false }
}

function waitForInstallation(worker: ServiceWorker, signal: AbortSignal, timeoutMs: number) {
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => finish(false), timeoutMs)
    function finish(success: boolean) {
      clearTimeout(timer)
      worker.removeEventListener('statechange', inspect)
      signal.removeEventListener('abort', abort)
      resolve(success)
    }
    function abort() { finish(false) }
    function inspect() {
      if (worker.state === 'redundant') finish(false)
      if (['installed', 'activating', 'activated'].includes(worker.state)) finish(true)
    }
    worker.addEventListener('statechange', inspect)
    signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) abort()
    else inspect()
  })
}

export function createPwaUpdater({
  workers, scope, isOnline, isBlocked, publish, reload, now = Date.now, timeoutMs = 30_000,
}: UpdateEnvironment) {
  const script = new URL('sw.js', scope).href
  const lifetime = new AbortController()
  let state = initialPwaState(true)
  let registration: ServiceWorkerRegistration | undefined
  let watching: ServiceWorker | null = null
  let offered: ServiceWorker | null = null
  let checking: Promise<void> | undefined
  let cancelActivation: (() => void) | undefined
  let applying: ServiceWorker | undefined
  let reloading = false
  let hiddenAt: number | undefined
  let lastCheck = -Infinity
  let nextCheck: ReturnType<typeof setTimeout> | undefined

  function controller() {
    const worker = workers.controller
    return worker?.scriptURL === script ? worker : null
  }
  let pageWorker = controller()

  function set(patch: Partial<PwaState>) {
    if (lifetime.signal.aborted) return
    state = { ...state, ...patch }
    publish(state)
  }

  function inspect() {
    const current = controller()
    if (!pageWorker && current) pageWorker = current
    const newerController = current !== pageWorker ? current : null
    const waiting = registration?.active ? registration.waiting : null
    const latest = waiting ?? newerController
    const patch: Partial<PwaState> = {}
    if (latest !== offered) {
      offered = latest
      patch.available = Boolean(latest)
      patch.postponed = false
      if (latest && state.status !== 'applying') patch.status = 'idle'
    }
    if (current?.state === 'activated') patch.offline = 'ready'
    else if (watching?.state === 'redundant' && !registration?.active) patch.offline = 'failed'
    if (Object.keys(patch).length) set(patch)
  }

  function watchInstall() {
    const worker = registration?.installing
    if (worker && worker !== watching) {
      watching?.removeEventListener('statechange', inspect)
      watching = worker
      worker.addEventListener('statechange', inspect)
    }
    inspect()
  }

  function controllerChanged() {
    inspect()
    activationProgress()
  }

  workers.addEventListener('controllerchange', controllerChanged)

  async function connect() {
    if (registration) return false
    const found = await workers.getRegistration(scope.href)
    if (lifetime.signal.aborted) return false
    const existing = found?.scope === scope.href ? found : undefined
    const next = existing ?? (isOnline()
      ? await workers.register(script, { scope: scope.pathname, updateViaCache: 'none' }) : undefined)
    if (lifetime.signal.aborted || !next) return false
    registration = next
    next.addEventListener('updatefound', watchInstall)
    watchInstall()
    return !existing
  }

  function reportCheck(status: UpdateStatus) {
    if (!applying && !reloading) set({ status: offered ? 'idle' : status })
  }

  async function runCheck() {
    try {
      const registered = await connect()
      if (lifetime.signal.aborted) return
      inspect()
      if (!isOnline()) {
        reportCheck('offline')
        return
      }
      if (!registration) throw new Error('Missing service worker registration')
      const prior = watching
      let candidate = registration.installing
      if (!registered && !candidate) await registration.update()
      candidate ??= registration.installing ?? (watching !== prior || registered ? watching : null)
      if (candidate && !await waitForInstallation(candidate, lifetime.signal, timeoutMs)) {
        inspect()
        reportCheck(isOnline() ? 'install-failed' : 'offline')
        return
      }
      inspect()
      reportCheck(isOnline() ? 'current' : 'offline')
    } catch {
      inspect()
      if (!registration && isOnline()) set({ offline: 'failed' })
      reportCheck(isOnline() ? 'check-failed' : 'offline')
    }
  }

  function check(manual = false) {
    if (lifetime.signal.aborted || applying || reloading) return Promise.resolve()
    if (manual) set({ postponed: false })
    if (checking) return checking
    clearTimeout(nextCheck)
    if (isOnline()) lastCheck = now()
    set({ status: 'checking' })
    checking = runCheck().finally(() => { checking = undefined })
    return checking
  }

  function reconnect() {
    if (lifetime.signal.aborted || !isOnline()) return
    clearTimeout(nextCheck)
    const delay = Math.max(0, lastCheck + checkCooldownMs - now())
    if (delay === 0) void check()
    else nextCheck = setTimeout(() => { void check() }, delay)
  }

  function visibility(visible: boolean) {
    if (!visible) hiddenAt ??= now()
    else if (hiddenAt !== undefined) {
      const away = now() - hiddenAt
      hiddenAt = undefined
      if (away >= resumeAfterMs) reconnect()
    }
  }

  function endActivation(status: UpdateStatus) {
    cancelActivation?.()
    cancelActivation = undefined
    applying = undefined
    set({ status })
  }

  function activationProgress() {
    if (!applying || reloading) return
    if (applying.state === 'redundant') {
      endActivation('apply-failed')
      return
    }
    if (controller() !== applying || applying.state !== 'activated') return
    if (isBlocked()) {
      endActivation('blocked')
      return
    }
    reloading = true
    cancelActivation?.()
    reload()
  }

  function apply() {
    if (lifetime.signal.aborted || applying || reloading) return
    inspect()
    const target = offered
    if (!target || target.state === 'redundant') {
      set({ status: 'apply-failed' })
      return
    }
    if (isBlocked()) {
      set({ status: 'blocked' })
      return
    }
    applying = target
    set({ status: 'applying' })
    const timer = setTimeout(() => endActivation('apply-failed'), timeoutMs)
    function onActivationState() {
      inspect()
      activationProgress()
    }
    target.addEventListener('statechange', onActivationState)
    cancelActivation = () => {
      clearTimeout(timer)
      target.removeEventListener('statechange', onActivationState)
    }
    if (target === controller()) {
      activationProgress()
      return
    }
    try {
      target.postMessage({ type: 'FENCING_MIND_ACTIVATE_UPDATE' })
    } catch {
      endActivation('apply-failed')
    }
  }

  function postpone() {
    if (!applying) set({ postponed: Boolean(offered), status: 'idle' })
  }

  function dispose() {
    lifetime.abort()
    clearTimeout(nextCheck)
    cancelActivation?.()
    workers.removeEventListener('controllerchange', controllerChanged)
    registration?.removeEventListener('updatefound', watchInstall)
    watching?.removeEventListener('statechange', inspect)
  }

  return { check, reconnect, visibility, apply, postpone, dispose }
}
