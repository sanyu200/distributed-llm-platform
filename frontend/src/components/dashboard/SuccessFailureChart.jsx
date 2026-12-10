import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import ChartCard from './ChartCard'
import ChartTooltip from './ChartTooltip'
import { COLORS } from './chartTheme'
import { formatNumber, formatPercent } from '../../utils/format'

export default function SuccessFailureChart({ successful, failed }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.resolvedLanguage
  const total = successful + failed

  const slices = [
    { name: t('dashboard.series.successful'), value: successful, color: COLORS.olive },
    { name: t('dashboard.series.failed'), value: failed, color: COLORS.danger },
  ]

  const legend = slices.map((s) => ({
    label: s.name,
    color: s.color,
    value: `${formatNumber(s.value, lang)} (${formatPercent(total ? s.value / total : 0, lang)})`,
  }))

  return (
    <ChartCard title={t('dashboard.charts.successVsFailed')} legend={legend} isEmpty={total === 0}>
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