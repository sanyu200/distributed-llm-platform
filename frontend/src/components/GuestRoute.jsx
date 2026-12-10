import { Navigate, Outlet, useLocation } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

export default function GuestRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (isAuthenticated) {
    const destination = location.state?.from?.pathname ?? '/chat'
    return <Navigate to={destination} replace />
  }

  return <Outlet />
}
