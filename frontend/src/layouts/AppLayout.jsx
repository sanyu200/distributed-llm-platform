import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import useAuth from '../hooks/useAuth'
import LanguageSwitcher from '../components/LanguageSwitcher'
import './AppLayout.css'
import { Sprout, MessageSquare, LayoutDashboard, Gauge, LogOut } from 'lucide-react'
import PageOutlet from '../components/PageOutlet'

export default function AppLayout() {
  const { t } = useTranslation()
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="app-shell">
      <header className="app-bar">
        <div className="container app-bar__inner">
          <Link to="/" className="app-bar__logo">
            <span className="app-bar__logo-icon"><Sprout size={18} /></span>
            AgriAI
          </Link>

<nav className="app-bar__nav">
  <NavLink to="/chat" className="app-bar__link" aria-label={t('app.assistant')}>
    <MessageSquare size={18} /> <span>{t('app.assistant')}</span>
  </NavLink>
  {isAdmin && (
    <>
      <NavLink to="/dashboard" className="app-bar__link" aria-label={t('app.dashboard')}>
        <LayoutDashboard size={18} /> <span>{t('app.dashboard')}</span>
      </NavLink>
      <NavLink to="/load-tests" className="app-bar__link" aria-label={t('app.loadTests')}>
        <Gauge size={18} /> <span>{t('app.loadTests')}</span>
      </NavLink>
    </>
  )}
</nav>

          <LanguageSwitcher variant="dark" />

          <div className="app-bar__user">
            <span className="app-bar__name">{user.username}</span>
            <span className="app-bar__role">{isAdmin ? t('app.roleDeveloper') : t('app.roleUser')}</span>
            <button className="app-bar__logout" onClick={handleLogout} aria-label={t('app.logout')} title={t('app.logout')}>
              <LogOut size={18} className="icon-flip" />
            </button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <PageOutlet />
      </main>
    </div>
  )
}