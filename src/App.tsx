import { Settings2 } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { History } from './components/History'
import { Home } from './components/Home'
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
import { usePwa } from './pwa'

const pages = {
  '': Home,
  'go-no-go': GoNoGo,
  'reakcje-ruchowe': Movement,
  'tablice-schultego': Schulte,
  'stop-signal': StopSignal,
  historia: History,
  rankingi: Rankings,
  'rankingi-go': GoRankings,
} as const

type Route = keyof typeof pages | 'ustawienia'

function currentRoute(): Route {
  const path = location.hash.replace(/^#\/?/, '')
  if (path === 'ustawienia' || Object.hasOwn(pages, path)) return path as Route
  return ''
}

export function App() {
  const [route, setRoute] = useState(currentRoute)
  const previous = useRef(route)
  const { value, loading, error, save, reload } = useSetting('preferences')
  const pwa = usePwa()
  const Page = route === 'ustawienia' ? undefined : pages[route]
  const showingHistory = route === 'historia'

  useEffect(() => {
    function updateRoute() {
      if (!holdTrainingRoute(location.href)) setRoute(currentRoute())
    }
    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  useEffect(() => {
    if (showingHistory) return
    return watchHistoryRefresh(() => { void pruneHistory().catch(() => undefined) })
  }, [showingHistory])

  useLayoutEffect(() => {
    if (previous.current === route) return
    previous.current = route
    window.scrollTo(0, 0)
    document.getElementById('page-title')?.focus({ preventScroll: true })
  }, [route])

  return (
    <div className={value.reducedMotion ? 'app reduce-motion' : 'app'}>
      <header className="site-header">
        <div className="shell header-layout">
          <a className="brand" href="#/" aria-label="Fencing Mind — ekran główny">
            <img src={`${import.meta.env.BASE_URL}icons/fencing-mind-brand.png`} width="38" height="38" alt="" />
            <span>FENCING <em>MIND</em></span>
          </a>
          <a className="settings-link" href="#/ustawienia" aria-label="Ustawienia"
            aria-current={route === 'ustawienia' ? 'page' : undefined}>
            <Settings2 size={19} strokeWidth={1.8} aria-hidden="true" /><span>Ustawienia</span>
          </a>
        </div>
      </header>
      <main className="shell site-main">
        <UpdateBanner pwa={pwa} />
        {Page ? <Page key={route} /> : <Settings preferences={value} loading={loading} error={error} save={save}
          pwa={pwa} onRestored={reload} />}
      </main>
    </div>
  )
}
