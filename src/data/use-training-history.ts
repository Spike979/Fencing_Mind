import { useEffect, useState } from 'react'
import { readSessions } from './db'
import { watchHistoryRefresh } from './history'
import type { TrainingSession } from './model'

export function useTrainingHistory() {
  const [sessions, setSessions] = useState<TrainingSession[]>()
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const stop = watchHistoryRefresh(() => {
      readSessions().then((items) => {
        if (active) {
          setSessions(items)
          setError('')
        }
      }).catch(() => {
        if (active) setError('Nie udało się odczytać historii treningów.')
      })
    })
    return () => { active = false; stop() }
  }, [])

  return { sessions, error }
}
