import { useTranslation } from 'react-i18next'
import {
  Activity, AlertTriangle, CheckCircle2, Clock, Cpu, Gauge, Hourglass,
  MemoryStick, RefreshCw, Timer, TrendingUp, Users, XCircle,
} from 'lucide-react'
import useDashboard from '../hooks/useDashboard'
import Alert from '../components/Alert'
import KpiCard from '../components/dashboard/KpiCard'
import DashboardFilters from '../components/dashboard/DashboardFilters'
import RequestsChart from '../components/dashboard/RequestsChart'
import LatencyChart from '../components/dashboard/LatencyChart'
import SuccessFailureChart from '../components/dashboard/SuccessFailureChart'
import ErrorsChart from '../components/dashboard/ErrorsChart'
import ModelUsageTable from '../components/dashboard/ModelUsageTable'
import { formatDecimal, formatNumber, formatPercent, formatTime } from '../utils/format'
import '../components/dashboard/dashboard.css'

const MOCK = import.meta.env.VITE_USE_MOCK === 'true'

function DashboardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="kpis">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton skeleton--kpi" />)}
      </div>
      <div className="charts">
        <div className="skeleton skeleton--chart chart-card--wide" />
        <div className="skeleton skeleton--chart" />
        <div className="skeleton skeleton--chart chart-card--wide" />
        <div className="skeleton skeleton--chart" />
      </div>
    </div>
  )
}

// Colour a resource card when usage is high.
const loadTone = (v) => (v >= 90 ? 'bad' : v >= 75 ? 'warn' : 'default')

export default function Dashboard() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const { range, setRange, data, loading, error, lastUpdated, refresh } = useDashboard()

  const s = data?.summary
  const total = s?.totalRequests ?? 0
  const successRate = total ? s.successfulRequests / total : 0
  const errorRate = total ? s.failedRequests / total : 0

  // Advanced KPIs: only the ones with a valid value are kept.
  const adv = s?.advanced
  const ms = (v) => t('dashboard.kpi.ms', { value: formatNumber(Math.round(v), lang) })
  const pct = (v) => formatPercent(v / 100, lang)

  const advancedCards = [
    { key: 'throughputRps', id: 'throughput', icon: Gauge,
      value: (v) => t('dashboard.kpi.rps', { value: formatDecimal(v, lang, v < 10 ? 2 : 1) }) },
    { key: 'concurrentRequests', id: 'concurrent', icon: Users,
      value: (v) => formatNumber(Math.round(v), lang) },
    { key: 'p95LatencyMs', id: 'p95', icon: Clock, value: ms },
    { key: 'p99LatencyMs', id: 'p99', icon: Hourglass, value: ms },
    { key: 'cpuPercent', id: 'cpu', icon: Cpu, value: pct, meter: true },
    { key: 'ramPercent', id: 'ram', icon: MemoryStick, value: pct, meter: true },
  ].filter((c) => adv?.[c.key] != null)

  return (
    <div className="container dash">
      <header className="dash__head">
        <div>
          <h1>{t('dashboard.title')}</h1>
          <p className="dash__subtitle">{t('dashboard.subtitle')}</p>
        </div>
        <div className="dash__actions">
          {lastUpdated && (
            <span className="dash__updated">
              {t('dashboard.lastUpdated', { time: formatTime(lastUpdated.toISOString(), lang) })}
            </span>
          )}
          <button className="btn btn-primary dash__refresh" onClick={refresh} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'is-spinning' : ''} aria-hidden="true" />
            {loading ? t('dashboard.refreshing') : t('dashboard.refresh')}
          </button>
        </div>
      </header>

      {MOCK && <div className="dash__notice">{t('dashboard.mockNotice')}</div>}

      <DashboardFilters range={range} onChange={setRange} />

      {error && (
        <div className="dash__error">
          <Alert type="error">{error}</Alert>
          <button className="btn btn-outline dash__retry" onClick={refresh}>{t('dashboard.retry')}</button>
        </div>
      )}

      {!data && loading && <DashboardSkeleton />}

      {data && (
        <div className={loading ? 'is-refreshing' : ''} aria-busy={loading}>
          <h2 className="dash__group">{t('dashboard.groups.overview')}</h2>
          <section className="kpis kpis--max3">
            <KpiCard icon={Activity} label={t('dashboard.kpi.total')} value={formatNumber(s.totalRequests, lang)} />
            <KpiCard icon={CheckCircle2} tone="good" label={t('dashboard.kpi.successful')} value={formatNumber(s.successfulRequests, lang)} />
            <KpiCard icon={XCircle} tone="bad" label={t('dashboard.kpi.failed')} value={formatNumber(s.failedRequests, lang)} />
            <KpiCard icon={Timer} label={t('dashboard.kpi.avgResponse')} value={ms(s.avgLatencyMs)} />
            <KpiCard icon={TrendingUp} tone="good" label={t('dashboard.kpi.successRate')} value={formatPercent(successRate, lang)} />
            <KpiCard icon={AlertTriangle} tone="bad" label={t('dashboard.kpi.errorRate')} value={formatPercent(errorRate, lang)} />
          </section>

          {advancedCards.length > 0 && (
            <>
              <div className="dash__group-row">
                <h2 className="dash__group">{t('dashboard.groups.performance')}</h2>
                {MOCK && <span className="dash__demo">{t('dashboard.demoBadge')}</span>}
              </div>
              <section className="kpis kpis--max3">
                {advancedCards.map((c) => {
                  const v = adv[c.key]
                  return (
                    <KpiCard
                      key={c.key}
                      icon={c.icon}
                      label={t(`dashboard.kpi.${c.id}`)}
                      hint={t(`dashboard.kpi.${c.id}Hint`)}
                      value={c.value(v)}
                      meter={c.meter ? v : undefined}
                      tone={c.meter ? loadTone(v) : 'default'}
                    />
                  )
                })}
              </section>
            </>
          )}

          <section className="charts">
            <RequestsChart data={data.timeseries} />
            <SuccessFailureChart successful={s.successfulRequests} failed={s.failedRequests} />
            <LatencyChart data={data.timeseries} />
            <ErrorsChart data={data.errorsByType} />
            {data.modelUsage?.length > 0 && <ModelUsageTable data={data.modelUsage} />}
          </section>
        </div>
      )}
    </div>
  )
}