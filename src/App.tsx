import { navigationLayout } from './navigation-layout'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AppHeader, DesktopNavigation, MobileNavigation } from './components/AppNavigation'
import { LanguageContext, useLanguageSetting } from './use-language'
import { LanguageProfile } from './components/LanguageProfile'
import { BackLink } from './components/controls'
import { History } from './components/History'
import { Home, Proposals, TrainingDirectory } from './components/Home'
import { Settings } from './components/Settings'
import { GoRankings, Rankings } from './components/Rankings'
import { UpdateBanner } from './components/PwaUpdate'
import { pruneHistory } from './data/db'
import { watchHistoryRefresh } from './data/history'
import { useSetting } from './data/use-setting'
import { Schulte } from './modules/Schulte'
import { GoNoGo, StopSignal } from './modules/ReactionModules'
import { Movement } from './modules/Movement'
import { holdTrainingRoute } from './modules/training-navigation'
import { isPlannedRoute, plannedPages, type PlannedRoute, type Route } from './navigation'
import { usePwa } from './pwa'
import './dashboard.css'
import './design-system.css'

function warmup(name:keyof typeof import('./modules/Warmup')) {
  return lazy(async () => ({ default:(await import('./modules/Warmup'))[name] }))
}

const pages = {
  'rozgrzewka-audio': lazy(() => import('./modules/audio/Preview')),
  '': Home,
  'go-no-go': GoNoGo,
  'reakcje-ruchowe': Movement,
  'tablice-schultego': Schulte,
  'stop-signal': StopSignal,
  historia: History,
  rankingi: Rankings,
  'rankingi-go': GoRankings,
  treningi: TrainingDirectory,
  propozycje: Proposals,
  rozgrzewka: warmup('Warmup'),
  'rozgrzewka-cwiczenia': warmup('WarmupExercises'),
  'rozgrzewka-mysli': warmup('WarmupThoughts'),
  'rozgrzewka-kreator': warmup('WarmupCreator'),
  'rozgrzewka-zapisane': warmup('WarmupSaved'),
  'rozgrzewka-mental': warmup('WarmupMental'),
} as const

function currentRoute(): Route {
  const path = location.hash.replace(/^#\/?/, '')
  if (path === 'profil' || path === 'ustawienia' || isPlannedRoute(path) || Object.hasOwn(pages, path)) return path as Route
  return ''
}

function PlannedPage({ route }: { route: PlannedRoute }) {
  const { title, description } = plannedPages[route]
  return (
    <div className="config-page">
      <BackLink />
      <header className="page-heading"><h1 id="page-title" tabIndex={-1}>{title}</h1></header>
      <section className="dashboard-panel planned-panel" aria-label="Dostępność">
        <p><strong>Wkrótce</strong></p>
        <p>{description}</p>
        {route === 'dziennik' && <a className="secondary-button" href="#/historia">Otwórz historię treningów</a>}
      </section>
    </div>
  )
}

export function App() {
  const [route, setRoute] = useState(currentRoute)
  const previous = useRef(route)
  const { value, loading, error, save, reload } = useSetting('preferences')
  const pwa = usePwa()
  const language = useLanguageSetting()
  const shortcuts = navigationLayout(value?.shortcuts)
  const readsHistory = route === '' || route === 'historia'
  let page
  if (route === 'profil') {
    page = <LanguageProfile language={language} />
  } else if (route === 'ustawienia') {
    page = <Settings preferences={value} loading={loading} error={error} save={save} pwa={pwa} onRestored={() => { reload(); language.restored() }} />
  } else if (isPlannedRoute(route)) {
    page = <PlannedPage route={route} />
  } else {
    const Page = pages[route]
    page = <Page key={route} />
  }

  useEffect(() => {
    function updateRoute() {
      if (!holdTrainingRoute(location.href)) setRoute(currentRoute())
    }
    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  useEffect(() => {
    if (readsHistory) return
    return watchHistoryRefresh(() => { void pruneHistory().catch(() => undefined) })
  }, [readsHistory])

  useLayoutEffect(() => {
    if (previous.current === route) return
    previous.current = route
    window.scrollTo(0, 0)
    document.getElementById('page-title')?.focus({ preventScroll: true })
  }, [route])

  if (!language.form) return (
    <div className="app app-frame fm-theme">
      <main className="col-span-full">
        {language.loading ? <p role="status">Wczytywanie ustawień…</p> : <LanguageProfile language={language} />}
      </main>
    </div>
  )

  return (
    <LanguageContext value={language.form}>
      <div className={value.reducedMotion ? 'app app-frame fm-theme reduce-motion' : 'app app-frame fm-theme'}>
        <a className="skip-content" href="#page-content" onClick={(event) => {
          event.preventDefault()
          document.getElementById('page-content')?.focus()
        }}>Przejdź do treści</a>
        <DesktopNavigation route={route} shortcuts={shortcuts} />
        <div className="app-workspace">
          <AppHeader route={route} />
          <main className="shell site-main" id="page-content" tabIndex={-1}>
            <UpdateBanner pwa={pwa} />
            <Suspense fallback={<p role="status">Wczytywanie…</p>}>{page}</Suspense>
          </main>
        </div>
        <MobileNavigation route={route} shortcuts={shortcuts} />
      </div>
    </LanguageContext>
  )
}
