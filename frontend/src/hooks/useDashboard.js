
import { useEffect, useState } from 'react'
import * as dashboardService from '../services/dashboardService'
import { normalizeError } from '../services/errors'
import { presetRange } from '../utils/dateRange'

export default function useDashboard() {
  const [range, setRange] = useState(() => presetRange(30))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Called when the user changes the date range.
  function handleRangeChange(nextRange) {
    setLoading(true)
    setError('')
    setRange(nextRange)
  }

  // Called when the user clicks Refresh.
  function refresh() {
    setLoading(true)
    setError('')
    setReloadKey((key) => key + 1)
  }

  // Fetch dashboard data when the range changes or Refresh is clicked.
  useEffect(() => {
    let cancelled = false

    dashboardService
      .getDashboard(range)
      .then((result) => {
        if (cancelled) return
        setData(result)
        setLastUpdated(new Date())
      })
      .catch((err) => {
        if (!cancelled) {
          setError(normalizeError(err).message)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [range, reloadKey])

  return {
    range,
    setRange: handleRangeChange,
    data,
    loading,
    error,
    lastUpdated,
    refresh,
  }
}
