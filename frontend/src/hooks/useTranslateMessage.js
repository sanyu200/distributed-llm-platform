import { useTranslation } from 'react-i18next'

export default function useTranslateMessage() {
  const { t, i18n } = useTranslation()
  return (message) => (message && i18n.exists(message) ? t(message) : message)
}