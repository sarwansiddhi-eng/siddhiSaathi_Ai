import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth, homeFor } from '../context/AuthContext'
import { Spinner } from '../components/ui'

// Requires a signed-in user with one of `roles`; otherwise redirects to login or to the user's own home.
export default function ProtectedRoute({ roles }) {
  const { user, initializing } = useAuth()
  const location = useLocation()
  if (initializing) return <Spinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />
  return <Outlet />
}

// Login/registration pages: signed-in users go straight to their dashboard.
export function GuestRoute() {
  const { user, initializing } = useAuth()
  if (initializing) return <Spinner />
  if (user) return <Navigate to={homeFor(user.role)} replace />
  return <Outlet />
}
