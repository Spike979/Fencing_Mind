import { ArrowDown, ArrowUp, Minus, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Choices, SelectField, Toggle } from '../components/controls'
import { TrainingSoundFields } from '../components/TrainingSoundFields'
import { SectionPanel } from '../components/VisualSystem'
import {
  activeColors, colorIds, exercises, formatSeconds, intervalLimits, intervalStepMs, roundLimits, setColorActive, signalColors,
  type ExerciseAssignment, type IntervalRange, type MovementConfig, type SignalColor,
} from './movement-model'
import { TimeField } from '../components/TimeField'

interface ConfigFields {
  config: MovementConfig
  onChange: (config: MovementConfig) => void
}

function ColorDot({ color }: { color: SignalColor }) {
  return <span className="signal-dot" style={{ backgroundColor: signalColors[color].hex }} aria-hidden="true" />
}

export function MovementColors({ config, onChange }: ConfigFields) {
  function setExercise(color: SignalColor, exercise: ExerciseAssignment) {
    onChange({ ...config, colors: { ...config.colors, [color]: { ...config.colors[color], exercise } } })
  }

  return (
    <SectionPanel id="movement-colors" title="Kolory i ćwiczenia"
      trailing={<span className="panel-meta">{activeColors(config).length} z 8 aktywnych</span>}>
      <div className="color-list">
        {colorIds.map((color) => {
          const label = signalColors[color].label
          const { active, exercise } = config.colors[color]

          return (
            <div className="color-row" key={color}>
              <div className="color-name"><ColorDot color={color} /> {label}</div>
              <Toggle label={`Sygnał: ${label.toLowerCase()}`} checked={active} compact
                onChange={(enabled) => onChange(setColorActive(config, color, enabled))} />
              {active && <div className="color-exercise">
                <SelectField label={`Ćwiczenie: ${label.toLowerCase()}`} hideLabel
                  value={exercise.kind === 'custom' ? 'custom' : exercise.name} onChange={(selected) => {
                    if (selected === 'custom') {
                      setExercise(color, { kind: 'custom', name: '' })
                      return
                    }
                    const name = exercises.find((candidate) => candidate === selected)
                    if (name) setExercise(color, { kind: 'suggested', name })
                  }}>
                  {exercises.map((name) => <option key={name}>{name}</option>)}
                  <option value="custom">Własne ćwiczenie</option>
                </SelectField>
                {exercise.kind === 'custom' && (
                  <input className="text-input" aria-label={`Własne ćwiczenie: ${label.toLowerCase()}`}
                    placeholder="Wpisz nazwę ćwiczenia" maxLength={80}
                    value={exercise.name} onChange={(event) => setExercise(color, { kind: 'custom', name: event.currentTarget.value })} />
                )}
              </div>}
            </div>
          )
        })}
      </div>
    </SectionPanel>
  )
}

export function MovementOrder({ config, onChange }: ConfigFields) {
  const colors = activeColors(config)

  function move(index: number, offset: number) {
    const sequence = [...config.sequence]
    const [color] = sequence.splice(index, 1)
    sequence.splice(index + offset, 0, color)
    onChange({ ...config, sequence })
  }

  return (
    <SectionPanel id="movement-order" title="Kolejność sygnałów">
      <Choices name="signal-order" label="Tryb kolejności" value={config.order}
        options={[{ value: 'random', label: 'Losowa' }, { value: 'sequence', label: 'Własna sekwencja' }]}
        onChange={(order) => onChange({ ...config, order })} />
      {config.order === 'random' && (
        <div>
          <Toggle label="Zezwalaj na powtórzenie tego samego koloru" checked={config.allowRepeat}
            onChange={(allowRepeat) => onChange({ ...config, allowRepeat })} />
          {colors.length === 1 && !config.allowRepeat && <p>Przy jednym aktywnym kolorze aplikacja używa go przy każdym sygnale.</p>}
        </div>
      )}
      {config.order === 'sequence' && (
        <div className="sequence-editor">
          {colors.length ? (
            <>
              <p>Wybierz kolor, aby dodać go na koniec sekwencji.</p>
              <div className="sequence-add">
                {colors.map((color) => (
                  <button className="secondary-button" key={color} type="button"
                    aria-label={`Dodaj kolor: ${signalColors[color].label.toLowerCase()}`}
                    onClick={() => onChange({ ...config, sequence: [...config.sequence, color] })}>
                    <ColorDot color={color} /> {signalColors[color].label}
                  </button>
                ))}
              </div>
            </>
          ) : <p>Włącz kolor, aby zacząć układać sekwencję.</p>}
          {config.sequence.length > 0 && (
            <ol className="sequence-list" aria-label="Własna sekwencja" role="list">
              {config.sequence.map((color, index) => {
                const position = index + 1
                return (
                  <li key={index}>
                    <span className="sequence-position">{position}.</span>
                    <ColorDot color={color} />
                    <span>{signalColors[color].label}</span>
                    <div className="sequence-actions">
                      <button className="icon-button" type="button" aria-label={`Przesuń pozycję ${position} w górę`}
                        disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={17} /></button>
                      <button className="icon-button" type="button" aria-label={`Przesuń pozycję ${position} w dół`}
                        disabled={index === config.sequence.length - 1} onClick={() => move(index, 1)}><ArrowDown size={17} /></button>
                      <button className="icon-button" type="button" aria-label={`Usuń pozycję ${position}`} onClick={() => {
                        onChange({ ...config, sequence: config.sequence.filter((_, itemIndex) => itemIndex !== index) })
                      }}><X size={17} /></button>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      )}
    </SectionPanel>
  )
}

export function MovementTiming({
  interval, onChange,
}: {
  interval: IntervalRange
  onChange: (interval: IntervalRange) => void
}) {
  const bounds = [['minMs', 'Odstęp minimalny'], ['maxMs', 'Odstęp maksymalny']] as const
  return (
    <SectionPanel id="movement-timing" title="Odstępy między sygnałami">
      <div className="timing-grid">
        {bounds.map(([bound, label]) => {
          const value = interval[bound]
          const limit = intervalLimits[bound]
          const options = Array.from({ length: limit / intervalStepMs }, (_, index) => (index + 1) * intervalStepMs)
          return (
            <div key={bound}>
              <p className="field-label">{label}</p>
              <div className="stepper">
                <button className="icon-button" type="button" aria-label={`Zmniejsz: ${label.toLowerCase()}`}
                  disabled={value <= intervalStepMs} onClick={() => onChange({ ...interval, [bound]: value - intervalStepMs })}><Minus size={17} /></button>
                <SelectField label={label} hideLabel value={String(value)} onChange={(next) => onChange({ ...interval, [bound]: Number(next) })}>
                  {options.map((duration) => <option value={duration} key={duration}>{formatSeconds(duration)}</option>)}
                </SelectField>
                <button className="icon-button" type="button" aria-label={`Zwiększ: ${label.toLowerCase()}`}
                  disabled={value >= limit} onClick={() => onChange({ ...interval, [bound]: value + intervalStepMs })}><Plus size={17} /></button>
              </div>
            </div>
          )
        })}
      </div>
      <p>Odstępy są losowane z krokiem 0,1&nbsp;s.</p>
    </SectionPanel>
  )
}

function RoundNumber({
  label, value, min, max, onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState<{ source: number; text: string }>()
  return (
    <label>
      <span className="field-label">{label}</span>
      <input className="text-input" type="number" inputMode="numeric" min={min} max={max} step={1} required
        value={draft?.source === value ? draft.text : value}
        onChange={(event) => {
          const input = event.currentTarget
          input.setCustomValidity('')
          if (input.validity.valid) {
            setDraft(undefined)
            onChange(input.valueAsNumber)
          } else {
            setDraft({ source: value, text: input.value })
          }
        }}
        onInvalid={(event) => event.currentTarget.setCustomValidity(`Wpisz liczbę całkowitą od ${min} do ${max}.`)} />
    </label>
  )
}

export function MovementRounds({ config, onChange }: ConfigFields) {
  return (
    <SectionPanel id="movement-rounds" title="Rundy i przerwy">
      <div className="round-grid">
        <TimeField label="Czas rundy" value={config.roundSeconds} range={roundLimits.roundSeconds}
          onChange={(roundSeconds) => onChange({ ...config, roundSeconds })} />
        <TimeField label="Przerwa między rundami" value={config.restSeconds} range={roundLimits.restSeconds}
          onChange={(restSeconds) => onChange({ ...config, restSeconds })} />
        <RoundNumber label="Liczba rund" value={config.roundCount} min={roundLimits.roundCount[0]}
          max={roundLimits.roundCount[1]} onChange={(roundCount) => onChange({ ...config, roundCount })} />
      </div>
    </SectionPanel>
  )
}

export function MovementPresentation({ config, onChange, onTestSound }: ConfigFields & { onTestSound: () => boolean }) {
  return (
    <SectionPanel id="movement-presentation" title="Widok i dźwięk">
      <Toggle label="Pokazuj nazwy ćwiczeń" checked={config.showExercise}
        onChange={(showExercise) => onChange({ ...config, showExercise })} />
      <TrainingSoundFields sound={config.sound} volume={config.volume} onTestSound={onTestSound}
        onSoundChange={(sound) => onChange({ ...config, sound })}
        onVolumeChange={(volume) => onChange({ ...config, volume })} />
    </SectionPanel>
  )
}
