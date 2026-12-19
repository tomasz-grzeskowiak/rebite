import { Heart, History, House, Plus, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { cx } from '../lib/cx'
import { useSession } from '../state/contexts'

const items = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/history', label: 'History', icon: History },
  { to: '/favourites', label: 'Favourites', icon: Heart },
  { to: '/settings', label: 'Profile', icon: UserRound },
]

function Tab({ to, label, icon: Icon, end }: (typeof items)[number]) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          'flex flex-col items-center gap-1 py-1 text-[11px]',
          isActive ? 'font-bold text-accent-ink' : 'font-semibold text-muted',
        )
      }
    >
      <Icon size={24} strokeWidth={2} aria-hidden />
      {label}
    </NavLink>
  )
}

function DemoBar() {
  const session = useSession()
  if (session.status !== 'ready' || !session.exitDemo) return null
  return (
    <div className="flex items-center justify-between gap-3 bg-ink px-5 pb-1 pt-[max(4px,env(safe-area-inset-top))] text-[13px] text-bg">
      <span>You're in the demo, with sample meals.</span>
      <button type="button" onClick={session.exitDemo} className="h-10 shrink-0 font-bold underline underline-offset-4">
        Leave
      </button>
    </div>
  )
}

/** Screens with the bottom navigation bar. */
export function TabLayout() {
  return (
    <div className="mx-auto min-h-dvh max-w-md pb-[calc(104px+env(safe-area-inset-bottom))]">
      <DemoBar />
      <Outlet />
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid h-[76px] max-w-md grid-cols-5 items-start pt-2">
          <Tab {...items[0]} />
          <Tab {...items[1]} />
          <NavLink to="/add" className="-mt-7 flex flex-col items-center gap-1 text-[11px] font-bold">
            <span className="flex size-[60px] items-center justify-center rounded-full border-4 border-bg bg-accent text-white shadow-[0_8px_18px_rgba(194,80,46,0.35)]">
              <Plus size={26} strokeWidth={2.6} aria-hidden />
            </span>
            Add meal
          </NavLink>
          <Tab {...items[2]} />
          <Tab {...items[3]} />
        </div>
      </nav>
    </div>
  )
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cx('flex flex-col gap-4 px-5 pt-[max(20px,env(safe-area-inset-top))]', className)}>{children}</main>
}
