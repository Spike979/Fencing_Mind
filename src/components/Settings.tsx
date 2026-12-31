import { NavigationSettings } from './AppNavigation'
import { navigationLayout } from '../navigation-layout'
import { ChevronDown, Download } from 'lucide-react'
import type { Settings as StoredSettings } from '../data/model'
import type { Pwa } from '../pwa'
import { BackLink, ErrorText, Toggle } from './controls'
import { BackupSettings } from './BackupSettings'
import { VersionSettings } from './PwaUpdate'

const offlineMessages: Record<Pwa['offline'], string> = {
  preparing: 'Przygotowywanie do pracy offline…',
  ready: 'Gotowa do pracy offline',
  unavailable: 'Tryb offline wymaga wersji produkcyjnej uruchomionej przez HTTPS lub localhost.',
  failed: 'Nie udało się przygotować trybu offline. Odśwież stronę po połączeniu z internetem.',
}

export function Settings({
  preferences, loading, error, save, pwa, onRestored,
}: {
  preferences: StoredSettings['preferences']
  loading: boolean
  error: string
  save: (value: StoredSettings['preferences']) => void
  pwa: Pwa
  onRestored: () => void
}) {
  return (
    <div className="config-page">
      <BackLink />
      <header className="page-heading"><h1 id="page-title" tabIndex={-1}>Ustawienia</h1></header>
      <div className="config-form">
        {!loading && <NavigationSettings shortcuts={navigationLayout(preferences.shortcuts)}
          onChange={(shortcuts) => save({ ...preferences, shortcuts })} />}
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
          <p className="offline-message" role="status">{offlineMessages[pwa.offline]}</p>
          <details className="install-details">
            <summary>Jak zainstalować aplikację? <ChevronDown size={18} aria-hidden="true" /></summary>
            <p><strong>iPhone</strong> · w Safari otwórz menu udostępniania i wybierz „Dodaj do ekranu początkowego”.</p>
            <p><strong>Android</strong> · w menu Chrome wybierz „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”.</p>
          </details>
        </section>
        <VersionSettings pwa={pwa} />
        <BackupSettings onRestored={onRestored} />
      </div>
    </div>
  )
}
