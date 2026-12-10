import { eachDay, parseDay } from '../../utils/dateRange'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/* ---------- tiny seeded random generator (same date -> same numbers) ---------- */
function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Placeholder model names, not the real ones.
const MODELS = [
  { name: 'llm-large-v1', share: 0.5, latencyFactor: 1.2 },
  { name: 'llm-medium-v1', share: 0.35, latencyFactor: 0.95 },
  { name: 'llm-small-v1', share: 0.15, latencyFactor: 0.6 },
]

const ERROR_TYPES = [
  { type: 'timeout', weight: 0.34 },
  { type: 'rate_limit', weight: 0.22 },
  { type: 'server_error', weight: 0.2 },
  { type: 'invalid_response', weight: 0.12 },
  { type: 'network', weight: 0.08 },
  { type: 'auth_error', weight: 0.04 },
]

// Split `total` by weights; the last item takes the remainder so the sum is exact.
function allocate(total, weights) {
  let left = total
  return weights.map((w, i) => {
    const n = i === weights.length - 1 ? left : Math.min(left, Math.round(total * w))
    left -= n
    return n
  })
}

function buildDay(date) {
  const rand = mulberry32(hash(date))
  const day = parseDay(date)
  const weekend = [0, 6].includes(day.getDay())
  const trend = 1 + 0.15 * Math.sin(day.getTime() / 86400000 / 9)

  const total = Math.round((weekend ? 90 : 170) * (0.8 + rand() * 0.4) * trend)
  const incident = rand() < 0.06 // occasional bad day
  const failRate = 0.03 + rand() * 0.04 + (incident ? 0.08 + rand() * 0.1 : 0)
  const failed = Math.round(total * failRate)
  const avgLatencyMs = Math.round(1100 + rand() * 500 + (incident ? 600 : 0))

  const rawShares = MODELS.map((m) => m.share * (0.85 + rand() * 0.3))
  const sum = rawShares.reduce((a, b) => a + b, 0)

  return {
    date, total, failed, successful: total - failed, avgLatencyMs,
    errors: allocate(failed, ERROR_TYPES.map((e) => e.weight)),
    models: allocate(total, rawShares.map((s) => s / sum)),
  }
}
// Test aid: list keys here to see the dashboard hide those cards,
// e.g. ['cpuPercent', 'ramPercent']. Leave empty normally.
const MOCK_OMIT = []

// Demo values only. Deterministic for a given range, and consistent
// (P99 > P95 > average).
function buildAdvanced(from, to, avgLatencyMs) {
  if (!avgLatencyMs) return {}
  const rand = mulberry32(hash(`advanced:${from}:${to}`))
  const p95 = Math.round(avgLatencyMs * (1.8 + rand() * 0.4))
  const all = {
    throughputRps: +(1.5 + rand() * 3).toFixed(2),
    concurrentRequests: Math.round(6 + rand() * 18),
    p95LatencyMs: p95,
    p99LatencyMs: Math.round(p95 * (1.3 + rand() * 0.3)),
    cpuPercent: +(35 + rand() * 35).toFixed(1),
    ramPercent: +(48 + rand() * 24).toFixed(1),
  }
  MOCK_OMIT.forEach((key) => { all[key] = null })
  return all
}

export async function getDashboard({ from, to }) {
  await delay(700)
  const days = eachDay(from, to).map(buildDay)

  const errorTotals = ERROR_TYPES.map(() => 0)
  const modelAgg = MODELS.map(() => ({ requests: 0, latencySum: 0 }))
  let total = 0, failed = 0, latencySum = 0

  days.forEach((d) => {
    total += d.total
    failed += d.failed
    latencySum += d.total * d.avgLatencyMs
    d.errors.forEach((n, i) => { errorTotals[i] += n })
    d.models.forEach((n, i) => {
      modelAgg[i].requests += n
      modelAgg[i].latencySum += n * d.avgLatencyMs * MODELS[i].latencyFactor
    })
  })

  const avgLatencyMs = total ? Math.round(latencySum / total) : 0

  return {
    summary: {
      totalRequests: total,
      successfulRequests: total - failed,
      failedRequests: failed,
      avgLatencyMs,
      advanced: buildAdvanced(from, to, avgLatencyMs),
    },
    timeseries: days.map(({ date, total: t, successful, failed: f, avgLatencyMs }) => ({
      date, total: t, successful, failed: f, avgLatencyMs,
    })),
    errorsByType: ERROR_TYPES
      .map((e, i) => ({ type: e.type, count: errorTotals[i] }))
      .filter((e) => e.count > 0)
      .sort((a, b) => b.count - a.count),
    modelUsage: MODELS
      .map((m, i) => ({
        model: m.name,
        requests: modelAgg[i].requests,
        avgLatencyMs: modelAgg[i].requests ? Math.round(modelAgg[i].latencySum / modelAgg[i].requests) : 0,
      }))
      .filter((m) => m.requests > 0)
      .sort((a, b) => b.requests - a.requests),
  }
}