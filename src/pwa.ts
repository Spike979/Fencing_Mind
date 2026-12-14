import { useEffect, useState } from 'react'

export type OfflineStatus = 'preparing' | 'ready' | 'unavailable' | 'failed'

export function useOfflineStatus(): OfflineStatus {
  const supported = import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext
  const [status, setStatus] = useState<OfflineStatus>(supported ? 'preparing' : 'unavailable')

  useEffect(() => {
    if (!supported) return
    let active = true
    const workers = navigator.serviceWorker
    const scope = new URL(import.meta.env.BASE_URL, window.location.origin)
    const script = new URL('sw.js', scope)
    let installing: ServiceWorker | null = null
    let registration: ServiceWorkerRegistration | undefined

    function inspect() {
      if (!active) return
      if (workers.controller?.state === 'activated' && workers.controller.scriptURL === script.href) setStatus('ready')
      else if (installing?.state === 'redundant' && !registration?.active) setStatus('failed')
    }

    function watchInstall() {
      installing?.removeEventListener('statechange', inspect)
      installing = registration?.installing ?? null
      installing?.addEventListener('statechange', inspect)
      inspect()
    }

    workers.addEventListener('controllerchange', inspect)
    workers.register(script, { scope: scope.pathname }).then((result) => {
      if (!active) return
      registration = result
      result.addEventListener('updatefound', watchInstall)
      watchInstall()
      if (!result.installing && !result.waiting && !result.active) setStatus('failed')
    }).catch(() => {
      if (active) setStatus('failed')
    })

    return () => {
      active = false
      workers.removeEventListener('controllerchange', inspect)
      registration?.removeEventListener('updatefound', watchInstall)
      installing?.removeEventListener('statechange', inspect)
    }
  }, [supported])

  return status
}
