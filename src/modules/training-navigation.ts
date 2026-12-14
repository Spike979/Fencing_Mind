type ExitRequest = { kind: 'back' } | { kind: 'link' | 'hash'; url: string }

interface NavigationPort {
  atGuard: () => boolean
  back: (then?: () => void) => void
  forward: () => void
  restore: () => void
  navigate: (url: string) => void
  applyCurrent: () => void
  unbind: () => void
}

export function createTrainingNavigation(port: NavigationPort) {
  let active = true
  let request: ExitRequest | undefined
  let listener: (() => void) | undefined

  function ask(next: ExitRequest) {
    if (!active) return
    const alreadyPending = request !== undefined
    request = next
    if (!alreadyPending) listener?.()
  }

  function release(leave: boolean) {
    if (!active) return
    active = false
    port.unbind()

    if (leave && request?.kind === 'hash') {
      port.applyCurrent()
    } else if (leave && request?.kind === 'back') {
      if (port.atGuard()) port.back(() => port.back())
      else port.back()
    } else {
      const link = leave && request?.kind === 'link' ? request.url : undefined
      if (port.atGuard()) port.back(link ? () => port.navigate(link) : undefined)
      else if (link) port.navigate(link)
    }
  }

  return {
    isActive: () => active,
    ask,
    subscribe(handler: () => void) {
      listener = handler
      if (request) handler()
      return () => { if (listener === handler) listener = undefined }
    },
    cancel() {
      if (!active) return
      const pending = request
      request = undefined
      if (pending?.kind === 'back' && !port.atGuard()) port.forward()
      if (pending?.kind === 'hash') port.restore()
    },
    leave: () => release(true),
    finish: () => release(false),
  }
}

export type TrainingNavigation = ReturnType<typeof createTrainingNavigation>
let activeRoute: { url: string; navigation: TrainingNavigation } | undefined

export function holdTrainingRoute(url: string) {
  if (!activeRoute || activeRoute.url === url) return false
  activeRoute.navigation.ask({ kind: 'hash', url })
  return true
}

export function guardTrainingRoute(id: string) {
  const url = window.location.href
  const marker = { stopTraining: id }
  window.history.pushState(marker, '', url)
  const guardHistoryLength = window.history.length
  const atGuard = () => window.history.state?.stopTraining === id
  const navigation = createTrainingNavigation({
    atGuard,
    back(then) {
      if (then) window.addEventListener('popstate', then, { once: true })
      window.history.back()
    },
    forward: () => window.history.forward(),
    restore() {
      const newEntries = window.history.length - guardHistoryLength
      if (newEntries > 0) window.history.go(-newEntries)
      else window.history.replaceState(marker, '', url)
    },
    navigate: (destination) => { window.location.href = destination },
    applyCurrent: () => window.dispatchEvent(new Event('hashchange')),
    unbind: () => {
      activeRoute = undefined
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('click', onLink, true)
    },
  })

  function onPop() {
    // The first Back reaches the original entry for this same route. A different hash is handled by App.
    if (window.location.href === url && !atGuard()) navigation.ask({ kind: 'back' })
  }

  function onLink(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
    if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return
    const destination = new URL(anchor.href)
    const current = new URL(url)
    if (destination.origin !== current.origin || destination.pathname !== current.pathname ||
        destination.search !== current.search || destination.hash === current.hash) return
    event.preventDefault()
    navigation.ask({ kind: 'link', url: destination.href })
  }

  activeRoute = { url, navigation }
  window.addEventListener('popstate', onPop)
  document.addEventListener('click', onLink, true)
  return navigation
}
