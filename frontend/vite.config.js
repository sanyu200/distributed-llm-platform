import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Production-only CSP. 'unsafe-inline' for styles is needed because React and Recharts
// set inline style attributes. Scripts stay strictly 'self'.
function securityMeta(apiOrigin) {
  return {
    name: 'agriai-security-meta',
    apply: 'build',
    transformIndexHtml() {
      const csp = [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data:",
        `connect-src 'self' ${apiOrigin}`.trim(),
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' }]
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  let apiOrigin = ''
  try { apiOrigin = new URL(env.VITE_API_BASE_URL).origin } catch { /* unset or invalid: same-origin only */ }
  return { plugins: [react(), securityMeta(apiOrigin)] }
})