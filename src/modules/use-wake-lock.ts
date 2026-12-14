import { useEffect, useState } from 'react'

export function useWakeLock(active: boolean) {
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    if (!active) return
    let disposed = false
    let pending = false
    let lock: WakeLockSentinel | undefined

    async function acquire() {
      if (disposed || pending || document.visibilityState !== 'visible' || (lock && !lock.released)) return
      if (!navigator.wakeLock) {
        setUnavailable(true)
        return
      }
      pending = true
      try {
        const acquired = await navigator.wakeLock.request('screen')
        if (disposed || document.visibilityState !== 'visible') {
          await acquired.release()
          return
        }
        lock = acquired
        setUnavailable(acquired.released)
        acquired.addEventListener('release', () => {
          if (!disposed && document.visibilityState === 'visible') setUnavailable(true)
        }, { once: true })
      } catch {
        if (!disposed && document.visibilityState === 'visible') setUnavailable(true)
      } finally {
        pending = false
      }
    }

    document.addEventListener('visibilitychange', acquire)
    void acquire()
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', acquire)
      if (lock && !lock.released) void lock.release().catch(() => undefined)
    }
  }, [active])

  return active && unavailable
}
