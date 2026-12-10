import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n'
import './LanguageSwitcher.css'

const SHORT = { en: 'EN', fr: 'FR', ar: 'ع' }

export default function LanguageSwitcher({ variant = 'light' }) {
  const { t, i18n } = useTranslation()
  const current = i18n.resolvedLanguage

  return (
    <div className={`lang-switch lang-switch--${variant}`} role="group" aria-label={t('language.label')}>
      {LANGUAGES.map(({ code, name }) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={name}
          aria-label={name}
          aria-pressed={current === code}
          className={current === code ? 'is-active' : ''}
          onClick={() => i18n.changeLanguage(code)}
        >
          {SHORT[code]}
        </button>
      ))}
    </div>
  )
}