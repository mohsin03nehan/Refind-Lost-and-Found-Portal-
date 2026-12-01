import type { AuthError, Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabaseClient'

/**
 * Authentication service — every Supabase Auth call for Phase 3 lives here,
 * so pages only deal with plain results and friendly error messages.
 *
 * Email confirmation is OFF in the Supabase project during development
 * (decision D1), so signUp returns a live session immediately.
 */

/** Turn raw Supabase auth errors into messages a user can act on. */
export function friendlyAuthError(error: AuthError | Error | null): string {
  if (!error) return 'Something went wrong. Please try again.'
  const message = error.message ?? ''

  if (/invalid login credentials/i.test(message)) {
    return 'Incorrect email or password.'
  }
  if (/user already registered|already been registered|already exists/i.test(message)) {
    return 'An account with this email already exists. Try logging in instead.'
  }
  if (/password should be at least|weak password|password.*too short/i.test(message)) {
    return 'That password is too weak. Use at least 6 characters.'
  }
  if (/unable to validate email|invalid email|email address.*invalid/i.test(message)) {
    return 'Please enter a valid email address.'
  }
  if (/email not confirmed/i.test(message)) {
    return 'This account has not been confirmed yet. Please check your email, or ask the admin to confirm your account.'
  }
  if (/rate limit|too many requests|over_email_send_rate_limit/i.test(message)) {
    return 'Too many attempts. Please wait a little while and try again.'
  }
  if (/failed to fetch|network|load failed/i.test(message)) {
    return 'Could not reach the server. Check your internet connection and try again.'
  }
  if (/invalid or has expired|session.*expired|token.*expired/i.test(message)) {
    return 'This link is invalid or has expired. Please request a new one.'
  }
  return message || 'Something went wrong. Please try again.'
}

export interface SignUpResult {
  user: User | null
  session: Session | null
}

/**
 * Create an account. The full name is passed as user metadata
 * (`raw_user_meta_data.full_name`) — the database trigger
 * `handle_new_user` (migration 002) reads it to create the profile row.
 */
export async function signUp(
  fullName: string,
  email: string,
  password: string,
): Promise<SignUpResult> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { full_name: fullName.trim() },
    },
  })
  if (error) throw new Error(friendlyAuthError(error))

  // With email confirmation OFF, a repeated signup for an existing email can
  // return an obfuscated user with no identities instead of an error.
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    throw new Error(
      'An account with this email already exists. Try logging in instead.',
    )
  }
  return { user: data.user, session: data.session }
}

/** Sign in with email + password. Returns the signed-in user. */
export async function signIn(email: string, password: string): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw new Error(friendlyAuthError(error))
  if (!data.user) throw new Error('Sign-in failed. Please try again.')
  return data.user
}

/** Sign out the current session. */
export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw new Error(friendlyAuthError(error))
}

/**
 * Send a password-reset email. The link returns the user to
 * /reset-password on this app, where the recovery session is picked up.
 */
export async function resetPassword(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error) throw new Error(friendlyAuthError(error))
}

/** Set a new password for the currently signed-in (recovery) session. */
export async function updatePassword(newPassword: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw new Error(friendlyAuthError(error))
}
