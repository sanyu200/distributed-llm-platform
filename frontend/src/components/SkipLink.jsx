import { useTranslation } from 'react-i18next'

// First tab stop on every page: lets keyboard users jump past the navigation.
export default function SkipLink() {
  const { t } = useTranslation()

  const go = (e) => {
    e.preventDefault()
    const main = document.getElementById('main')
    main?.focus()
    main?.scrollIntoView()
  }

  return (
    <a href="#main" className="skip-link" onClick={go}>
      {t('common.skipToContent')}
    </a>
  )
}