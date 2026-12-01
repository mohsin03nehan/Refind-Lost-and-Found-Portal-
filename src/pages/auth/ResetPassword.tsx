import { KeyRound } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ResetPassword() {
  return (
    <PlaceholderPage
      title="Reset Password"
      description="Set a new password after following the reset link from your email, handled securely through Supabase Auth."
      phase="Phase 3"
      icon={KeyRound}
    />
  )
}
