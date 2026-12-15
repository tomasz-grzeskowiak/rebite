// Animated reactions must restart from frame one every time they show. A browser
// keeps one animation clock per image URL, so each play needs a URL of its own.
// We fetch each GIF once and hand out a fresh object URL per play: instant, offline
// once the service worker has it, and no repeat downloads.

const blobs = new Map<string, Blob>()
const pending = new Map<string, Promise<void>>()

export function preloadMedia(srcs: string[]) {
  for (const src of srcs) {
    if (blobs.has(src) || pending.has(src)) continue
    pending.set(
      src,
      fetch(src)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(r.statusText))))
        .then((b) => void blobs.set(src, b))
        .catch(() => undefined)
        .finally(() => pending.delete(src)),
    )
  }
}

/** A URL that plays `src` from the start. Call the returned `release` when done. */
export function freshPlayUrl(src: string): { url: string; release: () => void } {
  const blob = blobs.get(src)
  if (!blob) return { url: `${src}?play=${Date.now()}`, release: () => {} }
  const url = URL.createObjectURL(blob)
  return { url, release: () => URL.revokeObjectURL(url) }
}

/** Warm the plain stickers too, so toasts never pop in half-loaded. */
export function warmImages(srcs: string[]) {
  for (const src of srcs) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
  }
}
