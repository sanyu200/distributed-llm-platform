import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Sprout, Menu, X } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import LanguageSwitcher from './LanguageSwitcher'
import './Navbar.css'

// "to" with #id scrolls to a landing section (handled in PublicLayout).
const LINKS = [
  { label: 'nav.home', to: '/' },
  { label: 'landing.nav.insights', to: '/#insights' },
  { label: 'nav.features', to: '/#features' },
  { label: 'nav.about', to: '/#about' },
  { label: 'landing.nav.expertise', to: '/#expertise' },
]

export default function Navbar() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  const headerRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 24)
  const close = () => setOpen(false)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, window.scrollY / max) : 0
      headerRef.current?.style.setProperty('--progress', progress.toFixed(4))
      setScrolled(window.scrollY > 24)
      if (window.innerWidth > 960) setOpen(false)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('keydown', onKey)
    frame = requestAnimationFrame(update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('keydown', onKey)
    }
  }, [pathname])

  const isHome = pathname === '/'
  const mode = open ? 'open' : isHome && !scrolled ? 'transparent' : 'light'

  return (
    <header ref={headerRef} className={`navbar navbar--${mode}`}>
      <span className="navbar__progress" aria-hidden="true" />
      <div className="l-container navbar__inner">
        <Link to="/" className="navbar__logo" onClick={close}>
          <span className="navbar__logo-icon"><Sprout size={22} /></span>
          <span>AgriAI</span>
        </Link>

        <button
          className="navbar__toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
          aria-expanded={open}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>

        <nav className={`navbar__menu ${open ? 'is-open' : ''}`}>
          <div className="navbar__links">
            {LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="navbar__link" onClick={close}>
                {t(l.label)}
              </Link>
            ))}
          </div>

          <div className="navbar__tools">
            <LanguageSwitcher variant={mode === 'light' ? 'light' : 'dark'} />
            {!isAuthenticated && (
              <Link to="/login" className="navbar__login" onClick={close}>{t('nav.login')}</Link>
            )}
            <Link to={isAuthenticated ? '/chat' : '/register'} className="btn btn-accent navbar__cta" onClick={close}>
              {isAuthenticated ? t('nav.openAssistant') : t('landing.nav.getStarted')}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  )
}