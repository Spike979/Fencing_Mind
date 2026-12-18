import {
  Bell, BookOpenText, CalendarDays, ClipboardList, Dumbbell, Ellipsis, House, Settings, UserRound, X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { TacticsKnightIcon, TargetArrowIcon } from './DashboardIcons'
import type { ComponentType, SVGProps } from 'react'
import { isPlannedRoute, primaryRoute, routeHref, type Route } from '../navigation'

type NavIcon = ComponentType<SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }>
type NavItem = { route: Route; label: string; icon: NavIcon }

const start: NavItem = { route: '', label: 'Strona główna', icon: House }
const training: NavItem = { route: 'treningi', label: 'Treningi', icon: TargetArrowIcon }
const tactics: NavItem = { route: 'taktyka', label: 'Taktyka', icon: TacticsKnightIcon }
const academy: NavItem = { route: 'akademia', label: 'Akademia Szpady', icon: BookOpenText }
const diary: NavItem = { route: 'dziennik', label: 'Dziennik', icon: ClipboardList }
const calendar: NavItem = { route: 'kalendarz', label: 'Kalendarz', icon: CalendarDays }
const profile: NavItem = { route: 'profil', label: 'Profil zawodnika', icon: UserRound }
const settings: NavItem = { route: 'ustawienia', label: 'Ustawienia', icon: Settings }

const desktopGroups = [
  [start, training, academy, tactics, { route: 'propozycje', label: 'Propozycje treningowe', icon: Dumbbell } satisfies NavItem],
  [calendar, diary, profile],
  [settings],
]

const mobileItems = [{ ...start, label: 'Start' }, tactics, { ...academy, label: 'Akademia' }, diary]
const moreItems = [calendar, profile, { ...training, label: 'Wszystkie treningi' }, settings]

function Brand() {
  return (
    <a className="app-brand" href="#/" aria-label="Fencing Mind — strona główna">
      <img src={`${import.meta.env.BASE_URL}icons/fencing-mind-192.png`} width="64" height="64" alt="" />
      <span className="brand-wordmark">
        <span><b>FENCING</b><em>MIND</em></span>
        <small>Trening • Wiedza • Rozwój</small>
      </span>
    </a>
  )
}

function NavigationLink({ item, route, badge = false, onClick }: {
  item: NavItem
  route: Route
  badge?: boolean
  onClick?: () => void
}) {
  const { route: target, label, icon: Icon } = item
  const current = route === target ? 'page' : primaryRoute(route) === target ? 'location' : undefined
  return (
    <a href={routeHref(target)} aria-current={current} onClick={onClick}>
      <Icon aria-hidden="true" size={21} strokeWidth={1.75} />
      <span>{label}</span>
      {badge && isPlannedRoute(target) && <small className="nav-soon">Wkrótce</small>}
    </a>
  )
}

export function DesktopNavigation({ route }: { route: Route }) {
  return (
    <aside className="desktop-rail">
      <div className="desktop-rail-inner">
        <Brand />
        <nav className="desktop-navigation" aria-label="Nawigacja główna">
          {desktopGroups.map((group) => (
            <ul key={group[0].route} role="list">
              {group.map((item) => <li key={item.route}><NavigationLink item={item} route={route} /></li>)}
            </ul>
          ))}
        </nav>
      </div>
    </aside>
  )
}

/** Display-only athlete details for visual review. Not a saved profile or a ranking integration. */
const previewAthlete = { name: 'Alicja Świt', club: 'Piast Gliwice' }

export function AppHeader({ route }: { route: Route }) {
  return (
    <header className="app-header shell">
      <div className="mobile-brand"><Brand /></div>
      {route === '' && <h1 id="page-title" className="app-page-title" tabIndex={-1}><House aria-hidden="true" /> Strona główna</h1>}
      <div className="header-actions">
        <span className="header-notification" role="img" aria-label="Powiadomienia — funkcja w przygotowaniu"
          title="Powiadomienia — wkrótce"><Bell size={27} strokeWidth={1.75} aria-hidden="true" /></span>
        <span className="header-divider" aria-hidden="true" />
        <a className="profile-link" href={routeHref('profil')} aria-current={route === 'profil' ? 'page' : undefined}
          aria-label={`Profil zawodnika — podgląd: ${previewAthlete.name}, ${previewAthlete.club}`}>
          <span className="profile-label"><strong>{previewAthlete.name}</strong><small>{previewAthlete.club}</small></span>
          <span className="profile-avatar"><UserRound size={23} strokeWidth={1.7} aria-hidden="true" /></span>
        </a>
        <span className="ranking-placeholder" title="Pozycja PP pojawi się po podłączeniu zweryfikowanych danych sportowych"
          aria-label="Ranking Pucharu Polski: brak zweryfikowanych danych">PP: —</span>
      </div>
    </header>
  )
}

export function MobileNavigation({ route }: { route: Route }) {
  const sheet = useRef<HTMLDialogElement>(null)
  const [expanded, setExpanded] = useState(false)
  const activeSection = primaryRoute(route)
  const moreActive = moreItems.some((item) => item.route === activeSection) || activeSection === 'propozycje'

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)')
    function dismissOnDesktop() {
      if (desktop.matches) sheet.current?.close()
    }
    desktop.addEventListener('change', dismissOnDesktop)
    return () => desktop.removeEventListener('change', dismissOnDesktop)
  }, [])

  useEffect(() => { sheet.current?.close() }, [route])

  function showMore() {
    sheet.current?.showModal()
    setExpanded(true)
  }

  return (
    <>
      <nav className="mobile-navigation" aria-label="Nawigacja mobilna">
        <ul role="list">
          {mobileItems.map((item) => <li key={item.route}><NavigationLink item={item} route={route} /></li>)}
          <li>
            <button type="button" aria-haspopup="dialog" aria-controls="more-navigation" aria-expanded={expanded}
              aria-current={moreActive ? 'location' : undefined} onClick={showMore}>
              <Ellipsis size={22} aria-hidden="true" /><span>Więcej</span>
            </button>
          </li>
        </ul>
      </nav>
      <dialog ref={sheet} id="more-navigation" className="more-sheet" aria-labelledby="more-title"
        onClose={() => setExpanded(false)}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
        <div className="more-sheet-content">
          <header>
            <h2 id="more-title">Więcej</h2>
            <button className="icon-button" type="button" aria-label="Zamknij panel Więcej" autoFocus
              onClick={() => sheet.current?.close()}><X size={20} aria-hidden="true" /></button>
          </header>
          <nav aria-label="Więcej opcji">
            <ul role="list">
              {moreItems.map((item) => <li key={item.route}><NavigationLink item={item} route={route}
                onClick={() => sheet.current?.close()} badge /></li>)}
            </ul>
          </nav>
        </div>
      </dialog>
    </>
  )
}
