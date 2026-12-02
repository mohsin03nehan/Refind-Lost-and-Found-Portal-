import { Loader2, LogIn } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AuthCard,
  ErrorBanner,
  FieldError,
  SuccessBanner,
  inputClass,
  labelClass,
} from '../../components/auth/AuthCard'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../../context/AuthContext'
import { signIn } from '../../services/authService'
import { getProfile } from '../../services/profileService'

interface LoginLocationState {
  /** Full location object passed by ProtectedRoute/AdminRoute, or a path. */
  from?: string | { pathname?: string; search?: string }
  message?: string
}

function fromPath(from: LoginLocationState['from']): string | undefined {
  if (!from) return undefined
  if (typeof from === 'string') return from
  if (from.pathname) return `${from.pathname}${from.search ?? ''}`
  return undefined
}

export function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { refreshProfile } = useAuth()
  const state = (location.state ?? {}) as LoginLocationState

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const validate = (): boolean => {
    const next: { email?: string; password?: string } = {}
    if (!email.trim()) next.email = 'Please enter your email address.'
    if (!password) next.password = 'Please enter your password.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!validate()) return
    setSubmitting(true)
    try {
      const user = await signIn(email, password)
      // Load the profile so we can route by role (admin vs regular user).
      let role: string | undefined
      try {
        const profile = await getProfile(user.id)
        role = profile?.role
      } catch {
        // Profile fetch failed — fall through to the default route and let
        // AuthContext load it; ProtectedRoute only needs the session.
      }
      await refreshProfile()

      const target = fromPath(state.from)
      if (target && target !== '/login') {
        navigate(target, { replace: true })
      } else if (role === 'admin') {
        navigate('/admin', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not log you in.')
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to your ReFind account to manage your reports and claims."
      icon={LogIn}
    >
      <SuccessBanner message={state.message ?? null} />
      <ErrorBanner message={formError} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className={labelClass}>Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass(!!errors.email)}
            placeholder="you@example.com"
          />
          <FieldError message={errors.email} />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-sm font-medium text-navy dark:text-slate-100">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-teal-dark dark:text-teal hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass(!!errors.password)}
            placeholder="Your password"
          />
          <FieldError message={errors.password} />
        </div>
        <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-text/75">
        New to ReFind?{' '}
        <Link to="/signup" className="font-semibold text-teal-dark dark:text-teal hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  )
}
