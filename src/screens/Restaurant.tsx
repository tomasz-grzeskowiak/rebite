import { ChevronLeft, ExternalLink, Plus, RotateCcw } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { EmptyState, Stars, VerdictChip } from '../components/ui'
import { friendlyDate, recentDistinct, relativeDate } from '../lib/format'
import { dishesAt, type Dish } from '../lib/meals'
import { linkLabel } from '../lib/share'
import { STICKERS } from '../lib/stickers'
import type { Verdict } from '../lib/types'
import { useMeals } from '../state/contexts'

const SECTIONS: { verdict: Verdict; title: string }[] = [
  { verdict: 'another', title: 'Order these again' },
  { verdict: 'maybe', title: 'Maybe' },
  { verdict: 'never', title: 'Skip' },
]

function DishCard({ dish }: { dish: Dish }) {
  const dates = dish.orders.slice(0, 3).map((o) => friendlyDate(o.orderedOn))
  return (
    <article className="flex flex-col gap-2 rounded-[20px] bg-surface p-3.5 shadow-card">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className={dish.verdict === 'never' ? 'font-semibold line-through decoration-accent-ink' : 'font-semibold'}>
          <Link to={`/meal/${dish.latest.id}`}>{dish.name}</Link>
        </h3>
        {dish.verdict === 'never' ? <VerdictChip verdict="never" /> : <Stars rating={dish.latest.rating} className="text-xs" />}
      </div>
      <span className="text-xs text-muted">
        {dish.orders.length > 1 ? `Ordered ${dish.orders.length}× · ` : ''}
        {dates.join(', ')}
      </span>
      {dish.note && <p className="rounded-xl bg-bg px-3 py-2.5 text-sm leading-relaxed">{dish.note}</p>}
      {dish.verdict !== 'never' && (
        <Link
          to={`/add?from=${dish.latest.id}`}
          className="-mb-1 flex h-10 items-center gap-1.5 self-start text-[13px] font-semibold text-accent-ink"
        >
          <RotateCcw size={15} aria-hidden /> Log it again
        </Link>
      )}
    </article>
  )
}

export function Restaurant() {
  const { name = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { meals, loading } = useMeals()
  const dishes = dishesAt(meals, name)
  const orders = dishes.flatMap((d) => d.orders).sort((a, b) => b.orderedOn.localeCompare(a.orderedOn))
  const title = orders[0]?.restaurant ?? name
  const usualPlatform = recentDistinct(orders, (m) => m.platform)[0]
  const orderLink = orders.find((o) => o.orderUrl)?.orderUrl
  const facts = [
    `${orders.length} order${orders.length === 1 ? '' : 's'}`,
    orders[0] && `last ${relativeDate(orders[0].orderedOn)}`,
    usualPlatform && `usually via ${usualPlatform}`,
  ].filter(Boolean)

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-3.5 px-5 pb-[calc(100px+env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))]">
      <button
        type="button"
        onClick={() => (location.key !== 'default' ? navigate(-1) : navigate('/history'))}
        aria-label="Back"
        className="-ml-2.5 flex size-11 items-center justify-center rounded-full"
      >
        <ChevronLeft size={24} strokeWidth={2.2} aria-hidden />
      </button>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[32px] font-extrabold leading-tight tracking-tight">{title}</h1>
        {orders.length > 0 && <span className="text-sm text-muted">{facts.join(' · ')}</span>}
      </div>

      {orderLink ? (
        <a
          href={orderLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-bold text-bg"
        >
          <ExternalLink size={18} strokeWidth={2.4} aria-hidden /> Order again on {linkLabel(orderLink)}
        </a>
      ) : (
        orders.length > 0 && (
          <p className="rounded-2xl border border-dashed border-line px-4 py-3 text-[13px] leading-relaxed text-muted">
            Add the restaurant's Wolt or Uber Eats link to an order (or share it to ReBite from the app) and an{' '}
            <span className="font-semibold text-ink">Order again</span> button will show up here.
          </p>
        )
      )}

      {SECTIONS.map(({ verdict, title: sectionTitle }) => {
        const list = dishes.filter((d) => d.verdict === verdict)
        if (!list.length) return null
        return (
          <section key={verdict} className="flex flex-col gap-3">
            <h2 className="mt-1.5 flex items-center gap-2 font-display text-[19px] font-bold">
              {sectionTitle}
              {verdict === 'another' && <VerdictChip verdict="another" />}
            </h2>
            {list.map((d) => (
              <DishCard key={d.name} dish={d} />
            ))}
          </section>
        )
      })}

      {!loading && orders.length === 0 && (
        <EmptyState sticker={STICKERS.thinking} title="Nothing from here yet">
          Log your first order from {title} and your tips will show up here.
        </EmptyState>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3">
        <Link
          to={`/add?restaurant=${encodeURIComponent(title)}`}
          className="mx-auto flex h-14 max-w-md items-center justify-center gap-2 rounded-full bg-accent text-[17px] font-bold text-white shadow-[0_8px_18px_rgba(194,80,46,0.28)]"
        >
          <Plus size={20} strokeWidth={2.6} aria-hidden /> Log an order from here
        </Link>
      </div>
    </div>
  )
}
