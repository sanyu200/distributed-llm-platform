import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MAX_RANGE_DAYS, presetRange, toISODate, validateRange } from '../../utils/dateRange'

const PRESETS = [7, 30, 90]

export default function DashboardFilters({ range, onChange }) {
  const { t } = useTranslation()
  const [mode, setMode] = useState(30) // 7 | 30 | 90 | 'custom'
  const [draft, setDraft] = useState(range)
  const today = toISODate(new Date())
  const error = mode === 'custom' ? validateRange(draft) : ''

  const pickPreset = (days) => {
    setMode(days)
    onChange(presetRange(days))
  }

  const pickCustom = () => {
    setMode('custom')
    setDraft(range)
  }

  const changeDraft = (field, value) => {
    const next = { ...draft, [field]: value }
    setDraft(next)
    if (!validateRange(next)) onChange(next)
  }

  return (
    <div className="dash-filters">
      <div className="dash-filters__row" role="group" aria-label={t('dashboard.filters.label')}>
        <div className="dash-filters__presets">
          {PRESETS.map((days) => (
            <button
              key={days}
              type="button"
              className={mode === days ? 'is-active' : ''}
              aria-pressed={mode === days}
              onClick={() => pickPreset(days)}
            >
              {t(`dashboard.filters.last${days}`)}
            </button>
          ))}
          <button
            type="button"
            className={mode === 'custom' ? 'is-active' : ''}
            aria-pressed={mode === 'custom'}
            onClick={pickCustom}
          >
            {t('dashboard.filters.custom')}
          </button>
        </div>

        {mode === 'custom' && (
          <div className="dash-filters__custom">
            <label>
              {t('dashboard.filters.from')}
              <input type="date" value={draft.from} max={today} onChange={(e) => changeDraft('from', e.target.value)} />
            </label>
            <label>
              {t('dashboard.filters.to')}
              <input type="date" value={draft.to} max={today} onChange={(e) => changeDraft('to', e.target.value)} />
            </label>
          </div>
        )}
      </div>

      {error && (
        <p className="dash-filters__error" role="alert">
          {t(error, { days: MAX_RANGE_DAYS })}
        </p>
      )}
    </div>
  )
}