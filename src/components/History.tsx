import { History as HistoryIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { readSessions } from '../data/db'
import { watchHistoryRefresh } from '../data/history'
import type { TrainingSession } from '../data/model'
import { modules } from '../modules/catalog'
import { ReactionStats } from '../modules/ReactionStats'
import { formatSchulteTime } from '../modules/schulte-engine'
import { BackLink, ErrorText } from './controls'

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })

export function History() {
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

  return (
    <div className="config-page">
      <BackLink />
      <header className="page-heading"><h1 id="page-title" tabIndex={-1}>Historia treningów</h1></header>
      <p className="history-retention">Ostatnie 7 dni · Tablice Schultego, GO / NO-GO i ekranowy Stop-Signal</p>
      <ErrorText>{error}</ErrorText>
      {!sessions && !error && <p className="panel" role="status">Wczytywanie historii…</p>}
      {sessions?.length === 0 && (
        <section className="panel empty-state">
          <span className="history-icon"><HistoryIcon size={28} aria-hidden="true" /></span>
          <h2>Brak treningów</h2>
          <p>Pojawią się tu wyniki ukończonych sesji z ostatnich 7 dni.</p>
        </section>
      )}
      {sessions && sessions.length > 0 && (
        <ul className="session-list" role="list">
          {sessions.map((session) => {
            const date = new Date(session.completedAt)
            const { accuracy, reactionTimeMs } = session.metrics
            return (
              <li className="panel" key={session.id}>
                <h2>{modules[session.module].title}</h2>
                <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>
                {session.reaction?.mode === 'stop-screen' && <p>Tryb ekranowy</p>}
                {session.schulte ? (
                  <dl>
                    <div><dt>Rozmiar</dt><dd>{session.schulte.size} × {session.schulte.size}</dd></div>
                    <div><dt>Czas</dt><dd>{formatSchulteTime(session.elapsedMs)}</dd></div>
                    <div><dt>Błędy</dt><dd>{session.schulte.errors}</dd></div>
                  </dl>
                ) : session.reaction ? <ReactionStats details={session.reaction} /> : <dl>
                  <div><dt>Czas sesji</dt><dd>{Math.round(session.elapsedMs / 1000)} s</dd></div>
                  {accuracy !== undefined && <div><dt>Poprawność</dt><dd>{accuracy.toLocaleString('pl-PL', { style: 'percent' })}</dd></div>}
                  {reactionTimeMs !== undefined && <div><dt>Czas reakcji</dt><dd>{Math.round(reactionTimeMs)} ms</dd></div>}
                </dl>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
