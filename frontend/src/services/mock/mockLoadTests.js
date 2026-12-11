const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// DEMO DATA ONLY: invented numbers that mimic a typical load curve
// (latency grows, throughput levels off, failures appear under heavy load).
// These are NOT real measurements of the platform.
const DEMO_RUNS = [
  { users: 1,  totalRequests: 255,  failedRequests: 0,   avgResponseMs: 1150, throughputRps: 0.85, p95Ms: 1700,  p99Ms: 2100 },
  { users: 5,  totalRequests: 1110, failedRequests: 4,   avgResponseMs: 1320, throughputRps: 3.7,  p95Ms: 2100,  p99Ms: 2700 },
  { users: 10, totalRequests: 1650, failedRequests: 21,  avgResponseMs: 1750, throughputRps: 5.5,  p95Ms: 3100,  p99Ms: 4200 },
  { users: 20, totalRequests: 1860, failedRequests: 112, avgResponseMs: 3200, throughputRps: 6.2,  p95Ms: 5800,  p99Ms: 7600 },
  { users: 50, totalRequests: 1920, failedRequests: 403, avgResponseMs: 7400, throughputRps: 6.4,  p95Ms: 12800, p99Ms: 15900 },
]

export async function getLoadTests() {
  await delay(500)
  return DEMO_RUNS.map((run) => ({ ...run }))
}