import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import useAuth from '../../hooks/useAuth'
import ParticleBackground from './ParticleBackground'
import Reveal from './Reveal'
import './CallToAction.css'

export default function CallToAction() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  return (
    <section className="l-section cta-section">
      <div className="l-container">
        <Reveal className="cta l-dark">
          <ParticleBackground count={18} seed={21} />
          <div className="cta__rings" aria-hidden="true"><span /><span /><span /></div>

          <div className="cta__content">
            <h2 className="l-title">{t('landing.cta.title')}</h2>
            <p className="l-lead">{t('landing.cta.text')}</p>
            <div className="cta__actions">
              <Link to={isAuthenticated ? '/chat' : '/register'} className="btn btn-accent btn-lg">
                {isAuthenticated ? t('landing.cta.openAssistant') : t('landing.cta.primary')}
              </Link>
              {!isAuthenticated && (
                <Link to="/login" className="btn btn-outline btn-lg">{t('landing.cta.login')}</Link>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}