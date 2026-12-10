import { useTranslation } from 'react-i18next'
import { Sprout } from 'lucide-react'
import './auth.css'

export default function AuthShell({ title, subtitle, children, footer }) {
  const { t } = useTranslation()
  return (
    <div className="auth">
      <aside className="auth__aside">
        <div className="auth__aside-content">
          <span className="auth__aside-icon"><Sprout size={28} /></span>
          <h2>{t('hero.title')}</h2>
          <p>{t('auth.asideText')}</p>
        </div>
      </aside>

      <section className="auth__main">
        <div className="auth__card">
          <h1>{title}</h1>
          <p className="auth__subtitle">{subtitle}</p>
          {children}
          {footer && <p className="auth__footer">{footer}</p>}
        </div>
      </section>
    </div>
  )
}