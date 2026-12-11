import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, Gauge, Timer, Users } from 'lucide-react'
import useLoadTests from '../hooks/useLoadTests'
import Alert from '../components/Alert'
import KpiCard from '../components/dashboard/KpiCard'
import ImportBox from '../components/loadtest/ImportBox'
import SummaryTable from '../components/loadtest/SummaryTable'
import { ErrorRateChart, RequestsChart, ResponseTimeChart, ThroughputChart } from '../components/loadtest/LoadCharts'
import { withDerived } from '../utils/loadTestImport'
import { formatDecimal, formatNumber, formatPercent } from '../utils/format'
import '../components/dashboard/dashboard.css'
import '../components/loadtest/loadtest.css'

export default function LoadTests() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const { runs: rawRuns, source, fileName, loading, error, importFile, clearImport } = useLoadTests()
  const runs = useMemo(() => rawRuns.map(withDerived), [rawRuns])
  const hasData = runs.length > 0

  // Highlights are computed from the runs. A card appears only if its data exists.
  const first = runs[0]
  const last = runs[runs.length - 1]
  const withRps = runs.filter((r) => r.throughputRps != null)
  const peak = withRps.length
    ? withRps.reduce((best, r) => (r.throughputRps > best.throughputRps ? r : best))
    : null
  const withRate = runs.filter((r) => r.errorRate != null)
  const worst = withRate.length
    ? withRate.reduce((best, r) => (r.errorRate > best.errorRate ? r : best))
    : null
  const factor = runs.length > 1 && first.avgResponseMs > 0 ? last.avgResponseMs / first.avgResponseMs : null

  const atUsers = (u) => t('loadTests.kpi.atUsers', { users: formatNumber(u, lang) })
  const rateTone = worst && (worst.errorRate >= 0.05 ? 'bad' : worst.errorRate > 0 ? 'warn' : 'good')

  return (
    <div className="container dash">
      <header className="dash__head">
        <div>
          <h1>{t('loadTests.title')}</h1>
          <p className="dash__subtitle">{t('loadTests.subtitle')}</p>
        </div>
        {source === 'demo' && <span className="dash__demo">{t('loadTests.demoBadge')}</span>}
      </header>

      {source === 'demo' && (
        <div className="dash__notice dash__notice--demo" role="note">{t('loadTests.demoNotice')}</div>
      )}
      {source === 'imported' && (
        <div className="dash__notice" role="note">{t('loadTests.importedNotice', { name: fileName })}</div>
      )}

      <ImportBox onImport={importFile} onClear={clearImport} hasImported={source === 'imported'} />

      {error && <div className="dash__error"><Alert type="error">{error}</Alert></div>}

      {loading && !hasData && (
        <div className="charts" aria-hidden="true">
          <div className="skeleton skeleton--chart chart-card--wide" />
          <div className="skeleton skeleton--chart" />
        </div>
      )}

      {!hasData && !loading && !error && (
        <div className="lt-empty">
          <h2>{t('loadTests.emptyTitle')}</h2>
          <p>{t('loadTests.emptyText')}</p>
        </div>
      )}

      {hasData && (
        <>
          <section className="kpis">
            <KpiCard icon={Users} label={t('loadTests.kpi.tests')}
              value={runs.map((r) => formatNumber(r.users, lang)).join(' · ')}
              hint={t('loadTests.kpi.testsHint', { n: formatNumber(runs.length, lang) })} />

            {peak && (
              <KpiCard icon={Gauge} tone="good" label={t('loadTests.kpi.peak')}
                value={t('dashboard.kpi.rps', { value: formatDecimal(peak.throughputRps, lang, 2) })}
                hint={atUsers(peak.users)} />
            )}

            <KpiCard icon={Timer} label={t('loadTests.kpi.slowest')}
              value={t('dashboard.kpi.ms', { value: formatNumber(Math.round(last.avgResponseMs), lang) })}
              hint={factor
                ? t('loadTests.kpi.slowestHint', { factor: formatDecimal(factor, lang, 1), baseUsers: formatNumber(first.users, lang) })
                : atUsers(last.users)} />

            {worst && (
              <KpiCard icon={AlertTriangle} tone={rateTone} label={t('loadTests.kpi.maxError')}
                value={formatPercent(worst.errorRate, lang)} hint={atUsers(worst.users)} />
            )}
          </section>

          <section className="charts">
            <ResponseTimeChart runs={runs} />
            <ThroughputChart runs={runs} />
            <RequestsChart runs={runs} />
            <ErrorRateChart runs={runs} />
            <SummaryTable runs={runs} />
          </section>
        </>
      )}
    </div>
  )
}