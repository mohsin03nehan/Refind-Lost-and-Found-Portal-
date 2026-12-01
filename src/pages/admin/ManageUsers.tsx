import { UsersRound } from 'lucide-react'
import { PlaceholderPage } from '../../components/ui/PlaceholderPage'

export function ManageUsers() {
  return (
    <PlaceholderPage
      title="Manage Users"
      description="View all registered users and suspend or restrict problematic accounts when appropriate. Role and suspension changes are enforced in the database — a user cannot make themselves an admin from the browser."
      phase="Phase 6"
      icon={UsersRound}
    />
  )
}
