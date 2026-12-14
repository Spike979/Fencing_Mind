import { ChevronDown, Download, ShieldCheck } from 'lucide-react'
import type { Settings as StoredSettings } from '../data/model'
import type { OfflineStatus } from '../pwa'
import { BackLink, ErrorText, Toggle } from './controls'

const offlineMessages: Record<OfflineStatus, string> = {
  preparing: 'Przygotowywanie do pracy offline…',
  ready: 'Gotowa do pracy offline',
  unavailable: 'Tryb offline wymaga wersji produkcyjnej uruchomionej przez HTTPS lub localhost.',
  failed: 'Nie udało się przygotować trybu offline. Odśwież stronę po połączeniu z internetem.',
}

export function Settings({
  preferences, loading, error, save, offline,
}: {
  preferences: StoredSettings['preferences']
  loading: boolean
  error: string
  save: (value: StoredSettings['preferences']) => void
  offline: OfflineStatus
}) {
  return (
    <div className="config-page">
      <BackLink />
      <header className="page-heading"><h1 id="page-title" tabIndex={-1}>Ustawienia</h1></header>
      <div className="config-form">
        <section className="panel" aria-labelledby="accessibility-title">
          <h2 id="accessibility-title">Dostępność</h2>
          {loading ? <p role="status">Wczytywanie ustawień…</p> : (
            <Toggle label="Ogranicz animacje" checked={preferences.reducedMotion}
              onChange={(reducedMotion) => save({ ...preferences, reducedMotion })} />
          )}
          <ErrorText>{error}</ErrorText>
        </section>
        <section className="panel" aria-labelledby="award-sound-title">
          <h2 id="award-sound-title">Nagrody</h2>
          {!loading && (
            <Toggle label="Dźwięki nagród" checked={preferences.rewardSounds}
              onChange={(rewardSounds) => save({ ...preferences, rewardSounds })} />
          )}
        </section>
        <section className="panel" aria-labelledby="offline-title">
          <h2 id="offline-title" className="flex items-center gap-2"><Download size={20} aria-hidden="true" /> Instalacja i tryb offline</h2>
          <p className="offline-message" role="status">{offlineMessages[offline]}</p>
          <details className="install-details">
            <summary>Jak zainstalować aplikację? <ChevronDown size={18} aria-hidden="true" /></summary>
            <p><strong>iPhone</strong> · w Safari otwórz menu udostępniania i wybierz „Dodaj do ekranu początkowego”.</p>
            <p><strong>Android</strong> · w menu Chrome wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.</p>
          </details>
        </section>
        <section className="panel" aria-labelledby="storage-title">
          <h2 id="storage-title" className="flex items-center gap-2"><ShieldCheck size={20} aria-hidden="true" /> Dane na urządzeniu</h2>
          <p>Ustawienia, zestawy i historia są przechowywane lokalnie na tym urządzeniu.</p>
        </section>
      </div>
    </div>
  )
}
