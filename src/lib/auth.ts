import { supabase } from './supabase'

export async function sendMagicLink(email: string) {
  if (!supabase) throw new Error('Sign-in is not configured.')
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) throw error
}

export const MIN_PASSWORD = 8

/** Supabase's error codes in words that say what to do next. */
export function authMessage(error: unknown, fallback: string): string {
  const code = (error as { code?: string } | null)?.code
  if (code === 'invalid_credentials') return "That email and password don't match. No password yet? Use the email link below."
  if (code === 'over_email_send_rate_limit') return 'Too many sign-in emails this hour. Try again later, or use your password.'
  if (code === 'over_request_rate_limit') return 'Too many tries. Wait a few minutes and try again.'
  if (code === 'weak_password') return 'That password is too easy to guess. Try a longer one.'
  if (code === 'same_password') return "That's already your password."
  if (code === 'reauthentication_needed') return 'To change your password, sign out, sign in again and then try once more.'
  return error instanceof Error && error.message ? error.message : fallback
}

/** For people who already have an account. Works in the home-screen app too, unlike the email link. */
export async function signInWithPassword(email: string, password: string) {
  if (!supabase) throw new Error('Sign-in is not configured.')
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

/** Sets or changes the signed-in user's password. */
export async function setPassword(password: string) {
  if (!supabase) throw new Error('Sign-in is not configured.')
  // Supabase doesn't tell the app whether a password exists, so remember it on the account.
  const { error } = await supabase.auth.updateUser({ password, data: { password_set: true } })
  if (error) throw error
}

/** Signs in with the code from the same email. Works where the link can't, such as an iPhone home-screen app. */
export async function verifyEmailCode(email: string, code: string) {
  if (!supabase) throw new Error('Sign-in is not configured.')
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
  if (error) throw error
}
