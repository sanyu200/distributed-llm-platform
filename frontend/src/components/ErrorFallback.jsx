import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { TriangleAlert } from 'lucide-react'

export default function ErrorFallback() {
  const { t } = useTranslation()
  return (
    <div className="container section error-page" role="alert">
      <TriangleAlert size={48} color="var(--brown-accent)" aria-hidden="true" />
      <h1>{t('common.errorTitle')}</h1>
      <p>{t('common.errorText')}</p>
      <div className="error-page__actions">
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          {t('common.reload')}
        </button>
        <Link to="/" className="btn btn-outline error-page__home">{t('notFound.back')}</Link>
      </div>
    </div>
  )
}