import { Volume2 } from 'lucide-react'
import { useState } from 'react'
import { ErrorText, Toggle } from './controls'

export function TrainingSoundFields({ sound, volume, onSoundChange, onVolumeChange, onTestSound }: {
  sound: boolean
  volume: number
  onSoundChange: (value: boolean) => void
  onVolumeChange: (value: number) => void
  onTestSound: () => boolean
}) {
  const [soundError, setSoundError] = useState('')

  return (
    <>
      <Toggle label="Odtwarzaj sygnały dźwiękowe" checked={sound} onChange={(checked) => {
        setSoundError('')
        onSoundChange(checked)
      }} />
      <div className="movement-volume">
        <label>
          <span className="field-label volume-label">Głośność <span aria-hidden="true">{volume}%</span></span>
          <input type="range" min={0} max={100} step={1} value={volume} aria-valuetext={`${volume}%`}
            onChange={(event) => {
              setSoundError('')
              onVolumeChange(event.currentTarget.valueAsNumber)
            }} />
        </label>
        <button className="secondary-button" type="button" disabled={!sound || volume === 0}
          onClick={() => setSoundError(onTestSound() ? '' : 'Przeglądarka nie udostępniła dźwięku.')}>
          <Volume2 size={17} aria-hidden="true" /> Testuj dźwięk
        </button>
      </div>
      <ErrorText>{soundError}</ErrorText>
    </>
  )
}
