import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import ChartCard from './ChartCard'
import ChartTooltip from './ChartTooltip'
import { ERROR_PALETTE } from './chartTheme'
import { formatNumber } from '../../utils/format'

export default function ErrorsChart({ data }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage

  // Known error codes are translated, unknown ones from the backend show as-is.
  const slices = data.map((e, i) => ({
    name: t(`dashboard.errorTypes.${e.type}`, { defaultValue: e.type }),
    value: e.count,
    color: ERROR_PALETTE[i % ERROR_PALETTE.length],
  }))

  const legend = slices.map((s) => ({ label: s.name, color: s.color, value: formatNumber(s.value, lang) }))

  return (
    <ChartCard
      title={t('dashboard.charts.errorsByType')}
      legend={legend}
      isEmpty={slices.length === 0}
      emptyText={t('dashboard.noErrors')}
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip content={<ChartTooltip formatValue={(v) => formatNumber(v, lang)} />} />
          <Pie data={slices} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="88%"
            paddingAngle={2} stroke="none">
            {slices.map((s) => <Cell key={s.name} fill={s.color} />)}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
