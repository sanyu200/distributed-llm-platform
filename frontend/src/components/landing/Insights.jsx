import { useTranslation } from 'react-i18next'
import { Droplets, Sun, Wind } from 'lucide-react'
import { LANGUAGES } from '../../i18n'
import Reveal from './Reveal'
import './Insights.css'

/* Illustration values only, not real weather data. */
const TEMPS = [24, 27, 26, 22, 25, 29, 28]
const RAIN = [5, 10, 65, 80, 20, 0, 5]
const ROWS = [
  { key: 'irrigation', cells: 'rrrrrrgglllllllllgggrrrr' },
  { key: 'disease', cells: 'rrrgglllllllllllllggrrrr' },
  { key: 'fieldwork', cells: 'rrrrrrrrgggllllllllggrrr' },
] // l = favourable, g = caution, r = avoid
const ALERTS = [
  { key: 'a', icon: Wind },
  { key: 'b', icon: Droplets },
  { key: 'c', icon: Sun },
]

const W = 640
const X0 = 44
const STEP = (W - 2 * X0) / 6
const BASE = 268
const tempY = (t) => 150 - (t - 20) * 10
const px = (i) => X0 + i * STEP

function smoothPath(points) {
  return points.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`
    const [prevX, prevY] = points[i - 1]
    const mid = (prevX + x) / 2
    return `${d} C${mid} ${prevY} ${mid} ${y} ${x} ${y}`
  }, '')
}

export default function Insights() {
  const { t, i18n } = useTranslation()
  const locale = LANGUAGES.find((l) => l.code === i18n.resolvedLanguage)?.locale ?? 'en-US'
  // 1 Jan 2024 is a Monday
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: 'short' }))

  const points = TEMPS.map((temp, i) => [px(i), tempY(temp)])
  const line = smoothPath(points)
  const area = `${line} L${points[6][0]} 190 L${points[0][0]} 190 Z`

  return (
    <section id="insights" className="l-section l-dark ins">
      <div className="l-container ins__grid">
        <Reveal className="ins__text">
          <span className="l-eyebrow">{t('landing.insights.eyebrow')}</span>
          <h2 className="l-title">{t('landing.insights.title')}</h2>
          <p className="l-lead">{t('landing.insights.lead')}</p>

          <ul className="ins__alerts">
            {ALERTS.map(({ key, icon: Icon }) => (
              <li key={key} className="ins__alert">
                <Icon size={18} aria-hidden="true" />
                <span>
                  <b>{t(`landing.insights.alerts.${key}.time`)}</b>
                  {' · '}
                  {t(`landing.insights.alerts.${key}.text`)}
                </span>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={150} className="ins__panel">
          <div className="ins__panel-head">
            <span className="ins__badge">{t('landing.insights.badge')}</span>
            <ul className="ins__legend">
              <li><i className="ins__swatch ins__swatch--line" /> {t('landing.insights.legendTemp')}</li>
              <li><i className="ins__swatch ins__swatch--bar" /> {t('landing.insights.legendRain')}</li>
            </ul>
          </div>

          {/* Charts always read left to right, even in Arabic */}
          <div className="ins__chart" dir="ltr">
            <svg viewBox="0 0 640 316" role="img" aria-label={t('landing.insights.chartLabel')}>
              <defs>
                <linearGradient id="ins-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#F5A623" stopOpacity="0.38" />
                  <stop offset="1" stopColor="#F5A623" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="ins-bar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#9BD66D" />
                  <stop offset="1" stopColor="#3F9A63" />
                </linearGradient>
              </defs>

              <line x1={X0 - 24} x2={W - X0 + 24} y1="190" y2="190" stroke="rgba(255,255,255,0.16)" strokeDasharray="4 6" />
              <path d={area} fill="url(#ins-area)" />
              <path d={line} className="ins__line" pathLength="1" fill="none" stroke="#F5A623" strokeWidth="3" strokeLinecap="round" />

              {TEMPS.map((temp, i) => (
                <g key={i}>
                  <circle cx={px(i)} cy={tempY(temp)} r="5.5" fill="#092D20" stroke="#F5A623" strokeWidth="2.5" />
                  <text x={px(i)} y={tempY(temp) - 14} textAnchor="middle" className="ins__temp">{temp}°</text>
                </g>
              ))}

              {RAIN.map((p, i) => {
                const h = p === 0 ? 4 : Math.max(6, p * 0.7)
                return (
                  <g key={i}>
                    <rect x={px(i) - 13} y={BASE - h} width="26" height={h} rx="6"
                      fill="url(#ins-bar)" opacity={p === 0 ? 0.4 : 1} />
                    <text x={px(i)} y={BASE - h - 8} textAnchor="middle" className="ins__pct">{p}%</text>
                    <text x={px(i)} y="304" textAnchor="middle" className="ins__day">{days[i]}</text>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="ins__rows">
            {ROWS.map((row) => (
              <div className="ins__row" key={row.key}>
                <span className="ins__row-label">{t(`landing.insights.rows.${row.key}`)}</span>
                <div className="ins__cells" dir="ltr">
                  {row.cells.padEnd(24, 'r').slice(0, 24).split('').map((c, i) => (
                    <i key={i} className={`ins__cell ins__cell--${c}`} />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <ul className="ins__scale">
            <li><i className="ins__cell ins__cell--l" /> {t('landing.insights.scale.good')}</li>
            <li><i className="ins__cell ins__cell--g" /> {t('landing.insights.scale.caution')}</li>
            <li><i className="ins__cell ins__cell--r" /> {t('landing.insights.scale.avoid')}</li>
          </ul>
        </Reveal>
      </div>
    </section>
  )
}