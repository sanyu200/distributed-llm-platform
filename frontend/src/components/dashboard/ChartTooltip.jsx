import { useTranslation } from 'react-i18next'

export default function ChartTooltip({ active, payload, label, formatLabel, formatValue }) {
  const { i18n } = useTranslation()
  if (!active || !payload?.length) return null

  return (
    <div className="chart-tooltip" dir={i18n.dir()}>
      {label !== undefined && <strong>{formatLabel ? formatLabel(label) : label}</strong>}
      {payload.map((p) => (
        <div className="chart-tooltip__row" key={p.dataKey ?? p.name}>
          <span className="chart-tooltip__dot" style={{ background: p.color || p.payload?.fill }} />
          <span>{p.name}</span>
          <b>{formatValue ? formatValue(p.value) : p.value}</b>
        </div>
      ))}
    </div>
  )
}