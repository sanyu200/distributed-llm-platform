
import { useTranslation } from 'react-i18next'

// size: 'normal' | 'wide' (2 columns) | 'full' (whole row)
export default function ChartCard({ title, legend, size = 'normal', isEmpty, emptyText, height = 260, bare, children }) {
  const { t } = useTranslation()
  const hasValues = legend?.some((l) => l.value !== undefined)

  return (
    <article className={`chart-card chart-card--${size}`}>
      <h2 className="chart-card__title">{title}</h2>

      {isEmpty ? (
        <p className="chart-card__empty" style={{ minHeight: height / 2 }}>
          {emptyText ?? t('dashboard.empty')}
        </p>
      ) : (
        <>
          {/* Charts always read left-to-right, even in Arabic */}
          <div
            className="chart-card__body"
            dir={bare ? undefined : 'ltr'}
            role={bare ? undefined : 'img'}
            aria-label={bare ? undefined : title}
            style={bare ? undefined : { height }}
          >
            {children}
          </div>

          {legend && (
            <ul className={`chart-legend ${hasValues ? 'chart-legend--list' : ''}`}>
              {legend.map((l) => (
                <li key={l.label}>
                  <span className="chart-legend__dot" style={{ background: l.color }} />
                  <span className="chart-legend__label">{l.label}</span>
                  {l.value !== undefined && (
                    <span className="chart-legend__value">{l.value}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </article>
  )
}
