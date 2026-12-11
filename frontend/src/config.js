function readMs(value, fallback, min = 1000, max = 600000) {
  const n = Number(value)
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback
}

// Normal requests (login, history, dashboard).
export const REQUEST_TIMEOUT_MS = readMs(import.meta.env.VITE_REQUEST_TIMEOUT_MS, 15000)

// Chat generation: an LLM can take much longer to answer.
export const LLM_TIMEOUT_MS = readMs(import.meta.env.VITE_LLM_TIMEOUT_MS, 60000)

// True when the app uses built-in demo data instead of the real backend.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

if (import.meta.env.PROD && USE_MOCK) {
  console.warn('AgriAI: this production build uses MOCK data. Build with VITE_USE_MOCK=false for the real backend.')
}