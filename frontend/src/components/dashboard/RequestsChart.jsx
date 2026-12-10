import { useTranslation } from 'react-i18next'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard from './ChartCard'
import ChartTooltip from './ChartTooltip'
import { COLORS, axisProps } from './chartTheme'
import { formatChartDate, formatFullDate, formatNumber } from '../../utils/format'

export default function RequestsChart({ data }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage

  const legend = [
    { label: t('dashboard.series.requests'), color: COLORS.olive },
    { label: t('dashboard.series.failed'), color: COLORS.danger },
  ]

  return (
    <ChartCard title={t('dashboard.charts.requestsOverTime')} size="wide" legend={legend} isEmpty={data.length === 0}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="fillRequests" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.olive} stopOpacity={0.35} />
              <stop offset="100%" stopColor={COLORS.olive} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="date" {...axisProps} minTickGap={28} tickFormatter={(d) => formatChartDate(d, lang)} />
          <YAxis {...axisProps} width={48} allowDecimals={false} tickFormatter={(v) => formatNumber(v, lang)} />
          <Tooltip
            content={
              <ChartTooltip
                formatLabel={(d) => formatFullDate(d, lang)}
                formatValue={(v) => formatNumber(v, lang)}
              />
            }
          />
          <Area type="monotone" dataKey="total" name={t('dashboard.series.requests')}
            stroke={COLORS.olive} strokeWidth={2} fill="url(#fillRequests)" />
          <Area type="monotone" dataKey="failed" name={t('dashboard.series.failed')}
            stroke={COLORS.danger} strokeWidth={2} fill="none" />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}