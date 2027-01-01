import { Benefits } from '../components/Benefits'
import {
  Brain, CalendarDays, Check, ChevronRight, Dumbbell, Footprints, Grid3X3, Target, TrendingUp, Trophy,
} from 'lucide-react'
import { useTrainingHistory } from '../data/use-training-history'
import { modules } from '../modules/catalog'
import { routeHref } from '../navigation'
import { BackLink, ErrorText } from './controls'
import { RunningFencerIcon, GoNoGoIcon, StopHandIcon } from './DashboardIcons'

const cards = [
  { id: 'reakcje-ruchowe', title: 'Reakcje ruchowe', description: 'Szybkość • Refleks • Decyzja', icon: RunningFencerIcon },
  { id: 'go-no-go', title: 'GO / NO-GO', description: 'Kontrola impulsów • Selekcja', icon: GoNoGoIcon },
  { id: 'stop-signal', title: 'STOP-SIGNAL', description: 'Zatrzymanie reakcji • Kontrola', icon: StopHandIcon },
  { id: 'tablice-schultego', title: 'Tablice Schultego', description: 'Koncentracja • Pole widzenia', icon: Grid3X3 },
] as const

const proposals = [
  { id: 'tablice-schultego', label: 'Koncentracja wzrokowa', icon: Grid3X3 },
  { id: 'go-no-go', label: 'Szybkość reakcji i selekcja', icon: Target },
  { id: 'stop-signal', label: 'Kontrola impulsów', icon: Brain },
  { id: 'reakcje-ruchowe', label: 'Praca nóg', icon: Footprints },
] as const

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short', timeStyle: 'short' })

function TrainingCards({ heading: Heading = 'h3', includeWarmup = false }: { heading?: 'h2' | 'h3'; includeWarmup?: boolean }) {
  return (
    <ul className="dashboard-cards" role="list">
      {cards.map(({ id, title, description, icon: Icon }) => {
        return (
          <li key={id}>
            <a className={`dashboard-card dashboard-card--${id}`} href={routeHref(id)}>
              <img className="dashboard-card-art" src={`${import.meta.env.BASE_URL}illustrations/${id}.webp`} alt="" aria-hidden="true" loading="eager" />
              {<span className="dashboard-card-icon"><Icon size={30} strokeWidth={2.25} aria-hidden="true" /></span>}
              <div className="dashboard-card-copy">
                <Heading>{title}</Heading>
                <p>{description}</p>
                <span className="dashboard-card-arrow"><ChevronRight size={17} aria-hidden="true" /></span>
              </div>
            </a>
            <Benefits id={id} compact />
          </li>
        )
      })}
      {includeWarmup && <WarmupTile />}
    </ul>
  )
}

function WarmupTile() {
  return (
    <li className="dashboard-proposals dashboard-warmup">
      <a href={routeHref('rozgrzewka')}>
        <Dumbbell size={23} aria-hidden="true" />
        <img className="dashboard-warmup-art" src={`${import.meta.env.BASE_URL}illustrations/rozgrzewka-final.png`} alt="" aria-hidden="true" />
        <span>Rozgrzewka</span>
        <ChevronRight size={17} aria-hidden="true" />
      </a>
      <Benefits id='rozgrzewka' compact />
    </li>
  )
}

function RecentActivity() {
  const { sessions, error } = useTrainingHistory()
  return (
    <section className="dashboard-panel" aria-labelledby="activity-title">
      <h2 className="dashboard-heading" id="activity-title"><TrendingUp aria-hidden="true" /> Ostatnia aktywność</h2>
      <div className="dashboard-panel-body">
        <ErrorText>{error}</ErrorText>
        {!sessions && !error && <p role="status">Wczytywanie historii…</p>}
        {!error && sessions?.length === 0 && <p>Brak zapisanych treningów z ostatnich 7 dni.</p>}
        {!error && Boolean(sessions?.length) && (
          <ul className="recent-sessions" role="list">
            {sessions?.slice(0, 3).map((session) => (
              <li key={session.id}>
                <Check size={17} aria-hidden="true" />
                <span>{modules[session.module].title}</span>
                <time dateTime={new Date(session.completedAt).toISOString()}>{dateFormat.format(session.completedAt)}</time>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="dashboard-panel-links">
        <a href="#/historia" aria-label="Historia treningów">Historia <ChevronRight size={15} aria-hidden="true" /></a>
        <a href="#/rankingi">TOP 10 <Trophy size={15} aria-hidden="true" /></a>
      </div>
    </section>
  )
}

function ProposalLinks({ all = false }: { all?: boolean }) {
  return (
    <ul className="dashboard-proposals" role="list">
      {(all ? proposals : proposals.slice(0, 3)).map(({ id, label, icon: Icon }) => (
        <li key={id}>
          <a href={routeHref(id)}>
            <Icon size={23} strokeWidth={1.65} aria-hidden="true" />
            <span>{label}</span>
            <ChevronRight size={17} aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Home() {
  return (
    <div className="dashboard">
      <section aria-labelledby="dashboard-training-title">
        <h2 className="dashboard-heading dashboard-section-title" id="dashboard-training-title">
          <Target aria-hidden="true" /> Moduły treningowe
        </h2>
        <TrainingCards />
      </section>
      <section className="dashboard-panel proposals-panel" aria-labelledby="proposals-title">
        <header>
          <h2 className="dashboard-heading" id="proposals-title"><Dumbbell aria-hidden="true" /> Propozycje treningowe</h2>
          <a href={routeHref('propozycje')}>Pokaż wszystkie <ChevronRight size={16} aria-hidden="true" /></a>
        </header>
        <ProposalLinks />
      </section>
      <div className="dashboard-information">
        <section className="dashboard-panel" aria-labelledby="upcoming-title">
          <h2 className="dashboard-heading" id="upcoming-title"><CalendarDays aria-hidden="true" /> Najbliższe wydarzenia</h2>
          <div className="dashboard-panel-body"><p>Terminy zawodów i treningów pojawią się w Kalendarzu.</p></div>
          <div className="dashboard-panel-links">
            <a href={routeHref('kalendarz')}>Kalendarz <ChevronRight size={15} aria-hidden="true" /></a>
          </div>
        </section>
      </div>
      <ul className="dashboard-cards" aria-label="Asystent rozgrzewki">
        <WarmupTile />
      </ul>
      <div className="dashboard-information">
        <RecentActivity />
      </div>
    </div>
  )
}

export function TrainingDirectory() {
  return (
    <div className="dashboard">
      <BackLink />
      <h1 id="page-title" className="dashboard-heading" tabIndex={-1}><Target aria-hidden="true" /> Wszystkie treningi</h1>
      <TrainingCards heading="h2" includeWarmup />
      <div className="dashboard-panel-links">
        <a href="#/historia">Historia treningów <ChevronRight size={16} aria-hidden="true" /></a>
        <a href="#/rankingi">Rankingi TOP 10 <Trophy size={16} aria-hidden="true" /></a>
      </div>
    </div>
  )
}

export function Proposals() {
  return (
    <div className="dashboard">
      <BackLink />
      <h1 id="page-title" className="dashboard-heading" tabIndex={-1}><Dumbbell aria-hidden="true" /> Propozycje treningowe</h1>
      <ProposalLinks all />
    </div>
  )
}
