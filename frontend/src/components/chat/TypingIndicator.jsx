import { useTranslation } from 'react-i18next'
import { Sprout } from 'lucide-react'

export default function TypingIndicator() {
  const { t } = useTranslation()
  return (
    <div className="msg msg--assistant" role="status" aria-label={t('chat.typing')}>
      <span className="msg__avatar"><Sprout size={16} /></span>
      <div className="msg__bubble typing"><span /><span /><span /></div>
    </div>
  )
}