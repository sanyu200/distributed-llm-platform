export default function KpiCard({ icon: Icon, label, value, hint, meter, tone = 'default' }) {
  return (
    <article className={`kpi kpi--${tone}`}>
      <span className="kpi__icon"><Icon size={20} aria-hidden="true" /></span>
      <p className="kpi__label">{label}</p>
      <p className="kpi__value">{value}</p>

      {meter != null && (
        <div
          className="kpi__meter"
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(meter)}
        >
          <span style={{ width: `${meter}%` }} />
        </div>
      )}

      {hint && <p className="kpi__hint">{hint}</p>}
    </article>
  )
}