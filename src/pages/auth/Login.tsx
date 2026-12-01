import { LogIn } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function Login() {
  return (
    <PlaceholderPage
      title="Log In"
      description="Sign in with your email and password using Supabase Authentication, with session persistence and clear error messages. Email confirmation is OFF during development (decision D1), so test accounts work instantly."
      phase="Phase 3"
      icon={LogIn}
    />
  )
}
