import { lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AuthProvider from './context/AuthProvider'
import { ROLES } from './constants/roles'

import PublicLayout from './layouts/PublicLayout'
import AppLayout from './layouts/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
import SkipLink from './components/SkipLink'
import RouteEffects from './components/RouteEffects'

import Landing from './pages/Landing'
import Forbidden from './pages/Forbidden'
import NotFound from './pages/NotFound'

// Loaded on demand (see PageOutlet for the loading and error states).
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Chat = lazy(() => import('./pages/Chat'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const LoadTests = lazy(() => import('./pages/LoadTests'))

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SkipLink />
        <RouteEffects />
        <Routes>
          {/* Public pages */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Landing />} />

            {/* Only for logged-out visitors */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            <Route path="/forbidden" element={<Forbidden />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Logged-in pages */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/chat" element={<Chat />} />

              {/* Admin / developer only (the backend must enforce this too) */}
              <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/load-tests" element={<LoadTests />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}