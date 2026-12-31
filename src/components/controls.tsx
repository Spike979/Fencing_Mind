import { ArrowLeft, ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export function BackLink({ href = '#/' }: { href?: string }) {
  return <a className="back-link" href={href}><ArrowLeft size={17} /> Wróć</a>
}

export function Choices<T extends string | number>({
  label, name, value, options, onChange,
}: {
  label: string
  name: string
  value: T | undefined
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="choice-field">
      <legend>{label}</legend>
      <div className="choice-list">
        {options.map((option) => (
          <label className="choice" key={option.value}>
            <input className="control-input" type="radio" name={name} checked={value === option.value}
              onChange={() => onChange(option.value)} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Toggle({
  checked, onChange, label, compact = false,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  compact?: boolean
}) {
  return (
    <label className={compact ? 'switch-target' : 'switch-row'}>
      <span className={compact ? 'sr-only' : undefined}>{label}</span>
      <input className="control-input" type="checkbox" role="switch" checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)} />
      <span className="switch-track" aria-hidden="true" />
    </label>
  )
}

export function SelectField({
  label, value, onChange, children, hideLabel = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
  hideLabel?: boolean
}) {
  const id = useId()
  return (
    <div className="select-field">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'field-label'}>{label}</label>
      <span className="select-control">
        <select id={id} value={value} onChange={(event) => onChange(event.currentTarget.value)}>
          {children}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </span>
    </div>
  )
}

export function Modal({
  title, onClose, children, visualSystem = true,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  visualSystem?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    if (!element) return
    element.showModal()
    return () => {
      element.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  return createPortal(
    <dialog ref={dialog} className={visualSystem ? 'modal fm-theme' : 'modal'} aria-labelledby="modal-title" onCancel={(event) => {
      event.preventDefault()
      onClose()
    }}>
      <header className="flex items-start justify-between gap-3">
        <h2 id="modal-title">{title}</h2>
        <button className="icon-button" type="button" aria-label="Zamknij" onClick={onClose}><X size={20} /></button>
      </header>
      {children}
    </dialog>,
    document.body,
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  return children ? <p className="error-text" role="alert">{children}</p> : null
}
