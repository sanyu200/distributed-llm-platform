import { useCallback, useEffect, useState } from 'react'
import * as loadTestService from '../services/loadTestService'
import { normalizeError } from '../services/errors'

export default function useLoadTests() {
  const [demoRuns, setDemoRuns] = useState([])
  const [imported, setImported] = useState(null) // { name, runs }, kept in memory only
  const [loading, setLoading] = useState(loadTestService.DEMO_AVAILABLE)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loadTestService.DEMO_AVAILABLE) return undefined
    let cancelled = false
    loadTestService
      .getDemoRuns()
      .then((runs) => !cancelled && setDemoRuns(runs))
      .catch((err) => !cancelled && setError(normalizeError(err).message))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [])

  const importFile = useCallback(async (file) => {
    const result = await loadTestService.parseFile(file)
    if (result.ok) setImported({ name: file.name, runs: result.runs })
    return result
  }, [])

  const clearImport = useCallback(() => setImported(null), [])

  // Imported results take priority over demo data.
  const source = imported ? 'imported' : demoRuns.length > 0 ? 'demo' : 'none'

  return {
    runs: imported ? imported.runs : demoRuns,
    source,
    fileName: imported?.name ?? '',
    loading,
    error,
    importFile,
    clearImport,
  }
}