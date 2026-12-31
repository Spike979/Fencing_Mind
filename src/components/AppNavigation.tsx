import {
  ArrowDown, ArrowUp, Bell, BookOpenText, CalendarDays, ClipboardList, Dumbbell, Ellipsis, House, Settings, UserRound, X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { athleteLabel, profileTitle } from '../language'
import { useLanguage } from '../use-language'
import { TacticsKnightIcon, TargetArrowIcon } from './DashboardIcons'
import type { ComponentType, SVGProps } from 'react'
import { isPlannedRoute, primaryRoute, routeHref, type Route } from '../navigation'
import { defaultShortcuts, isNavigationLayout, remainingRoutes, shortcutRoutes, type Shortcut } from '../navigation-layout'
import { SelectField } from './controls'

type NavIcon = ComponentType<SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }>
type NavItem = { route: Route; label: string; icon: NavIcon }

const start: NavItem = { route: '', label: 'Strona główna', icon: House }
const training: NavItem = { route: 'treningi', label: 'Treningi', icon: TargetArrowIcon }
const tactics: NavItem = { route: 'taktyka', label: 'Taktyka', icon: TacticsKnightIcon }
const academy: NavItem = { route: 'akademia', label: 'Akademia Szpady', icon: BookOpenText }
const diary: NavItem = { route: 'dziennik', label: 'Dziennik', icon: ClipboardList }
const calendar: NavItem = { route: 'kalendarz', label: 'Kalendarz', icon: CalendarDays }
const profile: NavItem = { route: 'profil', label: 'Mój profil', icon: UserRound }
const settings: NavItem = { route: 'ustawienia', label: 'Ustawienia', icon: Settings }

const choices: Record<Shortcut, NavItem> = {
  taktyka: tactics,
  akademia: { ...academy, label: 'Akademia' },
  dziennik: diary,
  kalendarz: calendar,
  profil: { ...profile, label: 'Profil' },
  rozgrzewka: { route: 'rozgrzewka', label: 'Rozgrzewka', icon: Dumbbell },
  treningi: { ...training, label: 'Wszystkie treningi' },
}
const home = { ...start, label: 'Start' }
const proposals: NavItem = { route: 'propozycje', label: 'Propozycje treningowe', icon: Dumbbell }
type NavigationProps = { route: Route; shortcuts: Shortcut[] }

function remaining(shortcuts: Shortcut[]) {
  return remainingRoutes(shortcuts).map(key => choices[key])
}

function compactLabel(item: NavItem) {
  return item.route === 'treningi' ? 'Treningi' : item.label
}

export function NavigationSettings({ shortcuts, onChange }: {
  shortcuts: Shortcut[]
  onChange: (items: Shortcut[]) => void
}) {
  const form = useLanguage()
  function move(index: number, offset: number) {
    const next = [...shortcuts]
    const target = index + offset
    next[index] = shortcuts[target]
    next[target] = shortcuts[index]
    onChange(next)
  }

  return (
    <section className="panel shortcut-settings" aria-labelledby="shortcuts-title">
      <h2 id="shortcuts-title">Pasek nawigacji</h2>
      <ul className="shortcut-preview" aria-label="Podgląd paska nawigacji">
        {[home, ...shortcuts.map(key => choices[key]), { label: 'Więcej', icon: Ellipsis, route: 'ustawienia' } satisfies NavItem].map(item => (
          <li key={item.route}><item.icon size={22} aria-hidden="true" />{compactLabel(item)}</li>
        ))}
      </ul>
      <p className="offline-message">Wybierz trzy skróty. Strzałkami zmienisz kolejność. Zmiany zapisują się automatycznie.</p>
      {shortcuts.map((key, index) => (
        <div className="shortcut-row" key={index}>
          <SelectField label={'Skrót ' + (index + 1)} hideLabel value={key}
            onChange={value => {
              const next = shortcuts.map((entry, position) => position === index ? value : entry)
              if (isNavigationLayout(next)) onChange(next)
            }}>
            {shortcutRoutes.filter(route => route === key || !shortcuts.includes(route)).map(route => (
              <option key={route} value={route}>{route === 'profil' ? profileTitle[form] : choices[route].label}</option>
            ))}
          </SelectField>
          <button type="button" className="icon-button" disabled={index === 0}
            aria-label={'Przesuń w górę: ' + choices[key].label} onClick={() => move(index, -1)}><ArrowUp size={18} /></button>
          <button type="button" className="icon-button" disabled={index === shortcuts.length - 1}
            aria-label={'Przesuń w dół: ' + choices[key].label} onClick={() => move(index, 1)}><ArrowDown size={18} /></button>
        </div>
      ))}
      <button type="button" className="secondary-button" onClick={() => onChange([...defaultShortcuts])}>
        Przywróć domyślny układ
      </button>
    </section>
  )
}

export function Brand() {
  return (
    <a className="app-brand" href="#/" aria-label="Fencing Mind — strona główna">
      <span className="brand-wordmark">
        <span><b>FENCING</b> <em>MIND</em></span>
        <small>Trening • Wiedza • Rozwój</small>
      </span>
    </a>
  )
}

function NavigationLink({ item, route, badge = false, compact = false, onClick }: {
  item: NavItem
  route: Route
  badge?: boolean
  compact?: boolean
  onClick?: () => void
}) {
  const { route: target, label, icon: Icon } = item
  const form = useLanguage()
  const current = route === target ? 'page' : primaryRoute(route) === target ? 'location' : undefined
  return (
    <a href={routeHref(target)} aria-label={target === 'profil' ? profileTitle[form] : label} aria-current={current} onClick={onClick}>
      <Icon aria-hidden="true" size={21} strokeWidth={1.75} />
      <span>{compact ? compactLabel(item) : target === 'profil' ? profileTitle[form] : label}</span>
      {badge && isPlannedRoute(target) && <small className="nav-soon">Wkrótce</small>}
    </a>
  )
}

export function DesktopNavigation({ route, shortcuts }: NavigationProps) {
  const desktopGroups = [
    [start, ...shortcuts.map(key => choices[key])],
    [...remaining(shortcuts), proposals],
    [settings],
  ]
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

export function AppHeader({ route }: { route: Route }) {
  const form = useLanguage()
  return (
    <header className="app-header shell">
      <div className="mobile-brand"><Brand /></div>
      {route === '' && <h1 id="page-title" className="app-page-title" tabIndex={-1}><House aria-hidden="true" /> Strona główna</h1>}
      <div className="header-actions">
        <span className="header-notification" role="img" aria-label="Powiadomienia — funkcja w przygotowaniu"
          title="Powiadomienia — wkrótce"><Bell size={27} strokeWidth={1.75} aria-hidden="true" /></span>
        <span className="header-divider" aria-hidden="true" />
        <a className="profile-link" href={routeHref('profil')} aria-current={route === 'profil' ? 'page' : undefined}
          aria-label={profileTitle[form]}>
          <span className="profile-label"><strong>Mój profil</strong><small>{athleteLabel[form]}</small></span>
          <span className="profile-avatar"><UserRound size={23} strokeWidth={1.7} aria-hidden="true" /></span>
        </a>
        <span className="ranking-placeholder" title="Pozycja PP pojawi się po podłączeniu zweryfikowanych danych sportowych"
          aria-label="Ranking Pucharu Polski: brak zweryfikowanych danych">PP: —</span>
      </div>
    </header>
  )
}

export function MobileNavigation({ route, shortcuts }: NavigationProps) {
  const mobileItems = [home, ...shortcuts.map(key => choices[key])]
  const moreItems = [...remaining(shortcuts), settings]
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
          {mobileItems.map((item) => <li key={item.route}><NavigationLink compact item={item} route={route} /></li>)}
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
