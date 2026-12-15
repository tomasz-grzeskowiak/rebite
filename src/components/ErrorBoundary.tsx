import { Component, type ReactNode } from 'react'
import { STICKERS } from '../lib/stickers'

/** Last line of defence: a friendly screen instead of a blank page if a screen crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error(error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
        <img src={STICKERS.thinking} alt="" className="size-48 object-contain" />
        <h1 className="font-display text-2xl font-bold">Hmm… that didn't go to plan.</h1>
        <p className="text-[15px] text-muted">Something broke on this screen. Your diary is safe.</p>
        <button
          type="button"
          onClick={() => window.location.assign('/')}
          className="mt-2 h-12 rounded-full bg-accent px-6 text-[15px] font-bold text-white"
        >
          Back to home
        </button>
      </main>
    )
  }
}
