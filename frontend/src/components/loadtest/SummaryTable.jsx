import { useTranslation } from 'react-i18next'
import ChartCard from '../dashboard/ChartCard'
import { formatDecimal, formatNumber, formatPercent } from '../../utils/format'

const rateClass = (r) => (r >= 0.05 ? 'lt-rate--bad' : r > 0 ? 'lt-rate--warn' : 'lt-rate--good')

export default function SummaryTable({ runs }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const num = (v) => formatNumber(v, lang)
  const ms = (v) => t('dashboard.kpi.ms', { value: num(Math.round(v)) })
  const na = <span aria-label={t('loadTests.table.na')}>—</span>

  // Optional columns appear only if at least one run has the value.
  const showP95 = runs.some((r) => r.p95Ms != null)
  const showP99 = runs.some((r) => r.p99Ms != null)
  const showRps = runs.some((r) => r.throughputRps != null)

  return (
    <ChartCard title={t('loadTests.table.title')} size="full" bare>
      <div className="table-wrap">
        <table className="model-table lt-table">
          <thead>
            <tr>
              <th>{t('loadTests.table.users')}</th>
              <th>{t('dashboard.kpi.avgResponse')}</th>
              {showP95 && <th>{t('dashboard.kpi.p95')}</th>}
              {showP99 && <th>{t('dashboard.kpi.p99')}</th>}
              {showRps && <th>{t('dashboard.kpi.throughput')}</th>}
              <th>{t('dashboard.kpi.total')}</th>
              <th>{t('dashboard.kpi.successful')}</th>
              <th>{t('dashboard.kpi.failed')}</th>
              <th>{t('dashboard.kpi.errorRate')}</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((r) => (
              <tr key={r.users}>
                <td><strong>{num(r.users)}</strong></td>
                <td>{ms(r.avgResponseMs)}</td>
                {showP95 && <td>{r.p95Ms == null ? na : ms(r.p95Ms)}</td>}
                {showP99 && <td>{r.p99Ms == null ? na : ms(r.p99Ms)}</td>}
                {showRps && (
                  <td>{r.throughputRps == null ? na : t('dashboard.kpi.rps', { value: formatDecimal(r.throughputRps, lang, 2) })}</td>
                )}
                <td>{num(r.totalRequests)}</td>
                <td>{num(r.successfulRequests)}</td>
                <td>{num(r.failedRequests)}</td>
                <td className={r.errorRate == null ? '' : rateClass(r.errorRate)}>
                  {r.errorRate == null ? na : formatPercent(r.errorRate, lang)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  )
}