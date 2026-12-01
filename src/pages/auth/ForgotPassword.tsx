import { MailQuestion } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ForgotPassword() {
  return (
    <PlaceholderPage
      title="Forgot Password"
      description="Enter your account email and Supabase Auth will send you a secure password-reset link."
      phase="Phase 3"
      icon={MailQuestion}
    />
  )
}
