import type { MovementSessionDetails } from '../data/model'

export function formatClock(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function MovementStats({ details, elapsedMs }: { details: MovementSessionDetails; elapsedMs: number }) {
  return (
    <dl className="movement-stats">
      {details.presetName && <div><dt>Zestaw</dt><dd>{details.presetName}</dd></div>}
      <div><dt>Czas treningu</dt><dd>{formatClock(Math.round(elapsedMs / 1000))}</dd></div>
      <div><dt>Ukończone rundy</dt><dd>{details.completedRounds}</dd></div>
      <div><dt>Czas rundy</dt><dd>{formatClock(details.roundSeconds)}</dd></div>
      <div><dt>Przerwa między rundami</dt><dd>{formatClock(details.restSeconds)}</dd></div>
      <div><dt>Wyświetlone sygnały</dt><dd>{details.signalCount}</dd></div>
      <div><dt>Użyte kolory</dt><dd>{details.colorCount}</dd></div>
      <div><dt>Kolejność</dt><dd>{details.order === 'random' ? 'Losowa' : 'Własna sekwencja'}</dd></div>
    </dl>
  )
}
