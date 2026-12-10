import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import fr from './locales/fr.json'
import ar from './locales/ar.json'

export const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English', dir: 'ltr', locale: 'en-US' },
  { code: 'fr', label: 'FR', name: 'Français', dir: 'ltr', locale: 'fr-FR' },
  { code: 'ar', label: 'AR', name: 'العربية', dir: 'rtl', locale: 'ar-MA-u-nu-latn' }, // Latin digits
]

const STORAGE_KEY = 'agriai.language'
const DEFAULT_LANGUAGE = 'en'

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (LANGUAGES.some((l) => l.code === saved)) return saved
  } catch { /* storage unavailable */ }
  return DEFAULT_LANGUAGE
}

// Runs at startup and on every language change: updates <html lang/dir>,
// the page title, and saves the choice.
function applyLanguage(code) {
  const lang = LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]
  document.documentElement.lang = lang.code
  document.documentElement.dir = lang.dir
  document.title = i18n.t('meta.title')
  try { localStorage.setItem(STORAGE_KEY, lang.code) } catch { /* ignore */ }
}

i18n.on('languageChanged', applyLanguage) // registered before init so it also runs at startup

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: fr }, ar: { translation: ar } },
  lng: getInitialLanguage(),
  fallbackLng: 'en',
  supportedLngs: ['en', 'fr', 'ar'],
  interpolation: { escapeValue: false }, // React already escapes output
})

export default i18n