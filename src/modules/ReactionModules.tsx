import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Choices, SelectField, Toggle } from '../components/controls'
import { ModulePage } from '../components/ModulePage'
import { TrainingSoundFields } from '../components/TrainingSoundFields'
import { createRecordId } from '../data/db'
import { useSetting } from '../data/use-setting'
import { createMovementAudio, type MovementAudio } from './movement-audio'
import { signalColors } from './movement-model'
import { ReactionEngine } from './reaction-engine'
import {
  stopDelayRange, stopDelayStep, stopShareRange, stopShareStep, trialRange,
  type Difficulty, type ReactionOptions, type ReactionSound,
} from './reaction-model'
import { ReactionSession, type ActiveReactionSession } from './ReactionSession'
import { guardTrainingRoute } from './training-navigation'

const trialPresets = [20, 30, 50] as const
const trialChoices = [...trialPresets.map((value) => ({ value, label: String(value) })), { value: 'custom', label: 'Własna' }] as const
const difficultyChoices = [
  { value: 'easy', label: 'Łatwy' }, { value: 'medium', label: 'Normalny' }, { value: 'hard', label: 'Trudny' },
] as const satisfies readonly { value: Difficulty; label: string }[]

function TrialCount({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [custom, setCustom] = useState(!trialPresets.some((preset) => preset === value))
  const [draft, setDraft] = useState(String(value))
  const [min, max] = trialRange

  return (
    <div className="trial-count">
      <Choices name="trial-count" label="Liczba prób" value={custom ? 'custom' : value} options={trialChoices}
        onChange={(choice) => {
          setCustom(choice === 'custom')
          if (choice === 'custom') setDraft(String(value))
          else onChange(choice)
        }} />
      {custom && (
        <label>
          <span className="field-label">Własna liczba prób (10–100)</span>
          <input className="text-input" type="number" inputMode="numeric" min={min} max={max} step={1} required value={draft}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => {
              const input = event.currentTarget
              input.setCustomValidity('')
              setDraft(input.value)
              if (input.validity.valid) onChange(input.valueAsNumber)
            }}
            onInvalid={(event) => event.currentTarget.setCustomValidity(`Wpisz liczbę całkowitą od ${min} do ${max}.`)} />
        </label>
      )}
    </div>
  )
}

function SignalRule({ color, action }: { color: 'green' | 'red' | 'yellow'; action: string }) {
  return (
    <li>
      <span className="signal-dot" aria-hidden="true" style={{ backgroundColor: signalColors[color].hex }} />
      <strong>{signalColors[color].label}</strong>
      <span>{action}</span>
    </li>
  )
}

function ReactionPage({ options, sound, loading, savingError, onSoundChange, onStart, children, rewardSounds = false }: {
  options: ReactionOptions
  sound: ReactionSound
  loading: boolean
  savingError: string
  onSoundChange: (value: ReactionSound) => void
  onStart: () => void
  children: ReactNode
  rewardSounds?: boolean
}) {
  const [session, setSession] = useState<ActiveReactionSession>()
  const active = useRef<ActiveReactionSession>(undefined)
  const preview = useRef<MovementAudio>(undefined)

  useEffect(() => () => {
    active.current?.navigation?.finish()
    active.current?.audio?.close()
    active.current?.rewardAudio?.close()
    preview.current?.close()
  }, [])

  function stopPreview() {
    preview.current?.close()
    preview.current = undefined
  }

  function testSound() {
    stopPreview()
    preview.current = createMovementAudio(sound.volume)
    preview.current?.play(['session-end'])
    return Boolean(preview.current)
  }

  function start() {
    if (active.current) return
    stopPreview()
    const audio = sound.sound ? createMovementAudio(sound.volume) : undefined
    const rewardAudio = rewardSounds ? createMovementAudio(60) : undefined
    const id = createRecordId()
    const engine = new ReactionEngine(options, performance.now())
    const navigation = options.mode === 'go-no-go' ? undefined : guardTrainingRoute(id)
    const next = { id, engine, audio, rewardAudio, navigation }
    active.current = next
    onStart()
    setSession(next)
  }

  function close() {
    active.current?.navigation?.finish()
    active.current?.audio?.close()
    active.current?.rewardAudio?.close()
    active.current = undefined
    setSession(undefined)
    requestAnimationFrame(() => document.getElementById('page-title')?.focus())
  }

  return (
    <>
      <div hidden={Boolean(session)}>
        <ModulePage module={options.mode === 'go-no-go' ? 'go-no-go' : 'stop-signal'}
          loading={loading} savingError={savingError} onStart={start} previewOnly={false}>
          {children}
          <section className="panel" aria-labelledby="reaction-sound">
            <h2 id="reaction-sound">Dźwięk</h2>
            <TrainingSoundFields sound={sound.sound} volume={sound.volume} onTestSound={testSound}
              onSoundChange={(checked) => {
                stopPreview()
                onSoundChange({ sound: checked, volume: sound.volume })
              }}
              onVolumeChange={(volume) => {
                stopPreview()
                onSoundChange({ sound: sound.sound, volume })
              }} />
          </section>
        </ModulePage>
      </div>
      {session && <ReactionSession session={session} onClose={close} />}
    </>
  )
}

export function GoNoGo() {
  const { value, save, loading, error } = useSetting('go-no-go')
  const preferences = useSetting('preferences')
  return (
    <ReactionPage options={{ ...value, mode: 'go-no-go' }} sound={value} loading={loading || preferences.loading}
      rewardSounds={preferences.value.rewardSounds} savingError={error}
      onSoundChange={(sound) => void save({ ...value, ...sound })} onStart={() => void save(value)}>
      <section className="panel" aria-labelledby="go-session">
        <h2 id="go-session">Parametry sesji</h2>
        <TrialCount value={value.trials} onChange={(trials) => void save({ ...value, trials })} />
        <Choices name="difficulty" label="Poziom trudności" value={value.difficulty} options={difficultyChoices}
          onChange={(difficulty) => void save({ ...value, difficulty })} />
        <a className="secondary-button" href="#/rankingi-go">Zobacz TOP 10</a>
      </section>
      <section className="panel" aria-labelledby="go-signals">
        <h2 id="go-signals">Sygnały</h2>
        <ul className="signal-legend reaction-legend" role="list">
          <SignalRule color="green" action="Dotknij" />
          <SignalRule color="red" action="Nie dotykaj" />
          {value.yellow && <SignalRule color="yellow" action="Nie dotykaj" />}
        </ul>
        <Toggle label="Dodaj żółty sygnał" checked={value.yellow} onChange={(yellow) => void save({ ...value, yellow })} />
      </section>
    </ReactionPage>
  )
}

const stopDelays = Array.from({ length: (stopDelayRange[1] - stopDelayRange[0]) / stopDelayStep + 1 },
  (_, index) => stopDelayRange[0] + index * stopDelayStep)

export function StopSignal() {
  const { value, save, loading, error } = useSetting('stop-signal')
  const movement = value.mode === 'stop-movement'
  return (
    <ReactionPage options={value} sound={value} loading={loading} savingError={error}
      onSoundChange={(sound) => void save({ ...value, ...sound })} onStart={() => void save(value)}>
      <section className="panel" aria-labelledby="stop-mode">
        <h2 id="stop-mode">Tryb treningu</h2>
        <Choices name="stop-mode" label="Wybierz tryb" value={value.mode}
          options={[{ value: 'stop-screen', label: 'Ekranowy' }, { value: 'stop-movement', label: 'Ruchowy' }]}
          onChange={(mode) => void save({ ...value, mode })} />
        <ul className="signal-legend reaction-legend" role="list">
          <SignalRule color="green" action={movement ? 'Rozpocznij ruch' : 'Dotknij'} />
          <SignalRule color="red" action={movement ? 'Przerwij ruch' : 'Powstrzymaj dotknięcie'} />
        </ul>
        {movement && <p>Wynik obejmuje przebieg prób i wyświetlone sygnały.</p>}
      </section>
      <section className="panel" aria-labelledby="stop-session">
        <h2 id="stop-session">Parametry sesji</h2>
        <TrialCount value={value.trials} onChange={(trials) => void save({ ...value, trials })} />
        <label className="stop-share">
          <span className="field-label volume-label">Udział prób STOP <span aria-hidden="true">{value.stopShare}%</span></span>
          <input type="range" min={stopShareRange[0]} max={stopShareRange[1]} step={stopShareStep}
            value={value.stopShare} aria-valuetext={`${value.stopShare}%`}
            onChange={(event) => void save({ ...value, stopShare: event.currentTarget.valueAsNumber })} />
        </label>
      </section>
      <section className="panel" aria-labelledby="stop-delay">
        <h2 id="stop-delay">Opóźnienie STOP</h2>
        {!movement && (
          <Choices name="delay-mode" label="Tryb opóźnienia" value={value.delayMode}
            options={[{ value: 'fixed', label: 'Stałe' }, { value: 'adaptive', label: 'Adaptacyjne' }]}
            onChange={(delayMode) => void save({ ...value, delayMode })} />
        )}
        {movement && <p>Tryb ruchowy używa stałego opóźnienia.</p>}
        <SelectField label={!movement && value.delayMode === 'adaptive' ? 'Opóźnienie początkowe' : 'Stałe opóźnienie'}
          value={String(value.stopDelay)} onChange={(delay) => void save({ ...value, stopDelay: Number(delay) })}>
          {stopDelays.map((delay) => <option value={delay} key={delay}>{delay} ms</option>)}
        </SelectField>
      </section>
    </ReactionPage>
  )
}
