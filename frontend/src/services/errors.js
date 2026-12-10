// Returns { message, fieldErrors }. `message` is a translation key (or a raw
// backend message): the UI translates it when displayed.

// Error codes sent by the gateway: { "error": { "code": "...", "message": "..." } }
const GATEWAY_CODES = {
  TIMEOUT: 'errors.aiUnavailable',
  LLM_UNAVAILABLE: 'errors.aiUnavailable',
  OVERLOADED: 'errors.aiUnavailable',
  INTERNAL_ERROR: 'errors.server',
  DB_UNAVAILABLE: 'errors.server',
  DB_SCHEMA: 'errors.server',
}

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

  // 1) Gateway format: { error: { code, message } } -> translated by code
  const gatewayCode = data?.error?.code
  if (gatewayCode && GATEWAY_CODES[gatewayCode]) {
    return { message: GATEWAY_CODES[gatewayCode], fieldErrors: {} }
  }
  // Other gateway errors (e.g. INVALID_PROMPT): show its own message as-is
  const gatewayMessage = typeof data?.error?.message === 'string' ? data.error.message : null

  // 2) FastAPI default format: { detail: "..." }
  const detail = typeof data?.detail === 'string' ? data.detail : null

  const fallback =
    status === 401 ? 'errors.invalidCredentials'
    : status === 403 ? 'errors.forbidden'
    : status >= 500 ? 'errors.server'
    : 'errors.generic'

  // For 401/403/5xx we prefer our translated text over the backend's English.
  const preferFallback = status === 401 || status === 403 || status >= 500
  return {
    message: preferFallback ? fallback : gatewayMessage || detail || fallback,
    fieldErrors: {},
  }
}