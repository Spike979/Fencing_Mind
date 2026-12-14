import { useEffect, useRef, useState } from 'react'
import { ModulePage } from '../components/ModulePage'
import { Choices } from '../components/controls'
import { useSetting } from '../data/use-setting'
import { createMovementAudio, type MovementAudio } from './movement-audio'
import { SchulteSeries } from './schulte-engine'
import { SchulteSession } from './SchulteSession'

export function Schulte() {
  const { value, save, loading, error } = useSetting('tablice-schultego')
  const preferences = useSetting('preferences')
  const [series, setSeries] = useState<SchulteSeries>()
  const audio = useRef<MovementAudio>(undefined)

  useEffect(() => () => audio.current?.close(), [])

  function close() {
    audio.current?.close()
    audio.current = undefined
    setSeries(undefined)
    requestAnimationFrame(() => document.getElementById('page-title')?.focus())
  }

  return (
    <>
      <div hidden={Boolean(series)}>
        <ModulePage module="tablice-schultego" loading={loading || preferences.loading} savingError={error}
          previewOnly={false} onStart={() => {
            if (preferences.value.rewardSounds) audio.current = createMovementAudio(60)
            setSeries(new SchulteSeries(value))
          }}>
          <section className="panel" aria-labelledby="schulte-board">
            <h2 id="schulte-board">Ustawienia tablicy</h2>
            <p>Dotykaj liczb po kolei, od 1 do ostatniej.</p>
            <Choices name="size" label="Rozmiar tablicy" value={value.boardSize}
              options={[{ value: 4, label: '4 × 4' }, { value: 5, label: '5 × 5' }, { value: 6, label: '6 × 6' }]}
              onChange={(boardSize) => void save({ ...value, boardSize })} />
            <Choices name="board-count" label="Długość sesji" value={value.boardCount}
              options={[{ value: 1, label: 'Jedna tablica' }, { value: 3, label: 'Trzy tablice' }]}
              onChange={(boardCount) => void save({ ...value, boardCount })} />
            <Choices name="timer" label="Stoper podczas ćwiczenia" value={value.showTimer ? 'visible' : 'hidden'}
              options={[{ value: 'visible', label: 'Widoczny' }, { value: 'hidden', label: 'Ukryty' }]}
              onChange={(mode) => void save({ ...value, showTimer: mode === 'visible' })} />
            <a className="secondary-button" href="#/rankingi">Zobacz TOP 10</a>
          </section>
        </ModulePage>
      </div>
      {series && <SchulteSession series={series} audio={audio.current} onClose={close} />}
    </>
  )
}
