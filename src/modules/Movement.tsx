import { useEffect, useRef, useState } from 'react'
import { ModulePage } from '../components/ModulePage'
import { createRecordId } from '../data/db'
import { useSetting } from '../data/use-setting'
import { MovementColors, MovementOrder, MovementPresentation, MovementRounds, MovementTiming } from './MovementFields'
import { MovementPresets } from './MovementPresets'
import { MovementSession, type ActiveMovementSession } from './MovementSession'
import { createMovementAudio, type MovementAudio } from './movement-audio'
import { MovementEngine } from './movement-engine'
import { validateMovement, type MovementPreset } from './movement-model'

export function Movement() {
  const { value, save, loading, error } = useSetting('reakcje-ruchowe')
  const [preset, setPreset] = useState<Pick<MovementPreset, 'id' | 'name'>>()
  const [session, setSession] = useState<ActiveMovementSession>()
  const active = useRef<ActiveMovementSession>(undefined)
  const preview = useRef<MovementAudio>(undefined)

  useEffect(() => () => {
    active.current?.audio?.close()
    preview.current?.close()
  }, [])

  function stopPreview() {
    preview.current?.close()
    preview.current = undefined
  }

  function testSound() {
    stopPreview()
    const audio = createMovementAudio(value.volume)
    preview.current = audio
    audio?.play(['round-start'])
    return Boolean(audio)
  }

  function start() {
    if (active.current) return
    stopPreview()
    const audio = value.sound ? createMovementAudio(value.volume) : undefined
    const engine = new MovementEngine(value, performance.now())
    const next = { id: createRecordId(), engine, audio, presetName: preset?.name }
    active.current = next
    audio?.play(['round-start'])
    void save(value)
    setSession(next)
  }

  function close() {
    active.current?.audio?.close()
    active.current = undefined
    setSession(undefined)
    requestAnimationFrame(() => document.getElementById('page-title')?.focus())
  }

  return (
    <>
      <div hidden={Boolean(session)}>
        <ModulePage module="reakcje-ruchowe" loading={loading} savingError={error} previewOnly={false}
          validationError={validateMovement(value)} onStart={start}>
          <MovementPresets config={value} presetId={preset?.id ?? ''} onPresetChange={setPreset} onLoad={(config) => {
            stopPreview()
            return save(config)
          }} />
          <MovementRounds key={preset?.id} config={value} onChange={save} />
          <MovementColors config={value} onChange={save} />
          <MovementOrder config={value} onChange={save} />
          <MovementTiming interval={value.interval} onChange={(interval) => void save({ ...value, interval })} />
          <MovementPresentation config={value} onChange={(config) => {
            stopPreview()
            void save(config)
          }} onTestSound={testSound} />
        </ModulePage>
      </div>
      {session && <MovementSession session={session} onClose={close} />}
    </>
  )
}
