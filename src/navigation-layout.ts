export const defaultShortcuts = ['taktyka', 'akademia', 'dziennik'] as const
export const shortcutRoutes = [...defaultShortcuts, 'kalendarz', 'profil', 'rozgrzewka', 'treningi'] as const
export type Shortcut = typeof shortcutRoutes[number]

export function isNavigationLayout(value: unknown): value is Shortcut[] {
  return Array.isArray(value) && value.length === 3 && new Set(value).size === 3 &&
    value.every(route => shortcutRoutes.includes(route))
}

export function navigationLayout(value: unknown): Shortcut[] {
  return isNavigationLayout(value) ? value : [...defaultShortcuts]
}

export function remainingRoutes(shortcuts: Shortcut[]) {
  return shortcutRoutes.filter(key => !shortcuts.includes(key))
}
