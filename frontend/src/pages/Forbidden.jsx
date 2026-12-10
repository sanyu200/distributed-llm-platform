import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ShieldAlert } from 'lucide-react'

export default function Forbidden() {
  const { t } = useTranslation()
  return (
    <div className="container section" style={{ textAlign: 'center' }}>
      <ShieldAlert size={48} color="var(--brown-accent)" />
      <h1>{t('forbidden.title')}</h1>
      <p>{t('forbidden.text')}</p>
      <Link to="/chat" className="btn btn-primary">{t('forbidden.button')}</Link>
    </div>
  )
}