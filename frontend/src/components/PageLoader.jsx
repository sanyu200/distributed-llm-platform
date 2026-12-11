import { useTranslation } from 'react-i18next'

export default function PageLoader() {
  const { t } = useTranslation()
  return (
    <div className="page-loader" role="status">
      <span className="page-loader__spin" aria-hidden="true" />
      <span>{t('common.loading')}</span>
    </div>
  )
}