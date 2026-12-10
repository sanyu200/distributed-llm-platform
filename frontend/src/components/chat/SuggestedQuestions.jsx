import { useTranslation } from 'react-i18next'
import { Sprout } from 'lucide-react'

const KEYS = ['q1', 'q2', 'q3', 'q4', 'q5']

export default function SuggestedQuestions({ username, onPick, disabled }) {
  const { t } = useTranslation()
  return (
    <div className="chat-welcome">
      <span className="chat-welcome__icon"><Sprout size={28} /></span>
      <h1>{t('chat.greeting', { name: username })}</h1>
      <p>{t('chat.welcomeText')}</p>
      <div className="chat-suggestions">
        {KEYS.map((k) => {
          const question = t(`chat.questions.${k}`)
          return (
            <button key={k} className="chat-chip" onClick={() => onPick(question)} disabled={disabled}>
              {question}
            </button>
          )
        })}
      </div>
    </div>
  )
}