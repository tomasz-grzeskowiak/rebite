import { Utensils } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../lib/cx'
import { MAX_RATING, type Meal, type Verdict } from '../lib/types'

export function VerdictChip({ verdict, size = 'sm' }: { verdict: Verdict; size?: 'sm' | 'md' }) {
  const pad = size === 'sm' ? 'h-6 px-2.5' : 'h-8 px-3'
  if (verdict === 'another')
    return (
      <span
        className={cx(
          pad,
          'inline-flex shrink-0 items-center rounded-full bg-accent font-display font-extrabold tracking-wide text-white condensed',
          size === 'sm' ? 'text-[13px]' : 'text-base',
        )}
      >
        ANOTHER!
      </span>
    )
  return (
    <span
      className={cx(
        pad,
        'inline-flex shrink-0 items-center rounded-full font-semibold',
        size === 'sm' ? 'text-xs' : 'text-sm',
        verdict === 'maybe' ? 'bg-sand text-ink' : 'bg-never text-never-ink',
      )}
    >
      {verdict === 'maybe' ? 'Maybe' : 'Never again'}
    </span>
  )
}

/** A saved score, like "★ 8/10". Ten separate stars would be too wide and too hard to count in a list. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cx('whitespace-nowrap text-star-ink', className)} role="img" aria-label={`${rating} of ${MAX_RATING} stars`}>
      ★ <span className="font-bold">{rating}</span>/{MAX_RATING}
    </span>
  )
}

const TILE = {
  another: 'bg-accent-soft text-accent-ink',
  maybe: 'bg-sand text-star-ink',
  never: 'bg-tile text-muted',
}

export function MealTile({ meal, size = 56 }: { meal: Pick<Meal, 'photoUrl' | 'verdict'>; size?: number }) {
  const style = { width: size, height: size }
  if (meal.photoUrl)
    return <img src={meal.photoUrl} alt="" style={style} className="shrink-0 rounded-2xl object-cover" loading="lazy" />
  return (
    <span style={style} className={cx('flex shrink-0 items-center justify-center rounded-2xl', TILE[meal.verdict])}>
      <Utensils size={Math.round(size * 0.45)} strokeWidth={1.9} aria-hidden />
    </span>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-display text-xl font-bold">{children}</h2>
      {action}
    </div>
  )
}

export function EmptyState({ sticker, title, children }: { sticker: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
      <img src={sticker} alt="" className="size-44 object-contain" />
      <p className="font-display text-xl font-bold">{title}</p>
      {children && <div className="max-w-xs text-[15px] leading-relaxed text-muted">{children}</div>}
    </div>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent-ink">
      {children}
    </p>
  )
}
