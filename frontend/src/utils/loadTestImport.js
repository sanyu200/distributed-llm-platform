import { validMetric } from './metrics'

export const MAX_FILE_BYTES = 1_000_000
export const MAX_RUNS = 30

const E = 'loadTests.import.errors.'
const fail = (key, params) => ({ ok: false, error: { key: E + key, params } })
const isInt = (v, min) => Number.isInteger(v) && v >= min

const MS_RANGE = [0, 3_600_000]
const OPTIONAL = { throughputRps: [0, 1_000_000], p95Ms: MS_RANGE, p99Ms: MS_RANGE }

// Returns a clean run or null. Optional values that are missing or invalid become
// null (never 0).
function cleanRun(raw) {
  const avg = validMetric(raw?.avgResponseMs, MS_RANGE)
  const valid =
    isInt(raw?.users, 1) && isInt(raw?.totalRequests, 0) && isInt(raw?.failedRequests, 0) &&
    raw.failedRequests <= raw.totalRequests && avg !== null
  if (!valid) return null

  const run = {
    users: raw.users,
    totalRequests: raw.totalRequests,
    failedRequests: raw.failedRequests,
    avgResponseMs: avg,
  }
  for (const [key, range] of Object.entries(OPTIONAL)) run[key] = validMetric(raw[key], range)
  return run
}

// Returns { ok: true, runs } sorted by users, or { ok: false, error: { key, params } }.
export function cleanRuns(rawRuns) {
  if (!Array.isArray(rawRuns) || rawRuns.length === 0) return fail('noRuns')
  if (rawRuns.length > MAX_RUNS) return fail('tooMany', { max: MAX_RUNS })

  const runs = []
  for (let i = 0; i < rawRuns.length; i++) {
    const run = cleanRun(rawRuns[i])
    if (!run) return fail('badRun', { row: i + 1 })
    runs.push(run)
  }

  const seen = new Set()
  for (const r of runs) {
    if (seen.has(r.users)) return fail('duplicateUsers', { users: r.users })
    seen.add(r.users)
  }
  return { ok: true, runs: runs.sort((a, b) => a.users - b.users) }
}

// Values computed from the counts, so the file only has to provide totals.
export const withDerived = (run) => ({
  ...run,
  successfulRequests: run.totalRequests - run.failedRequests,
  errorRate: run.totalRequests > 0 ? run.failedRequests / run.totalRequests : null,
})

/* ---------------- CSV (our own simple format) ---------------- */
const CSV_COLUMNS = ['users', 'totalRequests', 'failedRequests', 'avgResponseMs', 'throughputRps', 'p95Ms', 'p99Ms']
const REQUIRED = CSV_COLUMNS.slice(0, 4)
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '') // "avg_response_ms" -> "avgresponsems"
const CANON = Object.fromEntries(CSV_COLUMNS.map((c) => [norm(c), c]))

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (lines.length < 2) return fail('badCsv')

  const sep = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ','
  const cell = (s) => s.trim().replace(/^"(.*)"$/, '$1')

  const header = lines[0].split(sep).map((h) => CANON[norm(cell(h))] ?? null)
  const missing = REQUIRED.filter((c) => !header.includes(c))
  if (missing.length) return fail('missingColumns', { columns: missing.join(', ') })

  const rows = lines.slice(1).map((line) => {
    const row = {}
    line.split(sep).forEach((value, i) => {
      const key = header[i]
      const s = cell(value)
      if (key && s !== '') row[key] = Number(s) // a blank cell stays absent
    })
    return row
  })
  return cleanRuns(rows)
}

/* ---------------- Entry point ---------------- */
// TODO(teammate): once we have a real Locust or JMeter export (and know how the
// number of users per run is recorded), add a converter here that turns it into
// the internal format, then call cleanRuns(). A Locust "--csv" file normally
// describes ONE run and does not contain the user count, so a small manifest or
// a naming convention is probably needed.
export function parseLoadTestText(text, fileName) {
  const ext = fileName.toLowerCase().split('.').pop()

  if (ext === 'csv') return parseCsv(text)

  if (ext === 'json') {
    let data
    try {
      data = JSON.parse(text)
    } catch {
      return fail('badJson')
    }
    return cleanRuns(Array.isArray(data) ? data : data?.runs)
  }
  return fail('unsupportedType')
}