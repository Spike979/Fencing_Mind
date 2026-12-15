import { useEffect, useRef, useState } from 'react'
import { readSetting, writeSetting } from './db'
import { defaults, type Settings } from './model'

export function useSetting<K extends keyof Settings>(key: K) {
  const [value, setValue] = useState<Settings[K]>(defaults[key])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [loadVersion, setLoadVersion] = useState(0)
  const revision = useRef(0)

  useEffect(() => {
    let active = true
    readSetting(key).then((stored) => {
      if (active) {
        setValue(stored ?? defaults[key])
        setError('')
      }
    }).catch(() => {
      if (active) setError('Nie udało się odczytać ustawień z tego urządzenia.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [key, loadVersion])

  function reload() {
    setLoading(true)
    setLoadVersion((version) => version + 1)
  }

  async function save(next: Settings[K]) {
    const write = ++revision.current
    setValue(next)
    try {
      await writeSetting(key, next)
      if (write === revision.current) setError('')
      return true
    } catch {
      if (write === revision.current) setError('Nie udało się zapisać ustawień na tym urządzeniu.')
      return false
    }
  }

  return { value, loading, error, save, reload }
}
