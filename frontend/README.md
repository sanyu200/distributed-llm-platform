# AgriAI Frontend

React single-page app for **AgriAI**, an agricultural AI assistant built for the university project
"Plateforme de génération de texte avec service LLM distant". It contains the landing page,
login and registration, the chatbot with conversation history, the developer monitoring dashboard
and the load-test results page, in English, French and Arabic (RTL).

The frontend never talks to the LLM directly and holds no API keys. It only calls the team's backend
over REST. Until the backend is connected it runs on **mock data** (see "Mock mode").

## Stack

React 19 + Vite, JavaScript, React Router, Axios, Recharts, Lucide icons, i18next / react-i18next, plain CSS.

## Quick start

Requirements: Node.js 20+ (developed on 22).

```bash
npm install
cp .env.example .env     # on Windows: copy .env.example .env
npm run dev              # http://localhost:5173
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |
| `npm run i18n:check` | Checks the three translation files (missing keys, duplicates, placeholders, unknown keys) |
| `npm run check` | lint + i18n:check + build |

## Environment variables (`.env`)

Only `VITE_*` variables reach the browser. **Never put secrets here.** They are baked in at build time.

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend base URL |
| `VITE_USE_MOCK` | `true` | `true`: demo data, no backend. `false`: real backend |
| `VITE_REQUEST_TIMEOUT_MS` | `15000` | Timeout for normal requests |
| `VITE_LLM_TIMEOUT_MS` | `60000` | Timeout for chat generation |

## Project structure

```
src/
  components/   shared UI; landing/, chat/, dashboard/, loadtest/, auth/
  pages/        route pages
  layouts/      PublicLayout (navbar + footer), AppLayout (logged-in app bar)
  context/      AuthProvider (session state)
  hooks/        useAuth, useForm, useChat, useDashboard, useLoadTests
  services/     API layer: *Service.js + apiClient.js + endpoints.js + errors.js + mock/
  utils/        validators, formatting, date ranges, metric and import validation
  i18n/         i18n setup and locales/{en,fr,ar}.json
  styles/       variables.css, global.css, rtl.css, theme.css, polish.css
  config.js     timeouts and mock flag
scripts/check-i18n.mjs
```

## Roles and security model

Roles are `user` and `admin` (developer), see `src/constants/roles.js`.
The route guards (`ProtectedRoute`, `GuestRoute`) and the hidden Dashboard link are **UX only**: anyone can edit
`localStorage`. **The backend must verify the token and the role on every protected request** (especially
the monitoring endpoints) and answer 401/403. The frontend logs the user out on 401 and shows "Access denied" on 403.

The session (token and user) is kept in `localStorage` under `agriai.session`. This is simple but readable by any injected
script. A production system should consider an httpOnly cookie (backend decision; if used, set `withCredentials: true`
in `apiClient.js`).

## Mock mode

With `VITE_USE_MOCK=true` every service returns generated demo data. The UI labels it as demo data.

Demo accounts (mock only): `user@agriai.test` / `User1234`, `admin@agriai.test` / `Admin1234`.

Test triggers in the chat: send `simulate error`, `simulate 429`, `simulate 503`, `simulate timeout` or `simulate 401`.

## Connecting the real backend

Nothing in the UI needs to change. All backend-specific code is in `src/services/`.
Set `VITE_USE_MOCK=false`, then work through this table. Every `TODO(teammate)` comment marks the spot.

| Step | File | What to do |
|---|---|---|
| 1 | `.env` | Set `VITE_API_BASE_URL` and `VITE_USE_MOCK=false` |
| 2 | `services/endpoints.js` | Fill in every path (currently empty on purpose) |
| 3 | `services/authService.js` | Adapt `toLoginPayload`, `toRegisterPayload`, `toSession` (token field, user and role fields) |
| 4 | `constants/roles.js` | Match the role names the backend returns |
| 5 | `services/apiClient.js` | Confirm the `Authorization: Bearer <token>` header |
| 6 | `services/chatService.js` | Adapt the conversation and message adapters, and `toSendResult` |
| 7 | `services/dashboardService.js` | Adapt `toParams`, `toSummary`, `toTimeseries`, `toErrors`, `toModels`, `toAdvanced` |
| 8 | `services/errors.js` | Map the backend error format (ideally stable error codes) to `errors.*` keys |
| 9 | `utils/loadTestImport.js` | Add a converter from the real Locust/JMeter export to the internal format |

### Internal data formats (what the UI expects)

```js
session:       { token, user: { id, username, email, role } }
conversation:  { id, title, createdAt, updatedAt }
message:       { id, sender: 'user' | 'assistant', content, createdAt }
sendMessage →  { conversation, userMessage, assistantMessage }
dashboard:     { summary: { totalRequests, successfulRequests, failedRequests, avgLatencyMs,
                            advanced: { throughputRps, concurrentRequests, p95LatencyMs,
                                        p99LatencyMs, cpuPercent, ramPercent } },
                 timeseries: [{ date: 'YYYY-MM-DD', total, successful, failed, avgLatencyMs }],
                 errorsByType: [{ type, count }],
                 modelUsage: [{ model, requests, avgLatencyMs }] }
loadTestRuns:  { runs: [{ users, totalRequests, failedRequests, avgResponseMs,
                          throughputRps?, p95Ms?, p99Ms? }] }
```

The six `advanced` metrics and `modelUsage` are optional. Missing or invalid values hide their card, column or
line and are never shown as 0. Rates are computed in the UI from the counts.

### What the backend needs to provide

- CORS allowing the frontend origin and the `Authorization` header.
- 401 for a missing or expired token, 403 for insufficient role, 429 for rate limiting, 503 when the LLM is overloaded.
- Role enforcement on monitoring endpoints.
- Stable error codes (e.g. `EMAIL_TAKEN`, `timeout`, `rate_limit`) so errors can be translated.
- Server-side LLM timeout below `VITE_LLM_TIMEOUT_MS`, or tell the frontend team the value.

## Internationalisation

English (default), French, Arabic. The choice is stored in `localStorage` (`agriai.language`). `<html lang dir>` updates
automatically, and Arabic uses RTL with logical CSS properties plus overrides in `rtl.css`. Charts, code samples and
email/password fields stay left-to-right.

To add or change text: edit all three files in `src/i18n/locales/` and run `npm run i18n:check`.
Validation and error functions return translation **keys**, which the UI translates when displayed.
The interface is translated, but the language of the LLM's answers depends on the model.

## Accessibility

Skip link, per-page titles, focus moved to the page content on navigation, labelled form fields with
announced errors, keyboard-operable menus and drawer (Esc closes), live region for chat messages, reduced-motion
support, and colour contrast tuned for small text. Charts are exposed as labelled images, and the numbers they show are
repeated in KPI cards and tables.

## Deployment

1. Build with the real settings: `VITE_USE_MOCK=false VITE_API_BASE_URL=https://api.example.com npm run build`.
2. Serve `dist/` as static files **with a fallback to `index.html`** for unknown paths (needed for routes like `/chat`).
3. Serve over HTTPS and add headers: `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`,
   `Content-Security-Policy` (a version is already embedded in the production `index.html`; also set it as a header together
   with `frame-ancestors 'none'`), `Referrer-Policy: strict-origin-when-cross-origin`.

## Known limitations

- Role checks in the browser are advisory (see "Roles and security model").
- The dashboard date pickers use the browser's own language.
- Charts have no per-point screen-reader description.
- Raw Locust/JMeter exports are not parsed until their format is confirmed.
- Landing page weather panel, hero cards and globe are illustrations, not real data. GIS and remote sensing are described as planned.