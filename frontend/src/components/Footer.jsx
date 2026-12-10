import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Sprout } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import './Footer.css'

export default function Footer() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  return (
    <footer className="footer">
      <div className="l-container footer__grid">
        <div className="footer__brand">
          <Link to="/" className="footer__logo">
            <span className="footer__logo-icon"><Sprout size={22} /></span> AgriAI
          </Link>
          <p className="footer__text">{t('landing.footer.tagline')}</p>
          <Link to={isAuthenticated ? '/chat' : '/register'} className="btn btn-accent">
            {isAuthenticated ? t('nav.openAssistant') : t('landing.nav.getStarted')}
          </Link>
        </div>

        <div className="footer__col">
          <h3 className="footer__heading">{t('landing.footer.platform')}</h3>
          <Link to="/#insights">{t('landing.nav.insights')}</Link>
          <Link to="/#features">{t('nav.features')}</Link>
          <Link to="/#about">{t('nav.about')}</Link>
          <Link to="/#expertise">{t('landing.nav.expertise')}</Link>
        </div>

        <div className="footer__col">
          <h3 className="footer__heading">{t('landing.footer.account')}</h3>
          {isAuthenticated ? (
            <Link to="/chat">{t('landing.footer.assistant')}</Link>
          ) : (
            <>
              <Link to="/login">{t('landing.footer.login')}</Link>
              <Link to="/register">{t('landing.footer.register')}</Link>
            </>
          )}
        </div>

        <div className="footer__col">
          <h3 className="footer__heading">{t('landing.footer.project')}</h3>
          <p className="footer__text">{t('landing.footer.projectText')}</p>
          <p className="footer__text">{t('landing.footer.projectLangs')}</p>
        </div>
      </div>

      <div className="l-container footer__bottom">
        <span>{t('landing.footer.copyright', { year: new Date().getFullYear() })}</span>
        <span>{t('landing.footer.disclaimer')}</span>
      </div>
    </footer>
  )
}