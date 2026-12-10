import { useTranslation } from 'react-i18next'
import ChartCard from './ChartCard'
import { formatNumber, formatPercent } from '../../utils/format'

export default function ModelUsageTable({ data }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const total = data.reduce((sum, m) => sum + m.requests, 0)

  return (
    <ChartCard title={t('dashboard.charts.modelUsage')} size="full" isEmpty={data.length === 0} bare>
      <div className="table-wrap">
        <table className="model-table">
          <thead>
            <tr>
              <th>{t('dashboard.table.model')}</th>
              <th>{t('dashboard.table.requests')}</th>
              <th>{t('dashboard.table.share')}</th>
              <th>{t('dashboard.table.latency')}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((m) => {
              const share = total ? m.requests / total : 0
              return (
                <tr key={m.model}>
                  <td><bdi className="model-table__name">{m.model}</bdi></td>
                  <td>{formatNumber(m.requests, lang)}</td>
                  <td>
                    <div className="share">
                      <div className="share__bar"><span style={{ width: `${share * 100}%` }} /></div>
                      <span>{formatPercent(share, lang)}</span>
                    </div>
                  </td>
                  <td>{t('dashboard.kpi.ms', { value: formatNumber(Math.round(m.avgLatencyMs), lang) })}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </ChartCard>
  )
}