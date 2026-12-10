import { useTranslation } from 'react-i18next'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import ChartCard from './ChartCard'
import ChartTooltip from './ChartTooltip'
import { COLORS, axisProps } from './chartTheme'
import { formatChartDate, formatFullDate, formatNumber } from '../../utils/format'

export default function LatencyChart({ data }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const ms = (v) => t('dashboard.kpi.ms', { value: formatNumber(Math.round(v), lang) })

  return (
    <ChartCard
      title={t('dashboard.charts.latencyOverTime')}
      size="wide"
      legend={[{ label: t('dashboard.series.latency'), color: COLORS.brown }]}
      isEmpty={data.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="date" {...axisProps} minTickGap={28} tickFormatter={(d) => formatChartDate(d, lang)} />
          <YAxis {...axisProps} width={48} tickFormatter={(v) => formatNumber(v, lang)} />
          <Tooltip content={<ChartTooltip formatLabel={(d) => formatFullDate(d, lang)} formatValue={ms} />} />
          <Line type="monotone" dataKey="avgLatencyMs" name={t('dashboard.series.latency')}
            stroke={COLORS.brown} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}