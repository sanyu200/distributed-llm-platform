// Allowed [min, max] for each optional metric. Anything outside is treated as missing.
export const METRIC_RANGES = {
  throughputRps: [0, 1_000_000],
  concurrentRequests: [0, 1_000_000],
  p95LatencyMs: [0, 3_600_000],
  p99LatencyMs: [0, 3_600_000],
  cpuPercent: [0, 100],
  ramPercent: [0, 100],
}

// Returns the number if it is valid, otherwise null. Strings, NaN, null and
// undefined are all rejected. A real 0 is kept.
export function validMetric(value, [min, max]) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return value >= min && value <= max ? value : null
}

// Always returns all six keys, each a valid number or null.
export function sanitizeAdvanced(raw) {
  const out = {}
  for (const [key, range] of Object.entries(METRIC_RANGES)) {
    out[key] = validMetric(raw?.[key], range)
  }
  return out
}