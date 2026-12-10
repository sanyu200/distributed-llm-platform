import { useTranslation } from 'react-i18next'
import { Sprout, User, RotateCcw } from 'lucide-react'
import ReactMarkdown from 'react-markdown' // <--- ADD THIS
import { formatTime } from '../../utils/format'

export default function MessageBubble({ message, onRetry }) {
  const { t, i18n } = useTranslation()
  const isUser = message.sender === 'user'

  return (
    <div className={`msg msg--${isUser ? 'user' : 'assistant'} ${message.failed ? 'msg--failed' : ''}`}>
      <span className="msg__avatar" aria-hidden="true">
        {isUser ? <User size={16} /> : <Sprout size={16} />}
      </span>
      <div className="msg__body">
        
        {/* CHANGED THIS LINE 👇 */}
        <div className="msg__bubble" dir="auto">
          <ReactMarkdown>{message.content}</ReactMarkdown>
        </div>

        <div className="msg__meta">
          {message.failed ? (
            <button className="msg__retry" onClick={() => onRetry(message)}>
              <RotateCcw size={13} /> {t('chat.failedRetry')}
            </button>
          ) : (
            <time dateTime={message.createdAt}>{formatTime(message.createdAt, i18n.resolvedLanguage)}</time>
          )}
        </div>
      </div>
    </div>
  )
}