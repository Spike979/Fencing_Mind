import { Bookmark, Plus, Save, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ErrorText, Modal, SelectField } from '../components/controls'
import { SectionPanel } from '../components/VisualSystem'
import { createRecordId, deletePreset, readPresets, writePreset } from '../data/db'
import { validateMovement, type MovementConfig, type MovementPreset } from './movement-model'

export function MovementPresets({
  config, presetId, onPresetChange, onLoad,
}: {
  config: MovementConfig
  presetId: string
  onPresetChange: (preset?: Pick<MovementPreset, 'id' | 'name'>) => void
  onLoad: (config: MovementConfig) => Promise<boolean>
}) {
  const [presets, setPresets] = useState<MovementPreset[]>([])
  const [loaded, setLoaded] = useState(false)
  const [readError, setReadError] = useState('')
  const [notice, setNotice] = useState('')
  const [editing, setEditing] = useState<'new' | 'existing' | 'delete'>()
  const [name, setName] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const selected = presets.find((preset) => preset.id === presetId)

  useEffect(() => {
    let active = true
    readPresets().then((items) => {
      if (active) setPresets(items)
    }).catch(() => {
      if (active) setReadError('Nie udało się odczytać zestawów zapisanych na tym urządzeniu.')
    }).finally(() => {
      if (active) setLoaded(true)
    })
    return () => { active = false }
  }, [])

  function openEditor(mode: 'new' | 'existing' | 'delete') {
    setName(mode === 'existing' ? selected?.name ?? '' : '')
    setSaveError('')
    setNotice('')
    setEditing(mode)
  }

  async function submit() {
    if (saving) return
    const title = name.trim()
    const problem = title ? validateMovement(config) : 'Podaj nazwę zestawu.'
    if (problem) {
      setSaveError(problem)
      return
    }

    setSaving(true)
    try {
      const id = editing === 'existing' && selected ? selected.id : createRecordId()
      const preset = { id, name: title, config }
      await writePreset(preset)
      setPresets((items) => [...items.filter((item) => item.id !== id), preset])
      onPresetChange({ id, name: title })
      setEditing(undefined)
      setNotice(`Zapisano zestaw „${title}”.`)
    } catch {
      setSaveError('Nie udało się zapisać zestawu na tym urządzeniu.')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!selected || saving) return
    setSaving(true)
    try {
      await deletePreset(selected.id)
      setPresets((items) => items.filter((item) => item.id !== selected.id))
      onPresetChange()
      setEditing(undefined)
      setNotice(`Usunięto zestaw „${selected.name}”.`)
    } catch {
      setSaveError('Nie udało się usunąć zestawu z tego urządzenia.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <SectionPanel id="preset-title" title={<><Bookmark size={19} aria-hidden="true" /> Zestawy</>}>
      {!loaded && <p role="status">Wczytywanie zestawów…</p>}
      <ErrorText>{readError}</ErrorText>
      {loaded && !readError && <>
        {presets.length > 0 && (
          <SelectField label="Wczytaj zapisany zestaw" value={presetId} onChange={(id) => {
            const preset = presets.find((item) => item.id === id)
            onPresetChange(preset && { id: preset.id, name: preset.name })
            if (!preset) {
              setNotice('')
              return
            }
            void onLoad(preset.config)
            setNotice(`Wczytano zestaw „${preset.name}”.`)
          }}>
            <option value="">Konfiguracja bez zestawu</option>
            {[...presets].sort((a, b) => a.name.localeCompare(b.name, 'pl')).map((preset) => (
              <option key={preset.id} value={preset.id}>{preset.name}</option>
            ))}
          </SelectField>
        )}
        <div className="preset-actions">
          <button className="secondary-button" type="button" onClick={(event) => {
            if (event.currentTarget.form?.reportValidity()) openEditor('new')
          }}>
            <Plus size={17} aria-hidden="true" /> Zapisz jako nowy
          </button>
          {selected && (
            <>
              <button className="secondary-button" type="button" onClick={(event) => {
                if (event.currentTarget.form?.reportValidity()) openEditor('existing')
              }}>
                <Save size={16} aria-hidden="true" /> Edytuj zestaw
              </button>
              <button className="secondary-button" type="button" onClick={() => openEditor('delete')}>
                <Trash2 size={16} aria-hidden="true" /> Usuń zestaw
              </button>
            </>
          )}
        </div>
        {notice && <p className="preset-notice" role="status">{notice}</p>}
      </>}
      {(editing === 'new' || editing === 'existing') && (
        <Modal visualSystem title={editing === 'new' ? 'Nowy zestaw' : 'Edytuj zestaw'} onClose={() => {
          if (!saving) setEditing(undefined)
        }}>
          <form className="modal-form" onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void submit()
          }}>
            <label>
              <span className="field-label">Nazwa zestawu</span>
              <input className="text-input" type="text" autoFocus maxLength={60}
                value={name} onChange={(event) => setName(event.currentTarget.value)} />
            </label>
            <ErrorText>{saveError}</ErrorText>
            <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Zapisywanie…' : 'Zapisz zestaw'}</button>
          </form>
        </Modal>
      )}
      {editing === 'delete' && selected && (
        <Modal visualSystem title="Usunąć zestaw?" onClose={() => { if (!saving) setEditing(undefined) }}>
          <p>„{selected.name}” zostanie usunięty z zapisanych zestawów.</p>
          <ErrorText>{saveError}</ErrorText>
          <div className="preset-actions">
            <button className="secondary-button" type="button" onClick={() => setEditing(undefined)} disabled={saving}>Anuluj</button>
            <button className="danger-button" type="button" onClick={() => void remove()} disabled={saving}>Usuń zestaw</button>
          </div>
        </Modal>
      )}
    </SectionPanel>
  )
}
