import { KeyRound, Loader2 } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AuthCard,
  ErrorBanner,
  FieldError,
  inputClass,
  labelClass,
} from '../../components/auth/AuthCard'
import { Button } from '../../components/ui/Button'
import { supabase } from '../../lib/supabaseClient'
import { signOut, updatePassword } from '../../services/authService'

type RecoveryState = 'checking' | 'ready' | 'invalid'

export function ResetPassword() {
  const navigate = useNavigate()
  const [recoveryState, setRecoveryState] = useState<RecoveryState>('checking')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true

    // The Supabase client (detectSessionInUrl, on by default) exchanges the
    // recovery link for a session and fires PASSWORD_RECOVERY. A normal
    // session arriving from the URL hash counts too.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setRecoveryState('ready')
      }
    })

    // Give the URL exchange a moment, then decide.
    const timer = window.setTimeout(async () => {
      if (!active) return
      const { data } = await supabase.auth.getSession()
      if (!active) return
      setRecoveryState((prev) =>
        prev === 'ready' || data.session ? 'ready' : 'invalid',
      )
    }, 1200)

    return () => {
      active = false
      window.clearTimeout(timer)
      subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    const next: { password?: string; confirmPassword?: string } = {}
    if (!password) next.password = 'Please enter a new password.'
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.'
    if (!confirmPassword) next.confirmPassword = 'Please repeat your new password.'
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      await updatePassword(password)
      // End the recovery session so the user logs in fresh with the new password.
      await signOut().catch(() => undefined)
      navigate('/login', {
        replace: true,
        state: { message: 'Your password has been updated. Please log in with your new password.' },
      })
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not update your password.')
      setSubmitting(false)
    }
  }

  if (recoveryState === 'checking') {
    return (
      <AuthCard
        title="Reset password"
        subtitle="Checking your reset link…"
        icon={KeyRound}
      >
        <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-text/70">
          <Loader2 className="h-5 w-5 animate-spin text-teal" />
          Please wait a moment.
        </div>
      </AuthCard>
    )
  }

  if (recoveryState === 'invalid') {
    return (
      <AuthCard
        title="Reset link problem"
        subtitle="This reset link is invalid or has expired."
        icon={KeyRound}
      >
        <ErrorBanner message="Reset links can only be used once and expire after a short time. Please request a new one." />
        <Link
          to="/forgot-password"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-dark"
        >
          Request a new reset link
        </Link>
        <p className="mt-5 text-center text-sm text-slate-text/75">
          Or go back to{' '}
          <Link to="/login" className="font-semibold text-teal-dark dark:text-teal hover:underline">
            log in
          </Link>
        </p>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title="Set a new password"
      subtitle="Choose a new password for your ReFind account."
      icon={KeyRound}
    >
      <ErrorBanner message={formError} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="password" className={labelClass}>New password</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass(!!errors.password)}
            placeholder="At least 6 characters"
          />
          <FieldError message={errors.password} />
        </div>
        <div>
          <label htmlFor="confirmPassword" className={labelClass}>Confirm new password</label>
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={inputClass(!!errors.confirmPassword)}
            placeholder="Repeat your new password"
          />
          <FieldError message={errors.confirmPassword} />
        </div>
        <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Updating…' : 'Update password'}
        </Button>
      </form>
    </AuthCard>
  )
}
