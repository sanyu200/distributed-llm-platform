import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload } from 'lucide-react'
import Alert from '../Alert'

const JSON_SAMPLE = `{
  "runs": [
    { "users": 1,  "totalRequests": 255,  "failedRequests": 0,
      "avgResponseMs": 1150, "throughputRps": 0.85, "p95Ms": 1700, "p99Ms": 2100 },
    { "users": 5,  "totalRequests": 1110, "failedRequests": 4,
      "avgResponseMs": 1320 }
  ]
}`

const CSV_SAMPLE = `users,totalRequests,failedRequests,avgResponseMs,throughputRps,p95Ms,p99Ms
1,255,0,1150,0.85,1700,2100
5,1110,4,1320,,,`

export default function ImportBox({ onImport, onClear, hasImported }) {
  const { t } = useTranslation()
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null) // { key, params }, translated when rendered

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the same file be chosen again
    if (!file) return
    setBusy(true)
    setError(null)
    const result = await onImport(file)
    if (!result.ok) setError(result.error)
    setBusy(false)
  }

  return (
    <section className="lt-import">
      <div className="lt-import__text">
        <h2>{t('loadTests.import.title')}</h2>
        <p>{t('loadTests.import.text')}</p>
      </div>

      <div className="lt-import__actions">
        <input ref={inputRef} type="file" accept=".json,.csv" hidden onChange={handleFile} />
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => inputRef.current?.click()}>
          <Upload size={16} aria-hidden="true" />
          {busy ? t('loadTests.import.reading') : t('loadTests.import.choose')}
        </button>
        {hasImported && (
          <button type="button" className="btn btn-outline lt-import__clear" onClick={() => { setError(null); onClear() }}>
            {t('loadTests.import.clear')}
          </button>
        )}
      </div>

      {error && (
        <div className="lt-import__error">
          <Alert type="error">{t(error.key, error.params)}</Alert>
        </div>
      )}

      <details className="lt-help">
        <summary>{t('loadTests.import.formatTitle')}</summary>
        <p>{t('loadTests.import.formatText')}</p>
        <p>{t('loadTests.import.formatNote')}</p>
        <pre dir="ltr">{JSON_SAMPLE}</pre>
        <pre dir="ltr">{CSV_SAMPLE}</pre>
      </details>
    </section>
  )
}