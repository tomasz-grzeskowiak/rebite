import { supabase } from './supabase'

export async function sendMagicLink(email: string) {
  if (!supabase) throw new Error('Sign-in is not configured.')
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) throw error
}

/** Signs in with the code from the same email. Works where the link can't, such as an iPhone home-screen app. */
export async function verifyEmailCode(email: string, code: string) {
  if (!supabase) throw new Error('Sign-in is not configured.')
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
  if (error) throw error
}
