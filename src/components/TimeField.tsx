import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { formatClock } from './format-clock'

const partsList = [['minutes', 'Minuty', 'min'], ['seconds', 'Sekundy', 'sek']] as const
type Parts = Record<(typeof partsList)[number][0], string>

/** Minutes and seconds with range validation; stores a single value in seconds. */
export function TimeField({ label, value, range, onChange }: {
  label: string
  value: number
  range: readonly [number, number]
  onChange: (value: number) => void
}) {
  const [parts, setParts] = useState<Parts>(() => {
    const [minutes, seconds] = formatClock(value).split(':')
    return { minutes, seconds }
  })
  const [error, setError] = useState('')
  const secondsField = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const [min, max] = range

  useEffect(() => {
    const [minutes, seconds] = formatClock(value).split(':')
    setParts({ minutes, seconds })
    setError('')
  }, [value])

  useLayoutEffect(() => {
    secondsField.current?.setCustomValidity(error)
  }, [error])

  function update(part: keyof Parts, text: string) {
    if (!/^\d{0,2}$/.test(text)) return
    const next = { ...parts, [part]: text }
    setParts(next)

    const seconds = Number(next.seconds)
    if (seconds > 59) {
      setError('Wpisz od 0 do 59 sekund.')
      return
    }

    const total = Number(next.minutes) * 60 + seconds
    const complete = next.minutes !== '' && next.seconds !== ''
    if (complete && (total < min || total > max)) {
      setError(`Ustaw czas od ${formatClock(min)} do ${formatClock(max)}.`)
      return
    }

    setError('')
    if (complete && total !== value) onChange(total)
  }

  return (
    <fieldset className="duration-field">
      <legend className="field-label">{label}</legend>
      <div className="duration-pair">
        {partsList.map(([part, name, unit], index) => (
          <div className="duration-part" key={part}>
            {index === 1 && <span className="duration-divider" aria-hidden="true">:</span>}
            <label>
              <span className="sr-only">{label} — {name.toLowerCase()}</span>
              <input ref={part === 'seconds' ? secondsField : undefined}
                className="text-input" type="text" inputMode="numeric" pattern="[0-9]{1,2}" required
                autoComplete="off" maxLength={2} value={parts[part]}
                aria-invalid={Boolean(error) && part === 'seconds' ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                onFocus={(event) => event.currentTarget.select()}
                onChange={(event) => update(part, event.currentTarget.value)}
                onBlur={() => setParts((current) => current[part].length === 1
                  ? { ...current, [part]: current[part].padStart(2, '0') }
                  : current)} />
              <span className="duration-unit" aria-hidden="true">{unit}</span>
            </label>
          </div>
        ))}
      </div>
      {error && <p className="error-text" id={errorId} role="alert">{error}</p>}
    </fieldset>
  )
}
