import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spinner } from '../components/ui/Spinner'
import { useAuth } from '../context/AuthContext'

/**
 * Requires a signed-in session AND a profile with role === 'admin'.
 * This frontend check is only the first gate — the real enforcement is
 * Supabase RLS in the database (Phase 2), so changing something in the
 * browser can never grant admin access to data.
 */
export function AdminRoute() {
  const { session, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner label="Checking admin access…" />
  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  if (profile?.role !== 'admin') return <Navigate to="/dashboard" replace />
  return <Outlet />
}
