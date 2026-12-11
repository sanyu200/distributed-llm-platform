const KEY = 'agriai.session'
export const SESSION_EXPIRED_KEY = 'agriai.sessionExpired'

export function saveSession(session) {
  localStorage.setItem(KEY, JSON.stringify(session))
}

// Returns the session only if it has the expected shape.
export function loadSession() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw)
    const valid =
      s && typeof s.token === 'string' && s.token &&
      s.user && typeof s.user.username === 'string' && typeof s.user.role === 'string'
    return valid ? s : null
  } catch {
    return null
  }
}

export function clearSession() {
  localStorage.removeItem(KEY)
}

export function getToken() {
  return loadSession()?.token ?? null
}