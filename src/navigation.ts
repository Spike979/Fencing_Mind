import { modules, type ModuleId } from './modules/catalog'

export const plannedPages = {
  akademia: { title: 'Akademia Szpady', description: 'Materiały o technice i ćwiczeniach pojawią się w Akademii.' },
  taktyka: { title: 'Taktyka', description: 'Tu pojawią się scenariusze taktyczne do pracy na planszy.' },
  kalendarz: { title: 'Kalendarz', description: 'Tu pojawią się terminy treningów i zawodów.' },
  dziennik: { title: 'Dziennik', description: 'Tu będzie można prowadzić notatki z treningów.' },
} as const

export type PlannedRoute = keyof typeof plannedPages
export type Route = '' | ModuleId | PlannedRoute | 'treningi' | 'propozycje' | 'historia' |
  'rankingi' | 'rankingi-go' | 'profil' | 'ustawienia' | 'rozgrzewka' | 'rozgrzewka-cwiczenia' | 'rozgrzewka-mysli' | 'rozgrzewka-kreator' | 'rozgrzewka-zapisane' | 'rozgrzewka-mental' | 'rozgrzewka-audio'

export function isModuleRoute(route: string): route is ModuleId {
  return Object.hasOwn(modules, route)
}

export function isPlannedRoute(route: string): route is PlannedRoute {
  return Object.hasOwn(plannedPages, route)
}

export function routeHref(route: Route) {
  return `#/${route}`
}

export function primaryRoute(route: Route) {
  if (isModuleRoute(route) || route === 'rankingi' || route === 'rankingi-go') return 'treningi'
  if (route.startsWith('rozgrzewka')) return 'rozgrzewka'
  if (route === 'historia') return 'dziennik'
  return route
}
