import { Search, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Page } from '../components/Layout'
import { MealCard } from '../components/MealCards'
import { EmptyState, ErrorNote } from '../components/ui'
import { cx } from '../lib/cx'
import { daysAgo, monthLabel, norm } from '../lib/format'
import { STICKERS } from '../lib/stickers'
import type { Meal, Verdict } from '../lib/types'
import { useMeals } from '../state/contexts'

const PERIODS = [
  { value: 'all', label: 'Any time', days: Infinity },
  { value: '30', label: 'Last 30 days', days: 30 },
  { value: '90', label: 'Last 3 months', days: 90 },
  { value: '365', label: 'Last year', days: 365 },
]

function SelectChip({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  const active = value !== options[0].value
  return (
    <label className="relative shrink-0">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cx(
          'h-10 max-w-48 appearance-none truncate rounded-full px-3.5 text-sm font-semibold outline-none',
          active ? 'bg-ink text-bg' : 'border border-line bg-surface text-ink',
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function ToggleChip({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx('h-10 shrink-0 rounded-full px-3.5 text-sm font-semibold', active ? 'bg-ink text-bg' : 'border border-line bg-surface', className)}
    >
      {children}
    </button>
  )
}

export function History() {
  const { meals, restaurants, platforms, error } = useMeals()
  const [params] = useSearchParams()
  const [query, setQuery] = useState('')
  const [verdict, setVerdict] = useState<Verdict | 'all'>('all')
  const [topRated, setTopRated] = useState(false)
  const [restaurant, setRestaurant] = useState('all')
  const [platform, setPlatform] = useState('all')
  const [period, setPeriod] = useState('all')

  const filtered = useMemo(() => {
    const q = norm(query)
    const maxDays = PERIODS.find((p) => p.value === period)?.days ?? Infinity
    return meals.filter(
      (m) =>
        (!q || [m.name, m.restaurant, m.notes].some((f) => norm(f).includes(q))) &&
        (verdict === 'all' || m.verdict === verdict) &&
        (!topRated || m.rating >= 4) &&
        (restaurant === 'all' || norm(m.restaurant) === norm(restaurant)) &&
        (platform === 'all' || norm(m.platform ?? '') === norm(platform)) &&
        daysAgo(m.orderedOn) <= maxDays,
    )
  }, [meals, query, verdict, topRated, restaurant, platform, period])

  const groups = useMemo(() => {
    const out: { month: string; meals: Meal[] }[] = []
    for (const m of filtered) {
      const month = monthLabel(m.orderedOn)
      const last = out[out.length - 1]
      if (last?.month === month) last.meals.push(m)
      else out.push({ month, meals: [m] })
    }
    return out
  }, [filtered])

  const anyFilter = query || verdict !== 'all' || topRated || restaurant !== 'all' || platform !== 'all' || period !== 'all'
  const clear = () => {
    setQuery('')
    setVerdict('all')
    setTopRated(false)
    setRestaurant('all')
    setPlatform('all')
    setPeriod('all')
  }

  return (
    <Page>
      <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-tight">History</h1>

      <label className="flex h-[52px] items-center gap-2.5 rounded-full bg-surface px-[18px] shadow-card focus-within:ring-2 focus-within:ring-accent">
        <Search size={20} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus={params.get('search') === '1'}
          placeholder="Search meals, restaurants, notes"
          aria-label="Search meals, restaurants, notes"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="-mr-2 flex size-11 items-center justify-center">
            <X size={18} aria-hidden />
          </button>
        )}
      </label>

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5" role="group" aria-label="Filters">
        <ToggleChip
          active={verdict === 'another'}
          onClick={() => setVerdict(verdict === 'another' ? 'all' : 'another')}
          className={cx('font-display text-[17px] font-extrabold tracking-wide condensed', verdict === 'another' && 'bg-accent! text-white!')}
        >
          ANOTHER!
        </ToggleChip>
        <ToggleChip active={verdict === 'maybe'} onClick={() => setVerdict(verdict === 'maybe' ? 'all' : 'maybe')}>
          Maybe
        </ToggleChip>
        <ToggleChip active={verdict === 'never'} onClick={() => setVerdict(verdict === 'never' ? 'all' : 'never')}>
          Never again
        </ToggleChip>
        <ToggleChip active={topRated} onClick={() => setTopRated(!topRated)}>
          4★ and up
        </ToggleChip>
        <SelectChip
          label="Restaurant"
          value={restaurant}
          onChange={setRestaurant}
          options={[{ value: 'all', label: 'Restaurant' }, ...restaurants.map((r) => ({ value: r, label: r }))]}
        />
        <SelectChip
          label="Platform"
          value={platform}
          onChange={setPlatform}
          options={[{ value: 'all', label: 'Platform' }, ...platforms.map((p) => ({ value: p, label: p }))]}
        />
        <SelectChip label="Date" value={period} onChange={setPeriod} options={PERIODS.map(({ value, label }) => ({ value, label }))} />
      </div>

      {error && <ErrorNote>Couldn't load your meals: {error}</ErrorNote>}

      {groups.map((g) => (
        <section key={g.month} className="flex flex-col gap-3">
          <h2 className="mt-1 text-xs font-semibold uppercase tracking-[0.08em] text-muted">{g.month}</h2>
          {g.meals.map((m) => (
            <MealCard key={m.id} meal={m} />
          ))}
        </section>
      ))}

      {filtered.length === 0 && meals.length > 0 && (
        <EmptyState sticker={STICKERS.thinking} title="Hmm… nothing here.">
          <button type="button" onClick={clear} className="font-semibold text-accent-ink">
            Clear search and filters
          </button>
        </EmptyState>
      )}
      {meals.length === 0 && !error && (
        <EmptyState sticker={STICKERS.thinking} title="No bites yet.">
          Everything you log shows up here, newest first.
        </EmptyState>
      )}
      {anyFilter && filtered.length > 0 && (
        <button type="button" onClick={clear} className="self-center py-2 text-sm font-semibold text-accent-ink">
          Clear search and filters
        </button>
      )}
    </Page>
  )
}
