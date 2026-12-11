import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'
import { Plus, MessageSquare } from 'lucide-react'
import { formatShortDate } from '../../utils/format'

export default function ConversationSidebar({
  conversations, activeId, loading, disabled, open, onSelect, onNew, onClose,
}) {
  const { t, i18n } = useTranslation()
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <>
      {open && <div className="chat-backdrop" onClick={onClose} />}
      <aside className={`chat-sidebar ${open ? 'is-open' : ''}`} aria-label={t('chat.sidebar.ariaLabel')}>
        <div className="chat-sidebar__top">
          <button className="btn btn-primary chat-sidebar__new" onClick={onNew} disabled={disabled}>
            <Plus size={18} /> {t('chat.sidebar.newConversation')}
          </button>
        </div>

        <p className="chat-sidebar__label">{t('chat.sidebar.history')}</p>

        {loading ? (
          <p className="chat-sidebar__empty">{t('chat.sidebar.loading')}</p>
        ) : conversations.length === 0 ? (
          <p className="chat-sidebar__empty">{t('chat.sidebar.empty')}</p>
        ) : (
          <ul className="chat-sidebar__list">
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  className={`conv-item ${c.id === activeId ? 'is-active' : ''}`}
                  onClick={() => onSelect(c.id)}
                  disabled={disabled}
                  aria-current={c.id === activeId ? 'true' : undefined}
                >
                  <span className="conv-item__title" dir="auto">
                    <MessageSquare size={14} /> {c.title}
                  </span>
                  <span className="conv-item__date">
                    {formatShortDate(c.updatedAt, i18n.resolvedLanguage)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </>
  )
}