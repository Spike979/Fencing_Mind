export function watchSessionVisibility(page: Pick<Document, 'visibilityState' | 'addEventListener' | 'removeEventListener'>,
  lifecycle: EventTarget, pause: () => void) {
  function visibilityChanged() {
    if (page.visibilityState === 'hidden') pause()
  }
  page.addEventListener('visibilitychange', visibilityChanged)
  lifecycle.addEventListener('pagehide', pause)
  return () => {
    page.removeEventListener('visibilitychange', visibilityChanged)
    lifecycle.removeEventListener('pagehide', pause)
  }
}
