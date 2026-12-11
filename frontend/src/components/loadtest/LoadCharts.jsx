import { useTranslation } from 'react-i18next'
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import ChartCard from '../dashboard/ChartCard'
import ChartTooltip from '../dashboard/ChartTooltip'
import { COLORS, axisProps } from '../dashboard/chartTheme'
import { formatDecimal, formatNumber, formatPercent } from '../../utils/format'

const MARGIN = { top: 8, right: 16, left: 0, bottom: 8 }
const CURSOR = { fill: 'rgba(9, 45, 32, 0.06)' }

// A function returning an element (not a component), so Recharts accepts it as a child.
const usersAxis = (t, lang) => (
  <XAxis
    dataKey="users"
    {...axisProps}
    height={48}
    tickFormatter={(u) => formatNumber(u, lang)}
    label={{ value: t('loadTests.axisUsers'), position: 'insideBottom', offset: -2, fill: COLORS.tick, fontSize: 12 }}
  />
)

function useChartText() {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  return {
    t,
    lang,
    ms: (v) => t('dashboard.kpi.ms', { value: formatNumber(Math.round(v), lang) }),
    usersLabel: (u) => t('loadTests.usersLabel', { users: formatNumber(u, lang) }),
  }
}

export function ResponseTimeChart({ runs }) {
  const { t, lang, ms, usersLabel } = useChartText()
  const hasP95 = runs.some((r) => r.p95Ms != null)
  const hasP99 = runs.some((r) => r.p99Ms != null)

  const legend = [
    { label: t('dashboard.series.latency'), color: COLORS.olive },
    hasP95 && { label: t('dashboard.kpi.p95'), color: COLORS.brown },
    hasP99 && { label: t('dashboard.kpi.p99'), color: COLORS.danger },
  ].filter(Boolean)

  return (
    <ChartCard title={t('loadTests.charts.responseTime')} size="wide" legend={legend} height={300}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={runs} margin={MARGIN}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          {usersAxis(t, lang)}
          <YAxis {...axisProps} width={56} tickFormatter={(v) => formatNumber(v, lang)} />
          <Tooltip content={<ChartTooltip formatLabel={usersLabel} formatValue={ms} />} />
          <Line type="monotone" dataKey="avgResponseMs" name={t('dashboard.series.latency')}
            stroke={COLORS.olive} strokeWidth={2.5} dot={{ r: 4 }} activeDot={{ r: 6 }} />
          {hasP95 && (
            <Line type="monotone" dataKey="p95Ms" name={t('dashboard.kpi.p95')}
              stroke={COLORS.brown} strokeWidth={2} strokeDasharray="6 4" dot={{ r: 3 }} />
          )}
          {hasP99 && (
            <Line type="monotone" dataKey="p99Ms" name={t('dashboard.kpi.p99')}
              stroke={COLORS.danger} strokeWidth={2} strokeDasharray="2 4" dot={{ r: 3 }} />
          )}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function ThroughputChart({ runs }) {
  const { t, lang, usersLabel } = useChartText()
  const rps = (v) => t('dashboard.kpi.rps', { value: formatDecimal(v, lang, 2) })

  return (
    <ChartCard
      title={t('loadTests.charts.throughput')}
      legend={[{ label: t('dashboard.kpi.throughput'), color: COLORS.soft }]}
      isEmpty={!runs.some((r) => r.throughputRps != null)}
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={runs} margin={MARGIN}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          {usersAxis(t, lang)}
          <YAxis {...axisProps} width={44} tickFormatter={(v) => formatDecimal(v, lang, 1)} />
          <Tooltip cursor={CURSOR} content={<ChartTooltip formatLabel={usersLabel} formatValue={rps} />} />
          <Bar dataKey="throughputRps" name={t('dashboard.kpi.throughput')}
            fill={COLORS.soft} radius={[6, 6, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function RequestsChart({ runs }) {
  const { t, lang, usersLabel } = useChartText()
  const data = runs.map((r) => ({ users: r.users, successful: r.successfulRequests, failed: r.failedRequests }))

  const legend = [
    { label: t('dashboard.series.successful'), color: COLORS.olive },
    { label: t('dashboard.series.failed'), color: COLORS.danger },
  ]

  return (
    <ChartCard title={t('loadTests.charts.requests')} size="wide" legend={legend} height={300}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={MARGIN}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          {usersAxis(t, lang)}
          <YAxis {...axisProps} width={56} allowDecimals={false} tickFormatter={(v) => formatNumber(v, lang)} />
          <Tooltip cursor={CURSOR}
            content={<ChartTooltip formatLabel={usersLabel} formatValue={(v) => formatNumber(v, lang)} />} />
          <Bar dataKey="successful" stackId="req" name={t('dashboard.series.successful')}
            fill={COLORS.olive} maxBarSize={56} />
          <Bar dataKey="failed" stackId="req" name={t('dashboard.series.failed')}
            fill={COLORS.danger} radius={[6, 6, 0, 0]} maxBarSize={56} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

export function ErrorRateChart({ runs }) {
  const { t, lang, usersLabel } = useChartText()

  return (
    <ChartCard
      title={t('loadTests.charts.errorRate')}
      legend={[{ label: t('dashboard.kpi.errorRate'), color: COLORS.danger }]}
      isEmpty={!runs.some((r) => r.errorRate != null)}
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={runs} margin={MARGIN}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          {usersAxis(t, lang)}
          <YAxis {...axisProps} width={52} domain={[0, 'auto']} tickFormatter={(v) => formatPercent(v, lang)} />
          <Tooltip cursor={CURSOR}
            content={<ChartTooltip formatLabel={usersLabel} formatValue={(v) => formatPercent(v, lang)} />} />
          <Bar dataKey="errorRate" name={t('dashboard.kpi.errorRate')}
            fill={COLORS.danger} radius={[6, 6, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}