import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { readSetting, writeSetting } from './data/db'
import { isLanguageForm, type LanguageForm } from './language'

export const LanguageContext = createContext<LanguageForm | undefined>(undefined)

export function useLanguage() {
  const form = useContext(LanguageContext)
  if (!form) throw Error('Brak wybranej formy językowej.')
  return form
}

export function useLanguageSetting() {
  const [form, setForm] = useState<LanguageForm>()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const channel = useRef<BroadcastChannel | null>(null)
  const revision = useRef(0)

  async function load() {
    const current = ++revision.current
    try {
      const stored = await readSetting('language')
      if (current !== revision.current) return
      setForm(isLanguageForm(stored?.form) ? stored.form : undefined)
      setError('')
    } catch {
      if (current === revision.current) setError('Nie udało się odczytać formy językowej.')
    } finally {
      if (current === revision.current) setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('fm-language')
      channel.current.onmessage = () => void load()
    }
    return () => {
      revision.current++
      channel.current?.close()
      channel.current = null
    }
  }, [])

  async function choose(next: LanguageForm) {
    if (saving || next === form) return
    setSaving(true)
    try {
      await writeSetting('language', { form: next })
      revision.current++
      setForm(next)
      setError('')
      channel.current?.postMessage('changed')
    } catch {
      setError('Nie udało się zapisać wyboru na tym urządzeniu. Spróbuj ponownie.')
    } finally {
      setSaving(false)
    }
  }

  function restored() {
    void load()
    channel.current?.postMessage('changed')
  }

  return { form, loading, saving, error, choose, restored }
}
