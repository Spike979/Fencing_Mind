import { Play } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { modules, type ModuleId } from '../modules/catalog'
import { BackLink, ErrorText, Modal } from './controls'

export function ModulePage({
  module, loading, savingError, validationError, onStart, children, previewOnly = true,
}: {
  module: ModuleId
  loading: boolean
  savingError: string
  validationError?: string
  onStart: () => string | void | Promise<string | void>
  children: ReactNode
  previewOnly?: boolean
}) {
  const { title, description, icon: Icon, accent } = modules[module]
  const [notice, setNotice] = useState(false)
  const [startError, setStartError] = useState('')
  const [showValidation, setShowValidation] = useState(false)
  const [starting, setStarting] = useState(false)

  return (
    <div className="config-page">
      <BackLink />
      <header className="module-heading" data-accent={accent}>
        <span className="module-icon"><Icon size={29} strokeWidth={1.7} aria-hidden="true" /></span>
        <div>
          <h1 id="page-title" tabIndex={-1}>{title}</h1>
          <p>{description}</p>
        </div>
      </header>
      {loading ? <p className="panel" role="status">Wczytywanie konfiguracji…</p> : (
        <form className="config-form" onSubmit={async (event) => {
          event.preventDefault()
          if (starting) return
          setStartError('')
          if (validationError) {
            setShowValidation(true)
            return
          }
          setShowValidation(false)
          setStarting(true)
          try {
            const error = await onStart()
            if (error) setStartError(error)
            else if (previewOnly) setNotice(true)
          } finally {
            setStarting(false)
          }
        }} onChange={() => setStartError('')}>
          {children}
          <ErrorText>{(showValidation && validationError) || startError || savingError}</ErrorText>
          <button className="primary-button start-button" type="submit" disabled={starting}>
            <Play size={19} fill="currentColor" aria-hidden="true" /> {starting ? 'Zapisywanie…' : 'Start'}
          </button>
        </form>
      )}
      {notice && (
        <Modal title="Konfiguracja zapisana" onClose={() => setNotice(false)}>
          <p>Trening będzie dostępny w kolejnym etapie aplikacji.</p>
          <button className="primary-button w-full" type="button" onClick={() => setNotice(false)}>Wróć do ustawień treningu</button>
        </Modal>
      )}
    </div>
  )
}
