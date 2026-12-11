import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext'
import * as authService from '../services/authService'
import {
  loadSession,
  saveSession,
  clearSession,
  SESSION_EXPIRED_KEY,
} from '../services/tokenStorage'
import { setUnauthorizedHandler } from '../services/apiClient'
import { ROLES } from '../constants/roles'

export default function AuthProvider({ children }) {
  // Restore the session on page refresh. Reading it synchronously means
  // there is no "loading" flash that could wrongly redirect to /login.
  const [session, setSession] = useState(() => loadSession())

  const login = useCallback(async (credentials) => {
    const result = await authService.login(credentials)
    saveSession(result)
    setSession(result)
    return result.user
  }, [])

  const register = useCallback((details) => authService.register(details), [])

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
  }, [])

  // If the backend ever answers 401, log out automatically.
// If the backend ever answers 401, log out and remember why.
useEffect(() => {
  setUnauthorizedHandler(() => {
    try {
      sessionStorage.setItem(SESSION_EXPIRED_KEY, '1')
    } catch {
      // ignore
    }
    logout()
  })

  return () => setUnauthorizedHandler(null)
}, [logout])

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session?.token),
      isAdmin: session?.user?.role === ROLES.ADMIN,
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}