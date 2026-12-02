import { Loader2, MailQuestion } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AuthCard,
  ErrorBanner,
  FieldError,
  SuccessBanner,
  inputClass,
  labelClass,
} from '../../components/auth/AuthCard'
import { Button } from '../../components/ui/Button'
import { resetPassword } from '../../services/authService'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const NEUTRAL_SUCCESS =
  'If an account exists for this email, a password reset link has been sent. Please check your inbox (and spam folder).'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!email.trim()) {
      setEmailError('Please enter your email address.')
      return
    }
    if (!EMAIL_RE.test(email.trim())) {
      setEmailError('Please enter a valid email address.')
      return
    }
    setEmailError(undefined)
    setSubmitting(true)
    try {
      await resetPassword(email)
    } catch {
      // Deliberately ignored: the response must never reveal whether this
      // email belongs to a real account. The neutral message is shown
      // either way.
    } finally {
      setSubmitting(false)
      setSent(true)
    }
  }

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your account email and we will send you a secure link to set a new password."
      icon={MailQuestion}
    >
      <SuccessBanner message={sent ? NEUTRAL_SUCCESS : null} />
      <ErrorBanner message={formError} />
      {!sent ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="email" className={labelClass}>Email address</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass(!!emailError)}
              placeholder="you@example.com"
            />
            <FieldError message={emailError} />
          </div>
          <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => setSent(false)}
        >
          Send to a different email
        </Button>
      )}
      <p className="mt-5 text-center text-sm text-slate-text/75">
        Remembered it?{' '}
        <Link to="/login" className="font-semibold text-teal-dark dark:text-teal hover:underline">
          Back to log in
        </Link>
      </p>
    </AuthCard>
  )
}
