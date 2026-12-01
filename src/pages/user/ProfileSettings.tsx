import { UserRound } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ProfileSettings() {
  return (
    <PlaceholderPage
      title="Profile Settings"
      description="View and update your profile: full name, email address, optional phone number and an optional profile picture. Private contact details are never shown publicly."
      phase="Phase 3"
      icon={UserRound}
    />
  )
}
