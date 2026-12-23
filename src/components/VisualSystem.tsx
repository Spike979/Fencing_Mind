import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

export function ScreenHeading({ icon, title, description }: {
  icon: ReactNode
  title: string
  description: string
}) {
  return (
    <header className="module-heading">
      <span className="module-icon" aria-hidden="true">{icon}</span>
      <div>
        <h1 id="page-title" tabIndex={-1}>{title}</h1>
        <p>{description}</p>
      </div>
    </header>
  )
}

export function SectionPanel({ id, title, trailing, children }: {
  id: string
  title: ReactNode
  trailing?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="panel" aria-labelledby={id}>
      <header className="fm-panel-header">
        <h2 id={id}>{title}</h2>
        {trailing}
      </header>
      {children}
    </section>
  )
}

export function SessionTimer({ children, label, placement }: {
  children: ReactNode
  label: string
  placement: 'round' | 'rest'
}) {
  return <span className={placement === 'round' ? 'round-clock' : 'rest-clock'} role="timer" aria-label={label}>{children}</span>
}

export function RoundIndicator({ current, total, after = false }: {
  current: number
  total: number
  after?: boolean
}) {
  return <span className="fm-round-indicator">{after ? 'Po rundzie' : 'Runda'} {current}/{total}</span>
}

export function ResultScreen({ title, titleId = 'session-title', completedAt, formattedDate, children, actions }: {
  title: string
  titleId?: string
  completedAt: number
  formattedDate: string
  children: ReactNode
  actions: ReactNode
}) {
  return (
    <section className="session-summary">
      <div className="summary-mark"><Check size={30} aria-hidden="true" /></div>
      <h1 id={titleId} tabIndex={-1}>{title}</h1>
      <time dateTime={new Date(completedAt).toISOString()}>{formattedDate}</time>
      {children}
      <div className="summary-actions">{actions}</div>
    </section>
  )
}

export function EmptyPanel({ icon, title, children }: {
  icon?: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <section className="panel empty-state">
      {icon && <span className="history-icon" aria-hidden="true">{icon}</span>}
      <h2>{title}</h2>
      <p>{children}</p>
    </section>
  )
}
