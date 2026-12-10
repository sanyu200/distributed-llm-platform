import { useTranslation } from 'react-i18next'
import { Cpu, Globe, LayoutDashboard, Wheat } from 'lucide-react'
import Reveal from './Reveal'
import './Expertise.css'

const ITEMS = [
  { key: 'agronomy', icon: Wheat, status: 'foundation' },
  { key: 'ai', icon: Cpu, status: 'active' },
  { key: 'gis', icon: Globe, status: 'planned' },
  { key: 'agritech', icon: LayoutDashboard, status: 'active' },
]

export default function Expertise() {
  const { t } = useTranslation()

  return (
    <section id="expertise" className="l-section expertise">
      <div className="l-container">
        <Reveal className="l-head--center">
          <span className="l-eyebrow">{t('landing.expertise.eyebrow')}</span>
          <h2 className="l-title">{t('landing.expertise.title')}</h2>
          <p className="l-lead">{t('landing.expertise.lead')}</p>
        </Reveal>

        <div className="xcards">
          {ITEMS.map(({ key, icon: Icon, status }, i) => (
            <Reveal as="article" className="xcard" key={key} delay={i * 80}>
              <div className="xcard__top">
                <span className="xcard__icon"><Icon size={24} /></span>
                <span className={`xcard__status xcard__status--${status}`}>
                  {t(`landing.expertise.status.${status}`)}
                </span>
              </div>
              <h3>{t(`landing.expertise.items.${key}.title`)}</h3>
              <p>{t(`landing.expertise.items.${key}.text`)}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}