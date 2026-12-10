import apiClient from './apiClient'
import { ENDPOINTS } from './endpoints'
import * as mockAuth from './mock/mockAuth'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/* ------------------------------------------------------------------
   ADAPTERS: translate between our app and the backend format.
   TODO(teammate): adjust all three to the real API contract.
   ------------------------------------------------------------------ */

// What we send to the login endpoint.
function toLoginPayload({ email, password }) {
  return { email, password }
}

// What we send to the register endpoint.
function toRegisterPayload({ username, email, password }) {
  return { username, email, password }
}

// Convert the backend's login response into our internal session format:
// { token, user: { id, username, email, role } }
function toSession(data) {
  return {
    token: data.access_token, // placeholder field names
    user: {
      id: data.user.id,
      username: data.user.username,
      email: data.user.email,
      role: data.user.role,
    },
  }
}

/* ------------------------------------------------------------------ */

function assertConfigured(path, name) {
  if (!path) {
    throw new Error(
      `The "${name}" endpoint is not configured yet. Set it in src/services/endpoints.js or use VITE_USE_MOCK=true.`,
    )
  }
}

export async function login(credentials) {
  if (USE_MOCK) return mockAuth.login(credentials)

  assertConfigured(ENDPOINTS.login, 'login')
  const { data } = await apiClient.post(ENDPOINTS.login, toLoginPayload(credentials))
  return toSession(data)
}

export async function register(details) {
  if (USE_MOCK) return mockAuth.register(details)

  assertConfigured(ENDPOINTS.register, 'register')
  const { data } = await apiClient.post(ENDPOINTS.register, toRegisterPayload(details))
  return data
}