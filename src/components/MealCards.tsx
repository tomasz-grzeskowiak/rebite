import { Link } from 'react-router-dom'
import { formatPrice, friendlyDate } from '../lib/format'
import { restaurantPath } from '../lib/paths'
import type { Meal } from '../lib/types'
import { useSettings } from '../state/contexts'
import { MealTile, Stars, VerdictChip } from './ui'

/** Full card for History and Favourites: whole card opens the meal, the restaurant name opens its page. */
export function MealCard({ meal }: { meal: Meal }) {
  const { settings } = useSettings()
  const price = formatPrice(meal.price, settings.currency)
  const meta = [friendlyDate(meal.orderedOn), meal.platform, price].filter(Boolean).join(' · ')
  return (
    <article className="relative flex flex-col gap-2.5 rounded-[20px] bg-surface p-3.5 shadow-card">
      <div className="flex items-start gap-3">
        <MealTile meal={meal} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-base font-semibold leading-snug">
            <Link to={`/meal/${meal.id}`} className="after:absolute after:inset-0 after:rounded-[20px]">
              {meal.name}
            </Link>
          </h3>
          <Link
            to={restaurantPath(meal.restaurant)}
            className="relative z-10 -my-1 self-start py-1 text-[13px] font-semibold text-accent-ink"
          >
            {meal.restaurant}
          </Link>
          <span className="text-xs text-muted">{meta}</span>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <VerdictChip verdict={meal.verdict} />
          <Stars rating={meal.rating} className="text-xs" />
        </div>
      </div>
      {meal.notes && <p className="rounded-xl bg-bg px-3 py-2.5 text-sm leading-relaxed">{meal.notes}</p>}
    </article>
  )
}

/** Compact row for Home's "Recently" list. */
export function MealRow({ meal }: { meal: Meal }) {
  return (
    <Link to={`/meal/${meal.id}`} className="flex items-center gap-3 rounded-[18px] bg-surface px-3 py-2">
      <MealTile meal={meal} size={44} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[15px] font-semibold">{meal.name}</span>
        <span className="truncate text-xs text-muted">
          {meal.restaurant} · {friendlyDate(meal.orderedOn)}
        </span>
      </span>
      <VerdictChip verdict={meal.verdict} />
    </Link>
  )
}

/** Small card for the horizontal "Worth another bite" strip. */
export function FavouriteTile({ meal }: { meal: Meal }) {
  return (
    <Link
      to={restaurantPath(meal.restaurant)}
      className="flex w-[150px] shrink-0 flex-col overflow-hidden rounded-[20px] bg-surface shadow-card"
    >
      <span className="relative flex h-20 items-center justify-center bg-accent-soft">
        {meal.photoUrl ? (
          <img src={meal.photoUrl} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
        ) : (
          <MealTile meal={meal} size={48} />
        )}
      </span>
      <span className="flex flex-col gap-0.5 px-3 pb-3 pt-2.5">
        <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{meal.name}</span>
        <span className="truncate text-xs text-muted">{meal.restaurant}</span>
        <Stars rating={meal.rating} className="text-xs" />
      </span>
    </Link>
  )
}
