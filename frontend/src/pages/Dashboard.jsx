import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Activity, AlertTriangle, CheckCircle2, Clock, Cpu, Gauge, Hourglass,
  MemoryStick, RefreshCw, Timer, TrendingUp, Users, XCircle, PieChart as PieIcon,
} from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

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
import apiClient from '../services/apiClient'

import '../components/dashboard/dashboard.css'

const MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// ---------- Topics chart: texts (EN / FR / AR), colours and CSS ----------
const TOPIC_TEXTS = {
  en: {
    title: 'Questions by topic',
    total: 'questions',
    empty: 'No questions classified yet. Ask a few questions in the chat.',
    avg: 'Avg. response time',
    ms: 'ms',
    names: {
      irrigation: 'Irrigation', pests: 'Pests', diseases: 'Diseases', fertilizer: 'Fertilizer',
      soil: 'Soil', harvest: 'Harvest', planting: 'Planting', weather: 'Weather', other: 'Other',
    },
  },
  fr: {
    title: 'Questions par sujet',
    total: 'questions',
    empty: 'Aucune question classée pour le moment. Posez quelques questions dans le chat.',
    avg: 'Temps de réponse moyen',
    ms: 'ms',
    names: {
      irrigation: 'Irrigation', pests: 'Ravageurs', diseases: 'Maladies', fertilizer: 'Engrais',
      soil: 'Sol', harvest: 'Récolte', planting: 'Plantation', weather: 'Météo', other: 'Autre',
    },
  },
  ar: {
    title: 'الأسئلة حسب الموضوع',
    total: 'سؤال',
    empty: 'لم يتم تصنيف أي سؤال بعد. اطرح بعض الأسئلة في المحادثة.',
    avg: 'متوسط زمن الاستجابة',
    ms: 'مللي ثانية',
    names: {
      irrigation: 'الري', pests: 'الآفات', diseases: 'الأمراض', fertilizer: 'الأسمدة',
      soil: 'التربة', harvest: 'الحصاد', planting: 'الزراعة', weather: 'الطقس', other: 'أخرى',
    },
  },
}

// One fixed colour per topic, so a topic keeps its colour when the order changes.
const TOPIC_COLORS = {
  irrigation: '#2f80c2', pests: '#c0562f', diseases: '#e08a1e', fertilizer: '#7a9a3a',
  soil: '#8b6b4a', harvest: '#d4a72c', planting: '#3f8f4f', weather: '#6fb1d6', other: '#9aa39a',
}

// Only the layout that dashboard.css does not already have (the rest reuses its classes).
const TOPICS_CSS = `
.tp__title { display: flex; align-items: center; gap: .5rem; }
.tp__body { display: grid; grid-template-columns: minmax(220px, 320px) 1fr; gap: var(--space-3); align-items: center; }
@media (max-width: 720px) { .tp__body { grid-template-columns: 1fr; } }
.tp__chart { position: relative; height: 270px; }
.tp__center { position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; pointer-events: none; }
.tp__total { font-size: 1.9rem; font-weight: 700; line-height: 1; }
.tp__total-label { margin-top: .25rem; font-size: .8rem; opacity: .65; }
.tp__list { gap: .9rem !important; margin: 0 !important; }
.tp__list li { flex-wrap: wrap; row-gap: .3rem; }
.tp__name { font-weight: 600; }
.tp__list .share__bar { flex: 1 1 100%; height: 6px; }
.tp__meta { flex: 1 1 100%; font-size: .8rem; opacity: .65; }
`

function TopicTooltip({ active, payload, total, lang, txt }) {
  if (!active || !payload?.length) return null
  const r = payload[0].payload
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__row">
        <span className="chart-tooltip__dot" style={{ background: r.color }} />
        {r.name}
        <b>{formatNumber(r.count, lang)} · {formatPercent(r.count / total, lang)}</b>
      </div>
      {r.avg != null && (
        <div style={{ opacity: 0.7 }}>
          {txt.avg}: {formatNumber(Math.round(r.avg), lang)} {txt.ms}
        </div>
      )}
    </div>
  )
}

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

const loadTone = (v) => (v >= 90 ? 'bad' : v >= 75 ? 'warn' : 'default')

export default function Dashboard() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const { range, setRange, data, loading, error, lastUpdated, refresh } = useDashboard()

  // State for the topics chart
  const [topics, setTopics] = useState([])
  const [loadingTopics, setLoadingTopics] = useState(true)

  // Fetch topics data (also reloads when the dashboard is refreshed)
  useEffect(() => {
    async function fetchTopics() {
      try {
        setLoadingTopics(true)
        const { data: topicsData } = await apiClient.get('/metrics/topics')
        setTopics(topicsData || [])
      } catch (err) {
        console.error('Failed to load topics data', err)
      } finally {
        setLoadingTopics(false)
      }
    }
    fetchTopics()
  }, [range, lastUpdated])

  // Topics chart data, translated to the current language
  const txt = TOPIC_TEXTS[lang] || TOPIC_TEXTS[(lang || '').slice(0, 2)] || TOPIC_TEXTS.en
  const topicRows = topics
    .filter((d) => d.count > 0)
    .map((d) => ({
      topic: d.topic,
      name: txt.names[d.topic] || d.topic,
      count: d.count,
      avg: d.avg_latency_ms,
      color: TOPIC_COLORS[d.topic] || '#9aa39a',
    }))
    .sort((a, b) => (a.topic === 'other') - (b.topic === 'other') || b.count - a.count) // "other" last
  const topicsTotal = topicRows.reduce((sum, r) => sum + r.count, 0)

  const s = data?.summary
  const total = s?.totalRequests ?? 0
  const successRate = total ? s.successfulRequests / total : 0
  const errorRate = total ? s.failedRequests / total : 0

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
          <section className="kpis">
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
              <section className="kpis">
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

            {/* --- Topics donut chart --- */}
            <div className="chart-card chart-card--full">
              <style>{TOPICS_CSS}</style>
              <h3 className="chart-card__title tp__title"><PieIcon size={20} aria-hidden="true" />{txt.title}</h3>

              {loadingTopics && topicRows.length === 0 ? (
                <div className="skeleton skeleton--chart" />
              ) : topicRows.length === 0 ? (
                <p className="chart-card__empty">{txt.empty}</p>
              ) : (
                <div className="tp__body">
                  <div className="tp__chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={topicRows} dataKey="count" nameKey="name" innerRadius="62%" outerRadius="92%"
                             paddingAngle={2} stroke="none">
                          {topicRows.map((r) => <Cell key={r.topic} fill={r.color} />)}
                        </Pie>
                        <Tooltip content={<TopicTooltip total={topicsTotal} lang={lang} txt={txt} />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="tp__center">
                      <span className="tp__total">{formatNumber(topicsTotal, lang)}</span>
                      <span className="tp__total-label">{txt.total}</span>
                    </div>
                  </div>

                  <ul className="chart-legend chart-legend--list tp__list">
                    {topicRows.map((r) => {
                      const share = r.count / topicsTotal
                      return (
                        <li key={r.topic}>
                          <span className="chart-legend__dot" style={{ background: r.color }} />
                          <span className="tp__name">{r.name}</span>
                          <span className="chart-legend__value">
                            {formatNumber(r.count, lang)} ({formatPercent(share, lang)})
                          </span>
                          <div className="share__bar">
                            <span style={{ width: `${share * 100}%`, background: r.color }} />
                          </div>
                          {r.avg != null && (
                            <span className="tp__meta">
                              {txt.avg}: {formatNumber(Math.round(r.avg), lang)} {txt.ms}
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}
            </div>
            {/* --- END Topics donut chart --- */}
          </section>
        </div>
      )}
    </div>
  )
}