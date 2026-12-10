import { AlertCircle, CheckCircle2 } from 'lucide-react'
import useTranslateMessage from '../hooks/useTranslateMessage'

export default function Alert({ type = 'error', children }) {
  const tr = useTranslateMessage()
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle
  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <span>{typeof children === 'string' ? tr(children) : children}</span>
    </div>
  )
}