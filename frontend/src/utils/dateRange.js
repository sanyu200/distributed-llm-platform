export const MAX_RANGE_DAYS = 90

const pad = (n) => String(n).padStart(2, '0')

// 'YYYY-MM-DD' in the user's local time (what <input type="date"> uses).
export const toISODate = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

// Noon avoids off-by-one-day bugs around time zones and daylight saving.
export const parseDay = (iso) => new Date(`${iso}T12:00:00`)

export function presetRange(days) {
  const to = new Date()
  const from = new Date()
  from.setDate(to.getDate() - (days - 1))
  return { from: toISODate(from), to: toISODate(to) }
}

export const daysBetween = (from, to) =>
  Math.round((parseDay(to) - parseDay(from)) / 86400000) + 1

export function eachDay(from, to) {
  const out = []
  const d = parseDay(from)
  const end = parseDay(to)
  while (d <= end) {
    out.push(toISODate(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}

// Returns a translation key, or '' when the range is valid.
export function validateRange({ from, to }) {
  if (!from || !to) return 'dashboard.filters.errorRequired'
  if (from > to) return 'dashboard.filters.errorOrder'
  if (daysBetween(from, to) > MAX_RANGE_DAYS) return 'dashboard.filters.errorMax'
  return ''
}