import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Bug, CheckCircle2, Droplets, Layers, Sparkles, Wheat } from 'lucide-react'
import Reveal from './Reveal'
import './Features.css'

const POINTS = ['p1', 'p2', 'p3']
const TOPICS = [
  { key: 'disease', icon: Bug },
  { key: 'soil', icon: Layers },
  { key: 'irrigation', icon: Droplets },
  { key: 'management', icon: Wheat },
]

export default function Features() {
  const { t } = useTranslation()

  return (
    <section id="features" className="l-section features">
      <div className="l-container">
        <Reveal className="l-head--center">
          <span className="l-eyebrow">{t('landing.features.eyebrow')}</span>
          <h2 className="l-title">{t('landing.features.title')}</h2>
          <p className="l-lead">{t('landing.features.lead')}</p>
        </Reveal>

        <div className="fcards">
          <Reveal as="article" className="fcard fcard--featured">
            <span className="fcard__icon"><Sparkles size={26} /></span>
            <h3>{t('landing.features.items.assistant.title')}</h3>
            <p>{t('landing.features.items.assistant.text')}</p>
            <ul className="fcard__points">
              {POINTS.map((p) => (
                <li key={p}><CheckCircle2 size={18} /> {t(`landing.features.items.assistant.${p}`)}</li>
              ))}
            </ul>
          </Reveal>

          {TOPICS.map(({ key, icon: Icon }, i) => (
            <Reveal as="article" className="fcard" key={key} delay={(i + 1) * 80}>
              <span className="fcard__icon"><Icon size={26} /></span>
              <h3>{t(`landing.features.items.${key}.title`)}</h3>
              <p>{t(`landing.features.items.${key}.text`)}</p>
              <Link to="/chat" className="fcard__link">
                {t('landing.features.ask')} <ArrowRight size={16} className="icon-flip" />
              </Link>
            </Reveal>
          ))}
        </div>

        <p className="features__note">{t('landing.features.note')}</p>
      </div>
    </section>
  )
}