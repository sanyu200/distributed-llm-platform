import { LANGUAGES } from '../i18n'

const localeOf = (lang) => LANGUAGES.find((l) => l.code === lang)?.locale ?? 'en-US'

export const formatTime = (iso, lang) =>
  new Date(iso).toLocaleTimeString(localeOf(lang), { hour: '2-digit', minute: '2-digit' })

export const formatShortDate = (iso, lang) =>
  new Date(iso).toLocaleDateString(localeOf(lang), { month: 'short', day: 'numeric' })

// For 'YYYY-MM-DD' strings (dashboard days).
export const formatChartDate = (day, lang) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(localeOf(lang), { month: 'short', day: 'numeric' })

export const formatFullDate = (day, lang) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(localeOf(lang), {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
  })

export const formatNumber = (n, lang) => new Intl.NumberFormat(localeOf(lang)).format(n)

// ratio 0..1 -> "96.4%"
export const formatPercent = (ratio, lang) =>
  new Intl.NumberFormat(localeOf(lang), {
    style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1,
  }).format(ratio)

export const formatDecimal = (n, lang, digits = 1) =>
  new Intl.NumberFormat(localeOf(lang), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n)