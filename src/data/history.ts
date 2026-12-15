import type { TrainingSession } from './model.ts'

const retentionMs = 7 * 24 * 60 * 60 * 1000
const refreshMs = 60 * 1000

export function hasSessionHistory(session: TrainingSession) {
  return session.module === 'go-no-go' || session.module === 'tablice-schultego' ||
    (session.module === 'stop-signal' && session.reaction?.mode === 'stop-screen')
}

export function isExpiredSession(session: TrainingSession, now: number) {
  return Number.isSafeInteger(session.completedAt) && session.completedAt >= 0 && session.completedAt < now - retentionMs
}

export function watchHistoryRefresh(refresh: () => void) {
  function refreshWhenVisible() {
    if (document.visibilityState === 'visible') refresh()
  }
  refresh()
  const timer = window.setInterval(refreshWhenVisible, refreshMs)
  document.addEventListener('visibilitychange', refreshWhenVisible)
  return () => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', refreshWhenVisible)
  }
}
