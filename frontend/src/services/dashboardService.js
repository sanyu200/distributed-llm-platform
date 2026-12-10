import apiClient from './apiClient'
import { ENDPOINTS } from './endpoints'
import * as mockDashboard from './mock/mockDashboard'
import { sanitizeAdvanced } from '../utils/metrics'

// Separate flag so the dashboard can use the real gateway while login still uses the mock.
const USE_MOCK = import.meta.env.VITE_USE_MOCK_DASHBOARD === 'true'

/* ------------------------------------------------------------------
   The gateway's GET /metrics/requests returns raw rows (one per request):
   { timestamp, status: 'success'|'error', error_code, latency_ms, model, ... }
   It cannot filter by date, so we ask for the last 5000 rows and build
   every number and chart HERE, for the selected date range.
   ------------------------------------------------------------------ */

const pad = (n) => String(n).padStart(2, '0')

// ISO timestamp -> 'YYYY-MM-DD' in the user's local time
function localDate(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function avg(nums) {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0
}

// Nearest-rank percentile on a list of numbers.
function percentile(nums, p) {
  if (!nums.length) return undefined
  const sorted = [...nums].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)
  return sorted[Math.max(0, idx)]
}

// All days from..to (inclusive) so charts have no holes. Capped for safety.
function eachDay(from, to) {
  const days = []
  const cur = new Date(`${from}T12:00:00`)
  const end = new Date(`${to}T12:00:00`)
  while (cur <= end && days.length < 400) {
    days.push(localDate(cur.toISOString()))
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

function buildSummary(rows) {
  const ok = rows.filter((r) => r.status === 'success')
  const okLatencies = ok.map((r) => r.latency_ms)

  // Throughput = requests per second over the time the rows actually span.
  let throughputRps
  if (rows.length > 1) {
    const first = new Date(rows[0].timestamp).getTime()
    const last = new Date(rows[rows.length - 1].timestamp).getTime()
    const seconds = (last - first) / 1000
    if (seconds > 0) throughputRps = rows.length / seconds
  }

  return {
    totalRequests: rows.length,
    successfulRequests: ok.length,
    failedRequests: rows.length - ok.length,
    avgLatencyMs: Math.round(avg(okLatencies)),
    advanced: {
      throughputRps,
      concurrentRequests: undefined, // not provided by the gateway -> card hidden
      p95LatencyMs: percentile(okLatencies, 95),
      p99LatencyMs: percentile(okLatencies, 99),
      cpuPercent: undefined, // not provided by the gateway -> card hidden
      ramPercent: undefined, // not provided by the gateway -> card hidden
    },
  }
}

function buildTimeseries(rows, range) {
  const byDay = new Map()
  const dates = range?.from && range?.to ? eachDay(range.from, range.to) : []
  dates.forEach((d) => byDay.set(d, { total: 0, successful: 0, failed: 0, latencies: [] }))

  for (const r of rows) {
    const d = localDate(r.timestamp)
    if (!byDay.has(d)) byDay.set(d, { total: 0, successful: 0, failed: 0, latencies: [] })
    const day = byDay.get(d)
    day.total += 1
    if (r.status === 'success') {
      day.successful += 1
      day.latencies.push(r.latency_ms)
    } else {
      day.failed += 1
    }
  }

  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({
      date,
      total: v.total,
      successful: v.successful,
      failed: v.failed,
      avgLatencyMs: Math.round(avg(v.latencies)),
    }))
}

// type = stable lowercase code, e.g. "timeout", "llm_unavailable", "overloaded"
function buildErrors(rows) {
  const counts = new Map()
  for (const r of rows) {
    if (r.status !== 'error') continue
    const type = (r.error_code || 'unknown').toLowerCase()
    counts.set(type, (counts.get(type) || 0) + 1)
  }
  return [...counts.entries()]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
}

function buildModels(rows) {
  const byModel = new Map()
  for (const r of rows) {
    if (!r.model) continue // failed requests have no model
    if (!byModel.has(r.model)) byModel.set(r.model, [])
    byModel.get(r.model).push(r.latency_ms)
  }
  return [...byModel.entries()]
    .map(([model, latencies]) => ({
      model,
      requests: latencies.length,
      avgLatencyMs: Math.round(avg(latencies)),
    }))
    .sort((a, b) => b.requests - a.requests)
}

async function fetchReal(range) {
  const { data } = await apiClient.get(ENDPOINTS.monitoringTimeseries, {
    params: { limit: 5000 },
  })

  // Keep only the rows inside the selected date range.
  const rows = data.filter((r) => {
    const d = localDate(r.timestamp)
    if (range?.from && d < range.from) return false
    if (range?.to && d > range.to) return false
    return true
  })

  return {
    summary: buildSummary(rows),
    timeseries: buildTimeseries(rows, range),
    errorsByType: buildErrors(rows),
    modelUsage: buildModels(rows),
  }
}

export async function getDashboard(range) {
  const data = USE_MOCK ? await mockDashboard.getDashboard(range) : await fetchReal(range)

  // Safety net for both sources: only valid numbers reach the UI.
  return {
    ...data,
    summary: { ...data.summary, advanced: sanitizeAdvanced(data.summary.advanced) },
  }
}