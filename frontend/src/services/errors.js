// Returns { message, fieldErrors }. `message` is a translation key (or a raw
// backend message): the UI translates it when displayed.
export function normalizeError(error) {
  // Errors thrown by our own code or by the mock service
  if (!error?.response && !error?.request) {
    return {
      message: error?.message || 'errors.generic',
      fieldErrors: error?.fieldErrors ?? {},
    }
  }

  // Request was sent but nothing came back
  if (!error.response) {
    return { message: 'errors.network', fieldErrors: {} }
  }

  const { status, data } = error.response

  // TODO(teammate): adapt to the backend's error format. FastAPI commonly
  // sends { "detail": "..." }. Ask for stable error CODES (e.g. "EMAIL_TAKEN")
  // so we can translate them. A raw "detail" text can only be shown as-is.
  const detail = typeof data?.detail === 'string' ? data.detail : null

  const fallback =
    status === 401 ? 'errors.invalidCredentials'
    : status === 403 ? 'errors.forbidden'
    : status >= 500 ? 'errors.server'
    : 'errors.generic'

  // For 401/403/5xx we prefer our translated text over the backend's English.
  const preferFallback = status === 401 || status === 403 || status >= 500
  return { message: preferFallback ? fallback : detail || fallback, fieldErrors: {} }
}