import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PanelLeft } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import useChat from '../hooks/useChat'
import ConversationSidebar from '../components/chat/ConversationSidebar'
import MessageBubble from '../components/chat/MessageBubble'
import TypingIndicator from '../components/chat/TypingIndicator'
import SuggestedQuestions from '../components/chat/SuggestedQuestions'
import ChatInput from '../components/chat/ChatInput'
import Alert from '../components/Alert'
import '../components/chat/chat.css'

export default function Chat() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const chat = useChat()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const endRef = useRef(null)

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chat.messages, chat.sending])

  const handleSelect = (id) => { chat.selectConversation(id); setSidebarOpen(false) }
  const handleNew = () => { chat.newConversation(); setSidebarOpen(false) }

  const showWelcome = chat.messages.length === 0 && !chat.loadingMessages

  return (
    <div className="chat">
      <ConversationSidebar
        conversations={chat.conversations}
        activeId={chat.activeId}
        loading={chat.loadingList}
        disabled={chat.sending}
        open={sidebarOpen}
        onSelect={handleSelect}
        onNew={handleNew}
        onClose={() => setSidebarOpen(false)}
      />

      <section className="chat-main">
        <div className="chat-topbar">
          <button onClick={() => setSidebarOpen(true)} aria-label={t('chat.openHistory')}>
            <PanelLeft size={20} className="icon-flip" />
          </button>
          <strong>{t('chat.title')}</strong>
        </div>

        <div className="chat-scroll">
          <div className="chat-thread" role="log" aria-live="polite" aria-relevant="additions">
            {chat.loadingMessages && (
              <p style={{ textAlign: 'center', opacity: 0.7 }}>{t('chat.loadingConversation')}</p>
            )}

            {showWelcome && (
              <SuggestedQuestions
                username={user.username}
                onPick={chat.send}
                disabled={chat.sending}
              />
            )}

            {chat.messages.map((m) => (
              <MessageBubble key={m.id} message={m} onRetry={chat.retry} />
            ))}

            {chat.sending && <TypingIndicator />}
            <div ref={endRef} />
          </div>
        </div>

        {chat.error && (
          <div className="chat-error"><Alert type="error">{chat.error}</Alert></div>
        )}

        <ChatInput onSend={chat.send} disabled={chat.sending} />
      </section>
    </div>
  )
}