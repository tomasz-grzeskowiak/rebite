import { Download, Share, Smartphone } from 'lucide-react'
import { useSyncExternalStore, type ReactNode } from 'react'
import { Page } from '../components/Layout'
import { Logo } from '../components/Logo'
import { cx } from '../lib/cx'
import { downloadDiary } from '../lib/export'
import { canPromptInstall, isIos, isStandalone, promptInstall, subscribeInstall } from '../lib/install'
import { CURRENCIES, type Theme } from '../lib/settings'
import { useMeals, useSession, useSettings } from '../state/contexts'

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <span className="flex flex-col gap-0.5">
        <span className="text-[15px] font-semibold">{label}</span>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </span>
      {children}
    </div>
  )
}

function InstallCard() {
  const canPrompt = useSyncExternalStore(subscribeInstall, canPromptInstall)
  if (isStandalone()) return null
  if (canPrompt)
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        className="flex items-center gap-3 rounded-[20px] bg-accent p-4 text-left text-white shadow-card"
      >
        <Smartphone size={24} aria-hidden />
        <span className="flex flex-col">
          <span className="font-display text-lg font-bold">Install ReBite</span>
          <span className="text-[13px]">Opens like an app, straight from your home screen.</span>
        </span>
      </button>
    )
  if (!isIos()) return null
  return (
    <div className="flex items-start gap-3 rounded-[20px] bg-surface p-4 shadow-card">
      <Smartphone size={24} className="mt-0.5 shrink-0 text-accent-ink" aria-hidden />
      <p className="text-sm leading-relaxed">
        <strong className="font-display text-base">Put ReBite on your home screen.</strong>
        <br />
        In Safari, tap <Share size={15} className="inline align-[-2px]" aria-label="Share" /> Share, then{' '}
        <strong>Add to Home Screen</strong>.
      </p>
    </div>
  )
}

export function Settings() {
  const { settings, update } = useSettings()
  const session = useSession()
  const { mode, meals } = useMeals()

  return (
    <Page>
      <h1 className="font-display text-[30px] font-extrabold leading-tight tracking-tight">Profile</h1>

      <InstallCard />

      <section className="divide-y divide-line rounded-[20px] bg-surface shadow-card">
        <Row label="Appearance">
          <div className="flex rounded-full bg-bg p-1" role="group" aria-label="Appearance">
            {(['system', 'light', 'dark'] as Theme[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={settings.theme === t}
                onClick={() => update({ theme: t })}
                className={cx(
                  'h-9 rounded-full px-3 text-[13px] font-semibold capitalize',
                  settings.theme === t ? 'bg-ink text-bg' : 'text-muted',
                )}
              >
                {t === 'system' ? 'Auto' : t}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Chef reactions" hint="Stickers and the ANOTHER! animation">
          <button
            type="button"
            role="switch"
            aria-checked={settings.reactions}
            aria-label="Chef reactions"
            onClick={() => update({ reactions: !settings.reactions })}
            className={cx('relative h-8 w-14 shrink-0 rounded-full transition-colors', settings.reactions ? 'bg-accent' : 'bg-line')}
          >
            <span
              className={cx(
                'absolute top-1 size-6 rounded-full bg-white shadow transition-[left]',
                settings.reactions ? 'left-7' : 'left-1',
              )}
            />
          </button>
        </Row>
        <Row label="Currency">
          <select
            value={settings.currency}
            onChange={(e) => update({ currency: e.target.value })}
            aria-label="Currency"
            className="h-10 rounded-full border border-line bg-surface px-3 text-sm font-semibold"
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Row>
      </section>

      <section className="flex flex-col gap-3 rounded-[20px] bg-surface p-4 shadow-card">
        <h2 className="font-display text-lg font-bold">Your diary</h2>
        <p className="text-sm text-muted">
          {meals.length} bite{meals.length === 1 ? '' : 's'} logged.{' '}
          {mode === 'cloud'
            ? 'Saved to your private account and synced across your devices.'
            : session.status === 'ready' && session.exitDemo
              ? 'Sample meals, kept in this browser only. They are deleted when you leave the demo.'
              : 'Demo mode: saved in this browser only. Add Supabase keys to sync across devices.'}
        </p>
        {meals.length > 0 && (
          <button
            type="button"
            onClick={() => downloadDiary(meals)}
            className="flex h-12 items-center justify-center gap-2 rounded-full border border-line text-[15px] font-semibold"
          >
            <Download size={18} aria-hidden /> Download my diary (JSON)
          </button>
        )}
        {session.status === 'ready' && session.email && (
          <p className="text-sm">
            Signed in as <strong>{session.email}</strong>
          </p>
        )}
        {session.status === 'ready' && session.signOut && (
          <button
            type="button"
            onClick={() => void session.signOut?.()}
            className="h-12 rounded-full border border-line text-[15px] font-semibold"
          >
            Sign out
          </button>
        )}
      </section>

      <footer className="flex flex-col items-center gap-1.5 pb-2 pt-2">
        <Logo className="h-10 w-auto text-[#4A2418] dark:text-[#FBF5EC]" />
        <p className="text-xs text-muted">Good food deserves another bite.</p>
      </footer>
    </Page>
  )
}
