import { KeyRound, Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Page } from '../components/Layout'
import { FavouriteTile, MealRow } from '../components/MealCards'
import { EmptyState, ErrorNote, SectionTitle } from '../components/ui'
import { greeting } from '../lib/format'
import { latestPerDish } from '../lib/meals'
import { STICKERS } from '../lib/stickers'
import { useMeals, useSession } from '../state/contexts'

export function Home() {
  const { meals, loading, error } = useMeals()
  const session = useSession()
  const favourites = latestPerDish(meals)
    .filter((m) => m.verdict === 'another')
    .slice(0, 8)
  const recent = meals.slice(0, 5)

  return (
    <Page>
      <div className="rb-food-bg -mx-5 -mt-[max(20px,env(safe-area-inset-top))] flex flex-col gap-4 rounded-b-[32px] bg-accent-soft/50 px-5 pb-5 pt-[max(20px,env(safe-area-inset-top))]">
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted">{greeting()}</span>
            <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-tight">Hungry again?</h1>
          </div>
          <img src={STICKERS.thinking} alt="" className="-my-3 -mr-2 size-[84px] shrink-0 object-contain" />
        </header>

        <Link
          to="/history?search=1"
          className="flex h-[52px] items-center gap-2.5 rounded-full bg-surface px-[18px] text-[15px] text-muted shadow-card"
        >
          <Search size={20} className="text-ink" aria-hidden />
          Search meals, restaurants, notes
        </Link>

        <Link
          to="/add"
          className="flex items-center justify-between gap-3 rounded-[22px] bg-accent py-4 pl-5 pr-4 text-white shadow-[0_8px_20px_rgba(194,80,46,0.25)]"
        >
          <span className="flex flex-col gap-0.5">
            <span className="font-display text-xl font-bold">Just ate something?</span>
            <span className="text-[13px]">Log it in under 20 seconds</span>
          </span>
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#FBF5EC] text-[#C2502E]">
            <Plus size={22} strokeWidth={2.6} aria-hidden />
          </span>
        </Link>
      </div>

      {session.status === 'ready' && session.hasPassword === false && (
        <Link to="/settings" className="flex items-center gap-3 rounded-[20px] bg-surface p-4 shadow-card">
          <KeyRound size={22} className="shrink-0 text-accent-ink" aria-hidden />
          <span className="flex flex-col gap-0.5">
            <span className="text-[15px] font-semibold">Set a password</span>
            <span className="text-[13px] text-muted">So you can sign in to the app on your home screen too.</span>
          </span>
        </Link>
      )}

      {error && <ErrorNote>Couldn't load your meals: {error}</ErrorNote>}

      {!loading && meals.length === 0 && !error && (
        <EmptyState sticker={STICKERS.welcome} title="Welcome to ReBite">
          Log your first order and ReBite will remember what you loved, what to skip and what to change next time.
        </EmptyState>
      )}

      {favourites.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle
            action={
              <Link to="/favourites" className="py-2 text-[13px] font-semibold text-accent-ink">
                See all
              </Link>
            }
          >
            Worth another bite
          </SectionTitle>
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-2">
            {favourites.map((m) => (
              <FavouriteTile key={m.id} meal={m} />
            ))}
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <SectionTitle
            action={
              <Link to="/history" className="py-2 text-[13px] font-semibold text-accent-ink">
                History
              </Link>
            }
          >
            Recently
          </SectionTitle>
          {recent.map((m) => (
            <MealRow key={m.id} meal={m} />
          ))}
        </section>
      )}
    </Page>
  )
}
