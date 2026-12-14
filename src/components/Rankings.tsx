import { useEffect, useState } from 'react'
import { readRankings } from '../data/db'
import { rankingKey, type RankingBucket } from '../modules/ranking-model'
import { formatSchulteTime, type SchulteSize } from '../modules/schulte-engine'
import { BackLink, Choices, ErrorText, SelectField } from './controls'
import './rankings.css'

type Module = RankingBucket['group']['module']
const difficultyNames = { easy: 'Łatwy', medium: 'Normalny', hard: 'Trudny' }
const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' })
const reactionTime = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 2 })
const percent = new Intl.NumberFormat('pl-PL', { style: 'percent', maximumFractionDigits: 1 })

function goLabel(group: Extract<RankingBucket['group'], { module: 'go-no-go' }>) {
  return `${difficultyNames[group.difficulty]} · ${group.trials} prób · ${group.yellow ? 'z żółtym' : 'bez żółtego'}`
}

export function Rankings({ initialModule = 'tablice-schultego' }: { initialModule?: Module }) {
  const [module, setModule] = useState<Module>(initialModule)
  const [size, setSize] = useState<SchulteSize>(5)
  const [goKey, setGoKey] = useState('')
  const [buckets, setBuckets] = useState<RankingBucket[]>()
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    readRankings().then((items) => { if (active) setBuckets(items) })
      .catch(() => { if (active) setError('Nie udało się odczytać rankingów.') })
    return () => { active = false }
  }, [])

  const goBuckets = (buckets ?? []).flatMap(({ key, group, entries }) => group.module === 'go-no-go'
    ? [{ key, entries, label: goLabel(group) }] : [])
    .sort((left, right) => left.label.localeCompare(right.label, 'pl', { numeric: true }))
  const selectedGo = goBuckets.find((bucket) => bucket.key === goKey) ?? goBuckets[0]
  const entries = module === 'tablice-schultego'
    ? buckets?.find((bucket) => bucket.key === rankingKey({ module, size }))?.entries ?? []
    : selectedGo?.entries ?? []

  return (
    <div className="config-page">
      <BackLink />
      <header className="page-heading"><h1 id="page-title" tabIndex={-1}>Rankingi TOP 10</h1></header>
      <section className="panel" aria-label="Rankingi lokalne">
        <Choices name="ranking-module" label="Moduł treningowy" value={module}
          options={[{ value: 'tablice-schultego', label: 'Tablice Schultego' }, { value: 'go-no-go', label: 'GO / NO-GO' }]}
          onChange={setModule} />
        {module === 'tablice-schultego' ? (
          <Choices name="ranking-size" label="Rozmiar tablicy" value={size}
            options={[{ value: 4, label: '4 × 4' }, { value: 5, label: '5 × 5' }, { value: 6, label: '6 × 6' }]}
            onChange={setSize} />
        ) : selectedGo && (
          <SelectField label="Konfiguracja GO / NO-GO" value={selectedGo.key} onChange={setGoKey}>
            {goBuckets.map((bucket) => <option key={bucket.key} value={bucket.key}>{bucket.label}</option>)}
          </SelectField>
        )}
        <ErrorText>{error}</ErrorText>
        {!buckets && !error && <p role="status">Wczytywanie rankingów…</p>}
        {buckets && entries.length === 0 && (
          <p>{module === 'go-no-go' ? 'Pojawią się tu ukończone sesje z poprawnością co najmniej 90% i pięcioma poprawnymi reakcjami GO.' : 'Ukończ tablicę w tym rozmiarze, aby dodać pierwszy wynik.'}</p>
        )}
        {entries.length > 0 && (
          <ol className="ranking-list" role="list">
            {entries.map((entry, index) => (
              <li key={entry.id} data-podium={index + 1}>
                <span className="ranking-position">{index + 1}.</span>
                <div className="ranking-entry-copy">
                  <strong>{'errors' in entry ? formatSchulteTime(entry.timeMs) : `${reactionTime.format(entry.timeMs)} ms`}</strong>
                  <time dateTime={new Date(entry.completedAt).toISOString()}>{dateFormat.format(entry.completedAt)}</time>
                </div>
                <span className="ranking-extra">{'errors' in entry ? `Błędy ${entry.errors}` : percent.format(entry.accuracy)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

export function GoRankings() {
  return <Rankings initialModule="go-no-go" />
}
