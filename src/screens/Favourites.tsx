import { Link } from 'react-router-dom'
import { Page } from '../components/Layout'
import { MealCard } from '../components/MealCards'
import { EmptyState } from '../components/ui'
import { latestPerDish } from '../lib/meals'
import { STICKERS } from '../lib/stickers'
import { useMeals } from '../state/contexts'

export function Favourites() {
  const { meals, loading } = useMeals()
  const favourites = latestPerDish(meals).filter((m) => m.verdict === 'another')

  return (
    <Page>
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-tight">Favourites</h1>
          <span className="text-sm text-muted">Everything you said ANOTHER! to.</span>
        </div>
        <img src={STICKERS.soGood} alt="" className="-my-3 size-24 shrink-0 object-contain" />
      </header>

      {favourites.map((m) => (
        <MealCard key={m.id} meal={m} />
      ))}

      {!loading && favourites.length === 0 && (
        <EmptyState sticker={STICKERS.another} title="No favourites yet">
          Pick <strong className="font-display font-extrabold condensed">ANOTHER!</strong> when something is a keeper and it lands here.{' '}
          <Link to="/add" className="font-semibold text-accent-ink">
            Log a meal
          </Link>
        </EmptyState>
      )}
    </Page>
  )
}
