import i18n from '../i18n'

// Axios reports a timeout with one of these codes.
const TIMEOUT_CODES = ['ECONNABORTED', 'ETIMEDOUT']

// Returns { message, fieldErrors, code }.
//  - message: a translation key (or a safe raw backend message), translated by the UI.
//  - code: 'timeout' | 'rate_limited' | 'unavailable' | 'network' | 'http' | 'app'.
const result = (message, code, fieldErrors = {}) => ({ message, fieldErrors, code })

// A backend "detail" is shown only if it is short plain text.
// Stack traces, HTML and multi-line messages never reach the user.
function safeDetail(data) {
  const detail = data?.detail
  if (typeof detail !== 'string') return null
  const text = detail.trim()
  if (!text || text.length > 200 || /traceback|\n|</i.test(text)) return null
  return text
}

export function normalizeError(error) {
  // 1. Timeout (Axios gives a request but no response)
  if (TIMEOUT_CODES.includes(error?.code)) return result('errors.timeout', 'timeout')

  // 2. Errors thrown by our own code or by the mock services
  if (!error?.response && !error?.request) {
    const message = error?.message
    // Our own translation keys (e.g. 'errors.emailTaken') are kept as they are.
    if (message && i18n.exists(message)) return result(message, 'app', error.fieldErrors ?? {})

    // Anything else is technical: log it, show a friendly message.
    console.error(error)
    if (import.meta.env.DEV && message) return result(message, 'app') // visible while developing
    return result('errors.generic', 'app')
  }

  // 3. Request sent, nothing came back
  if (!error.response) return result('errors.network', 'network')

  // 4. The backend answered with an error status
  const { status, data } = error.response

  // We always prefer our own translated text for these statuses.
  if (status === 401) return result('errors.invalidCredentials', 'http')
  if (status === 403) return result('errors.forbidden', 'http')
  if (status === 429) return result('errors.rateLimited', 'rate_limited')
  if (status === 503) return result('errors.unavailable', 'unavailable')
  if (status === 504) return result('errors.timeout', 'timeout') // gateway gave up waiting
  if (status >= 500) return result('errors.server', 'http')

  // TODO(teammate): FastAPI usually sends { "detail": "..." }. Ask for stable
  // error CODES (e.g. "EMAIL_TAKEN") so we can translate them.
  return result(safeDetail(data) || 'errors.generic', 'http')
}