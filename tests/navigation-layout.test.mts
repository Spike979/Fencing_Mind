import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultShortcuts, navigationLayout, remainingRoutes, shortcutRoutes } from '../src/navigation-layout.ts'
import { backupFormat, parseBackup } from '../src/data/backup.ts'

test('Każdy układ pozostawia dokładnie cztery inne skróty w menu Więcej', () => {
  let count = 0
  for (const first of shortcutRoutes) {
    for (const second of shortcutRoutes) {
      for (const third of shortcutRoutes) {
        const chosen = [first, second, third]
        if (new Set(chosen).size !== 3) continue
        assert.deepEqual(navigationLayout(chosen), chosen)
        const rest = remainingRoutes(chosen)
        assert.equal(rest.length, 4)
        assert.deepEqual(new Set([...chosen, ...rest]), new Set(shortcutRoutes))
        count++
      }
    }
  }
  assert.equal(count, 210)
})

test('Brak, powtórzenie i nieznane trasy przywracają domyślne skróty', () => {
  for (const value of [undefined, null, {}, [], ['a'], [...defaultShortcuts, 'profil'],
    ['profil', 'profil', 'treningi'], ['', 'ustawienia', 'profil'], ['profil', 'x', 'treningi']]) {
    assert.deepEqual(navigationLayout(value), defaultShortcuts)
  }
})

test('Kopia v1 z wcześniejszymi preferencjami i z nowym paskiem', () => {
  function restore(shortcuts?: string[]) {
    const settings = { preferences: { reducedMotion: true, rewardSounds: false, shortcuts } }
    return parseBackup(JSON.stringify({
      format: backupFormat, version: 1, exportedAt: new Date().toISOString(),
      data: { settings, presets: [], sessions: [], archivedSessions: [], rankings: [] },
    })).data.settings.preferences
  }
  assert.deepEqual(navigationLayout(restore()?.shortcuts), defaultShortcuts)
  const custom = ['profil', 'treningi', 'rozgrzewka']
  assert.deepEqual(restore(custom)?.shortcuts, custom)
  assert.throws(() => restore(['profil', 'profil', 'treningi']))
})
