import axios from 'axios'
import { getToken } from './tokenStorage'
import { REQUEST_TIMEOUT_MS } from '../config'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
})

// Attach the token to every outgoing request.
apiClient.interceptors.request.use((config) => {
  const token = getToken()
  // TODO(teammate): confirm the backend expects "Authorization: Bearer <token>".
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// AuthProvider registers its logout function here.
let onUnauthorized = null
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn
}
// Lets the mock services test the expired-session flow.
export function notifyUnauthorized() {
  onUnauthorized?.()
}

// A 401 while we hold a token means the session is no longer valid.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getToken()) onUnauthorized?.()
    return Promise.reject(error)
  },
)

export default apiClient