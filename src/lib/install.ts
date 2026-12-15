// Chrome and Android fire `beforeinstallprompt` once, early, so we catch it at startup
// and let the Profile screen offer an "Install" button later. iOS has no prompt:
// there we explain Share → Add to Home Screen instead.

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    notify()
  })
}

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)

export const canPromptInstall = () => deferred !== null

export function subscribeInstall(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export async function promptInstall() {
  if (!deferred) return
  const event = deferred
  deferred = null
  notify()
  await event.prompt()
}
