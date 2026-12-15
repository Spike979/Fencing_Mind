import { RefreshCw } from 'lucide-react'
import { version } from '../../package.json'
import type { Pwa } from '../pwa'
import { ErrorText } from './controls'

export function UpdateBanner({ pwa }: { pwa: Pwa }) {
  const { available, postponed, status } = pwa
  const applying = status === 'applying'
  if ((!available || postponed) && !applying && status !== 'apply-failed') return null

  return (
    <section className="panel pwa-update" aria-labelledby="pwa-update-title">
      <h2 id="pwa-update-title"><RefreshCw size={18} aria-hidden="true" />
        {available ? 'Dostępna aktualizacja Fencing Mind' : 'Aktualizacja Fencing Mind'}
      </h2>
      {applying && <p role="status">Uruchamianie nowej wersji…</p>}
      {status === 'blocked' && <p role="status">Zakończ trening lub bieżącą operację i wybierz aktualizację ponownie.</p>}
      {status === 'apply-failed' && <ErrorText>Nie udało się uruchomić nowej wersji. Spróbuj ponownie.</ErrorText>}
      <div className="preset-actions">
        <button type="button" className="primary-button" disabled={applying} onClick={available ? pwa.apply : pwa.check}>
          {available ? 'Aktualizuj teraz' : 'Sprawdź aktualizacje'}
        </button>
        <button type="button" className="secondary-button" disabled={applying} onClick={pwa.postpone}>Później</button>
      </div>
    </section>
  )
}

export function VersionSettings({ pwa }: { pwa: Pwa }) {
  const { offline, status, check } = pwa
  let message: string | undefined
  if (offline === 'unavailable') message = 'Sprawdzanie aktualizacji jest dostępne w zainstalowanej lub opublikowanej wersji PWA.'
  else if (status === 'checking') message = 'Sprawdzanie aktualizacji…'
  else if (status === 'current') message = 'Korzystasz z aktualnej wersji aplikacji.'
  else if (status === 'offline') message = 'Sprawdzenie aktualizacji wymaga połączenia z internetem.'
  else if (status === 'check-failed') message = 'Nie udało się sprawdzić aktualizacji. Sprawdź połączenie i spróbuj ponownie.'
  else if (status === 'install-failed') message = 'Nie udało się pobrać aktualizacji. Możesz nadal korzystać z obecnej wersji.'

  return (
    <section className="panel" aria-labelledby="version-title">
      <h2 id="version-title">Wersja aplikacji</h2>
      <p className="app-version">{version}</p>
      <div className="preset-actions">
        <button type="button" className="secondary-button" onClick={check}
          disabled={offline === 'unavailable' || status === 'checking' || status === 'applying'}>Sprawdź aktualizacje</button>
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  )
}
