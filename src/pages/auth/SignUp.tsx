import { UserPlus } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function SignUp() {
  return (
    <PlaceholderPage
      title="Sign Up"
      description="Create a ReFind account with your full name, email and password. A profile is created for you automatically in the database when you register."
      phase="Phase 3"
      icon={UserPlus}
    />
  )
}
