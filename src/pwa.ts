import { useEffect, useRef, useState } from 'react'
import { createPwaUpdater, initialPwaState } from './pwa-update'
import { updateIsBlocked } from './update-protection'

export function usePwa() {
  const supported = import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext
  const [state, setState] = useState(() => initialPwaState(supported))
  const updater = useRef<ReturnType<typeof createPwaUpdater>>(undefined)

  useEffect(() => {
    if (!supported) return
    const service = createPwaUpdater({
      workers: navigator.serviceWorker,
      scope: new URL(import.meta.env.BASE_URL, window.location.origin),
      isOnline: () => navigator.onLine,
      isBlocked: () => updateIsBlocked(document),
      publish: setState,
      reload: () => window.location.reload(),
    })
    updater.current = service
    function onVisibilityChange() { service.visibility(document.visibilityState === 'visible') }
    function onPageHide() { service.visibility(false) }
    window.addEventListener('online', service.reconnect)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('pageshow', onVisibilityChange)
    document.addEventListener('visibilitychange', onVisibilityChange)
    onVisibilityChange()
    void service.check()
    return () => {
      updater.current = undefined
      window.removeEventListener('online', service.reconnect)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('pageshow', onVisibilityChange)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      service.dispose()
    }
  }, [supported])

  return {
    ...state,
    check: () => void updater.current?.check(true),
    apply: () => updater.current?.apply(),
    postpone: () => updater.current?.postpone(),
  }
}

export type Pwa = ReturnType<typeof usePwa>
