import { useEffect, useRef, useState } from 'react'
import { readSetting, writeSetting } from './db'
import { defaults, type Settings } from './model'

export function useSetting<K extends keyof Settings>(key: K) {
  const [value, setValue] = useState<Settings[K]>(defaults[key])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const revision = useRef(0)

  useEffect(() => {
    let active = true
    readSetting(key).then((stored) => {
      if (active && stored !== undefined) setValue(stored)
    }).catch(() => {
      if (active) setError('Nie udało się odczytać ustawień z tego urządzenia.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [key])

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

  return { value, loading, error, save }
}
