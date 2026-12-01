import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spinner } from '../components/ui/Spinner'
import { useAuth } from '../context/AuthContext'

/** Requires a signed-in session; otherwise redirects to /login. */
export function ProtectedRoute() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner label="Checking your session…" />
  if (!session) {
    // Pass the full attempted location so Login can send the user back
    // to exactly where they were headed (path + query string).
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return <Outlet />
}
