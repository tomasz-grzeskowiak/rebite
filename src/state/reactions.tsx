import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { freshPlayUrl, preloadMedia, warmImages } from '../lib/media'
import { ANOTHER_GIF, DELICIOUS_GIF, STICKERS } from '../lib/stickers'
import { ReactionContext, useSettings, type ReactionKind } from './contexts'

interface Reaction {
  kind: ReactionKind
  /** Changes on every show, so timers reset even for the same kind. */
  key: number
  detail?: string
  /** Image to show; an object URL for animations, released on close. */
  src: string
  release: () => void
}

const DURATION: Record<ReactionKind, number> = { another: 2600, good: 2400, maybe: 1800, never: 1800, saved: 1600 }

const TOASTS: Record<Exclude<ReactionKind, 'another'>, { title: string; text: string }> = {
  good: { title: 'Ten out of ten!', text: 'Sounds like a keeper.' },
  maybe: { title: 'Hmm… a maybe.', text: 'Add a note so future you knows why.' },
  never: { title: 'Never again. Noted.', text: "We'll flag it next time you open this restaurant." },
  saved: { title: 'Bite saved', text: '' },
}

/** Still sticker for each reaction, and the animation that replaces it when motion is allowed. */
const MEDIA: Record<ReactionKind, { still: string; animated?: string }> = {
  another: { still: STICKERS.anotherKitchen, animated: ANOTHER_GIF },
  good: { still: STICKERS.soGood, animated: DELICIOUS_GIF },
  maybe: { still: STICKERS.thinking },
  never: { still: STICKERS.neverAgain },
  saved: { still: STICKERS.ordered },
}

/** A short buzz on Android for the big moments; iOS browsers ignore it. */
const HAPTICS: Partial<Record<ReactionKind, number | number[]>> = { another: [30, 60, 90], good: 20 }

function usePrefersReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setReduced(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return reduced
}

export function ReactionProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings()
  const reducedMotion = usePrefersReducedMotion()
  const [current, setCurrent] = useState<Reaction | null>(null)
  const counter = useRef(0)

  useEffect(() => {
    if (!settings.reactions) return
    warmImages(Object.values(MEDIA).map((m) => m.still))
    if (!reducedMotion) preloadMedia([ANOTHER_GIF, DELICIOUS_GIF])
  }, [settings.reactions, reducedMotion])

  const show = useCallback(
    (kind: ReactionKind, detail?: string) => {
      if (!settings.reactions) return
      counter.current += 1
      const { still, animated } = MEDIA[kind]
      const media = animated && !reducedMotion ? freshPlayUrl(animated) : { url: still, release: () => {} }
      const buzz = HAPTICS[kind]
      if (buzz && !reducedMotion) navigator.vibrate?.(buzz)
      setCurrent((prev) => {
        prev?.release()
        return { kind, key: counter.current, detail, src: media.url, release: media.release }
      })
    },
    [settings.reactions, reducedMotion],
  )

  const close = useCallback(() => {
    setCurrent((prev) => {
      prev?.release()
      return null
    })
  }, [])

  useEffect(() => {
    if (!current) return
    const timer = window.setTimeout(close, DURATION[current.kind])
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [current, close])

  return (
    <ReactionContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="sr-only">
        {current ? (current.kind === 'another' ? 'ANOTHER! Added to Favourites.' : TOASTS[current.kind].title) : ''}
      </div>
      {current?.kind === 'another' && (
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="rb-fade fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-[rgba(28,21,18,0.92)] px-6 backdrop-blur-sm"
        >
          <span className="rb-pop block overflow-hidden rounded-[28px] bg-[#3A2418] shadow-[0_0_0_6px_#F2A33A,0_24px_60px_rgba(0,0,0,0.45)]">
            <img key={current.key} src={current.src} alt="" className="block aspect-[439/389] h-auto w-[min(340px,82vw)]" />
          </span>
          <span className="flex flex-col gap-1.5 text-center text-[#F6ECE0]">
            <span className="font-display text-[22px] font-bold">A keeper. Added to Favourites.</span>
            <span className="text-sm text-[#D9C9B6]">Tap anywhere to keep going</span>
          </span>
        </button>
      )}
      {current && current.kind !== 'another' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(104px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md px-4">
          <button
            type="button"
            onClick={close}
            className="rb-up pointer-events-auto flex w-full items-center gap-3 rounded-[22px] bg-surface p-2 pr-4 text-left shadow-[0_12px_32px_rgba(42,29,23,0.22)]"
          >
            <img key={current.key} src={current.src} alt="" className="rb-pop size-[84px] shrink-0 object-contain" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <strong className="font-display text-lg">{TOASTS[current.kind].title}</strong>
              <span className="text-sm text-muted">{current.detail ?? TOASTS[current.kind].text}</span>
            </span>
          </button>
        </div>
      )}
    </ReactionContext.Provider>
  )
}
