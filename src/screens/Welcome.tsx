import { useRef, useState, type FormEvent } from 'react'
import { Logo } from '../components/Logo'
import { STICKERS } from '../lib/stickers'
import { authMessage, sendMagicLink, signInWithPassword, verifyEmailCode } from '../lib/auth'

const fieldClass =
  'flex h-16 flex-col justify-center gap-0.5 rounded-2xl border border-line bg-surface px-4 focus-within:border-accent'

export function Welcome({ onTryDemo }: { onTryDemo: () => void }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'signing-in' | 'sending' | 'sent'>('idle')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const emailInput = useRef<HTMLInputElement>(null)

  const checkCode = async (e: FormEvent) => {
    e.preventDefault()
    setVerifying(true)
    setError(null)
    try {
      await verifyEmailCode(email.trim(), code.trim())
      // Signed in: the session listener swaps this screen for the diary.
    } catch (err) {
      setError(authMessage(err, "That code didn't work. Try again."))
      setVerifying(false)
    }
  }

  const signIn = async (e: FormEvent) => {
    e.preventDefault()
    setState('signing-in')
    setError(null)
    try {
      await signInWithPassword(email.trim(), password)
      // Signed in: the session listener swaps this screen for the diary.
    } catch (err) {
      setError(authMessage(err, 'Could not sign you in. Try again.'))
      setState('idle')
    }
  }

  const sendLink = async () => {
    // The link needs only the email, so check that field alone and leave the password out of it.
    if (!emailInput.current?.reportValidity()) return
    setState('sending')
    setError(null)
    try {
      await sendMagicLink(email.trim())
      setState('sent')
    } catch (err) {
      setError(authMessage(err, 'Could not send the link. Try again.'))
      setState('idle')
    }
  }

  return (
    <main className="rb-food-bg mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-[max(32px,env(safe-area-inset-bottom))] pt-[max(40px,env(safe-area-inset-top))]">
      <img src={STICKERS.welcome} alt="The ReBite chef waving: Welcome!" className="mx-auto size-[min(240px,56vw)] object-contain" />
      <div className="mt-5 flex flex-col gap-2 text-center">
        <h1>
          <Logo className="mx-auto h-[72px] w-auto text-[#4A2418] dark:text-[#FBF5EC]" />
        </h1>
        <p className="font-display text-[19px] font-medium">Good food deserves another bite.</p>
        <p className="text-[15px] leading-relaxed text-muted">
          Remember what you ordered, what you loved and what to change next time.
        </p>
      </div>

      {state === 'sent' ? (
        <form onSubmit={checkCode} className="mt-auto flex flex-col gap-3 rounded-[20px] bg-surface p-5 text-center shadow-card">
          <p role="status" className="font-display text-xl font-bold">
            Check your inbox
          </p>
          <p className="text-[15px] text-muted">
            We sent a sign-in link to <strong className="text-ink">{email}</strong>. It signs in the browser it opens in.
          </p>
          <p className="text-[13px] leading-relaxed text-muted">
            Using ReBite from your home screen? Open the link, set a password under <strong className="text-ink">Profile</strong> there, then sign in here with it.
          </p>
          {!showCode ? (
            <button type="button" onClick={() => setShowCode(true)} className="py-1 text-sm font-semibold text-accent-ink">
              Got a code instead?
            </button>
          ) : (
            <>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6,10}"
                maxLength={10}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Code from the email"
                aria-label="Code from the email"
                className="h-14 rounded-2xl border border-line bg-bg px-4 text-center font-display text-2xl tracking-[0.3em] outline-none placeholder:font-sans placeholder:text-base placeholder:tracking-normal placeholder:text-muted/70 focus:border-accent"
              />
              {error && (
                <p role="alert" className="text-sm text-accent-ink">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={verifying || code.length < 6}
                className="h-14 rounded-full bg-accent text-[17px] font-bold text-white disabled:opacity-60"
              >
                {verifying ? 'Checking…' : 'Sign in'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setState('idle')
              setCode('')
              setShowCode(false)
              setError(null)
            }}
            className="py-1 text-sm font-semibold text-accent-ink"
          >
            Use another email
          </button>
        </form>
      ) : (
        <form onSubmit={signIn} className="mt-auto flex flex-col gap-3 pt-6">
          <label className={fieldClass}>
            <span className="text-[11px] font-semibold text-muted">Email</span>
            <input
              ref={emailInput}
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-transparent text-[17px] outline-none placeholder:text-muted/70"
            />
          </label>
          <label className={fieldClass}>
            <span className="text-[11px] font-semibold text-muted">Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-transparent text-[17px] outline-none"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-accent-ink">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={state !== 'idle'}
            className="h-14 rounded-full bg-accent text-[17px] font-bold text-white shadow-[0_8px_18px_rgba(194,80,46,0.28)] disabled:opacity-60"
          >
            {state === 'signing-in' ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="mt-1 text-center text-[13px] text-muted">New here, or no password yet?</p>
          <button
            type="button"
            onClick={() => void sendLink()}
            disabled={state !== 'idle'}
            className="h-12 rounded-full border border-line bg-surface text-[15px] font-bold disabled:opacity-60"
          >
            {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
          </button>
          <button type="button" onClick={onTryDemo} className="h-11 text-[15px] font-semibold text-accent-ink">
            Try the demo, no account
          </button>
        </form>
      )}
    </main>
  )
}
