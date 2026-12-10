import { useTranslation } from 'react-i18next'
import Reveal from './Reveal'
import Globe from './Globe'
import './About.css'

const FACTS = ['languages', 'topics', 'roles', 'llm']

export default function About() {
  const { t } = useTranslation()

  return (
    <section id="about" className="l-section l-dark about">
      <div className="l-container about__grid">
        <Reveal className="about__content">
          <span className="l-eyebrow">{t('landing.about.eyebrow')}</span>
          <h2 className="l-title">{t('landing.about.title')}</h2>
          <p className="l-lead">{t('landing.about.text')}</p>

          <div className="about__mission">
            <span className="about__mission-label">{t('landing.about.missionLabel')}</span>
            <p>{t('landing.about.mission')}</p>
          </div>

          <ul className="about__facts">
            {FACTS.map((k) => (
              <li key={k}>
                <strong>{t(`landing.about.facts.${k}.value`)}</strong>
                <span>{t(`landing.about.facts.${k}.label`)}</span>
                <small>{t(`landing.about.facts.${k}.text`)}</small>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={150} className="about__visual">
          <Globe label={t('landing.about.globeLabel')} />
          <p className="about__note">{t('landing.about.globeNote')}</p>
        </Reveal>
      </div>
    </section>
  )
}