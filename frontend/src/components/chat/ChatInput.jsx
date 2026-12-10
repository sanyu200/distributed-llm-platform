import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Send } from 'lucide-react'

export default function ChatInput({ onSend, disabled }) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const ref = useRef(null)

  const resize = () => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }

  const submit = () => {
    if (!text.trim() || disabled) return
    onSend(text)
    setText('')
    requestAnimationFrame(resize)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="chat-composer">
      <div className="chat-composer__box">
        <textarea
          ref={ref}
          dir="auto"
          rows={1}
          value={text}
          maxLength={2000}
          placeholder={t('chat.placeholder')}
          aria-label={t('chat.messageLabel')}
          onChange={(e) => { setText(e.target.value); resize() }}
          onKeyDown={handleKeyDown}
        />
        <button
          className="chat-composer__send"
          onClick={submit}
          disabled={disabled || !text.trim()}
          aria-label={t('chat.send')}
        >
          <Send size={18} className="icon-flip" />
        </button>
      </div>
      <p className="chat-composer__hint">{t('chat.hint')}</p>
    </div>
  )
}