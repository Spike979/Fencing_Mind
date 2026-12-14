import { scoreReactions, type ReactionDetails } from './reaction-model'

const formatPercent = new Intl.NumberFormat('pl-PL', { style: 'percent', maximumFractionDigits: 1 })

function milliseconds(value?: number) {
  return value === undefined ? '—' : `${Math.round(value)} ms`
}

export function ReactionStats({ details }: { details: ReactionDetails }) {
  const score = scoreReactions(details)
  if (score.mode === 'movement') {
    return (
      <dl className="movement-stats">
        <div><dt>Tryb</dt><dd>Ruchowy</dd></div>
        <div><dt>Ukończone próby</dt><dd>{score.completed}</dd></div>
        <div><dt>Próby GO</dt><dd>{score.go}</dd></div>
        <div><dt>Próby z sygnałem STOP</dt><dd>{score.stop}</dd></div>
      </dl>
    )
  }

  const stop = details.mode === 'stop-screen'
  return (
    <div className="reaction-stats">
      <dl className="movement-stats">
        <div><dt>Poprawność</dt><dd>{score.accuracy === undefined ? '—' : formatPercent.format(score.accuracy)}</dd></div>
        <div><dt>Średni czas GO</dt><dd>{milliseconds(score.averageMs)}</dd></div>
        <div><dt>Poprawne reakcje GO</dt><dd>{score.go}</dd></div>
        <div><dt>{stop ? 'Udane powstrzymania STOP' : 'Prawidłowe powstrzymania'}</dt><dd>{score.withheld}</dd></div>
      </dl>
      <details className="reaction-details">
        <summary>Szczegóły odpowiedzi</summary>
        <dl className="movement-stats">
          <div><dt>Pominięte reakcje GO</dt><dd>{score.missed}</dd></div>
          <div><dt>{stop ? 'Reakcje w próbach STOP' : 'Błędne reakcje NO-GO'}</dt><dd>{score.falseAlarm}</dd></div>
          {stop && <>
            <div><dt>Dotknięcia przed STOP</dt><dd>{score.beforeStop}</dd></div>
            <div><dt>Dotknięcia od STOP</dt><dd>{score.afterStop}</dd></div>
          </>}
          <div><dt>Mediana czasu GO</dt><dd>{milliseconds(score.medianMs)}</dd></div>
          <div><dt>Najszybsza reakcja GO</dt><dd>{milliseconds(score.fastestMs)}</dd></div>
        </dl>
      </details>
    </div>
  )
}
