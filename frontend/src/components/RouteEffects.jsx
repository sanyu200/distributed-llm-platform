import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const TITLES = {
  '/login': 'titles.login',
  '/register': 'titles.register',
  '/chat': 'titles.chat',
  '/dashboard': 'titles.dashboard',
  '/load-tests': 'titles.loadTests',
  '/forbidden': 'titles.forbidden',
}

export default function RouteEffects() {
  const { t } = useTranslation()
  const { pathname, hash } = useLocation()
  const previous = useRef(pathname)

  useEffect(() => {
    document.title =
      pathname === '/' ? t('meta.title') : `${t(TITLES[pathname] ?? 'titles.notFound')} | AgriAI`
  }, [pathname, t]) // t changes when the language changes

  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    if (!hash) document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname, hash])

  return null
}