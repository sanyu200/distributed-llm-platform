import apiClient from './apiClient'
import { ENDPOINTS } from './endpoints'
import * as mockDashboard from './mock/mockDashboard'
import { sanitizeAdvanced } from '../utils/metrics'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/* ------------------------------------------------------------------
   ADAPTERS: backend format -> our internal format.
   TODO(teammate): adjust all of these to the real API contract.
   If the backend returns everything in one response, replace the
   Promise.all below with a single call and split the result.
   ------------------------------------------------------------------ */

// Query parameters sent with every monitoring request. range = { from, to }
// as 'YYYY-MM-DD' strings. Rename or reformat to match the backend.
function toParams({ from, to }) {
  return { from, to }
}

// The six optional performance metrics. Any field the backend does not
// provide can be left undefined: its card is then hidden automatically.
// Units expected here: throughput in requests/second, latencies in
// milliseconds, CPU and RAM as a percentage from 0 to 100 (convert here if
// the backend sends a 0 to 1 ratio). The field names are placeholders.
// If these come from a different endpoint, merge them in getDashboard.
function toAdvanced(raw) {
  return {
    throughputRps: raw.throughput_rps,
    concurrentRequests: raw.concurrent_requests,
    p95LatencyMs: raw.p95_latency_ms,
    p99LatencyMs: raw.p99_latency_ms,
    cpuPercent: raw.cpu_percent,
    ramPercent: raw.ram_percent,
  }
}

function toSummary(raw) {
  return {
    totalRequests: raw.total_requests,
    successfulRequests: raw.successful_requests,
    failedRequests: raw.failed_requests,
    avgLatencyMs: raw.avg_latency_ms,
    advanced: toAdvanced(raw),
  }
}

// One entry per day: { date: 'YYYY-MM-DD', total, successful, failed, avgLatencyMs }
function toTimeseries(raw) {
  return raw.map((p) => ({
    date: p.date,
    total: p.total,
    successful: p.successful,
    failed: p.failed,
    avgLatencyMs: p.avg_latency_ms,
  }))
}

// type should be a stable code (e.g. "timeout"). Known codes are translated.
function toErrors(raw) {
  return raw.map((e) => ({ type: e.error_type, count: e.count }))
}

function toModels(raw) {
  return raw.map((m) => ({ model: m.model_name, requests: m.requests, avgLatencyMs: m.avg_latency_ms }))
}
/* ------------------------------------------------------------------ */

function assertConfigured(path, name) {
  if (!path) {
    throw new Error(
      `The "${name}" endpoint is not configured yet. Set it in src/services/endpoints.js or use VITE_USE_MOCK=true.`,
    )
  }
}

async function fetchReal(range) {
  assertConfigured(ENDPOINTS.monitoringSummary, 'monitoringSummary')
  assertConfigured(ENDPOINTS.monitoringTimeseries, 'monitoringTimeseries')
  assertConfigured(ENDPOINTS.monitoringErrors, 'monitoringErrors')

  const params = toParams(range)
  const [summary, timeseries, errors, models] = await Promise.all([
    apiClient.get(ENDPOINTS.monitoringSummary, { params }),
    apiClient.get(ENDPOINTS.monitoringTimeseries, { params }),
    apiClient.get(ENDPOINTS.monitoringErrors, { params }),
    // Model usage is optional ("if available").
    ENDPOINTS.monitoringModels ? apiClient.get(ENDPOINTS.monitoringModels, { params }) : null,
  ])

  return {
    summary: toSummary(summary.data),
    timeseries: toTimeseries(timeseries.data),
    errorsByType: toErrors(errors.data),
    modelUsage: models ? toModels(models.data) : [],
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