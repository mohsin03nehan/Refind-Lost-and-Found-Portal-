import { Loader2, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AuthCard,
  ErrorBanner,
  FieldError,
  inputClass,
  labelClass,
} from '../../components/auth/AuthCard'
import { Button } from '../../components/ui/Button'
import { signUp } from '../../services/authService'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FormErrors {
  fullName?: string
  email?: string
  password?: string
  confirmPassword?: string
}

export function SignUp() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const validate = (): boolean => {
    const next: FormErrors = {}
    if (!fullName.trim()) next.fullName = 'Please enter your full name.'
    if (!email.trim()) next.email = 'Please enter your email address.'
    else if (!EMAIL_RE.test(email.trim())) next.email = 'Please enter a valid email address.'
    if (!password) next.password = 'Please create a password.'
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.'
    if (!confirmPassword) next.confirmPassword = 'Please repeat your password.'
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!validate()) return
    setSubmitting(true)
    try {
      const { session } = await signUp(fullName, email, password)
      if (session) {
        // Email confirmation is OFF (D1) — account is ready immediately.
        navigate('/dashboard', { replace: true })
      } else {
        // Confirmation enabled on the project: ask the user to confirm first.
        navigate('/login', {
          replace: true,
          state: {
            message:
              'Account created. Please confirm your email from your inbox, then log in.',
          },
        })
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create your account.')
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Join ReFind to report lost or found items and submit claims."
      icon={UserPlus}
    >
      <ErrorBanner message={formError} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="fullName" className={labelClass}>Full name</label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass(!!errors.fullName)}
            placeholder="e.g. Ali Khan"
          />
          <FieldError message={errors.fullName} />
        </div>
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
          <label htmlFor="password" className={labelClass}>Password</label>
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
          <label htmlFor="confirmPassword" className={labelClass}>Confirm password</label>
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={inputClass(!!errors.confirmPassword)}
            placeholder="Repeat your password"
          />
          <FieldError message={errors.confirmPassword} />
        </div>
        <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Creating account…' : 'Sign up'}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-text/75">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-teal-dark dark:text-teal hover:underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}
