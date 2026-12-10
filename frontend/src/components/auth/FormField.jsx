import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, EyeOff } from 'lucide-react'
import useTranslateMessage from '../../hooks/useTranslateMessage'

export default function FormField({ label, name, type = 'text', error, icon: Icon, ...rest }) {
  const { t } = useTranslation()
  const tr = useTranslateMessage()
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const id = `field-${name}`

  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field__control">
        {Icon && <Icon size={18} className="field__icon" />}
        <input
          id={id}
          name={name}
          type={isPassword && showPassword ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            className="field__toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? t('auth.fields.hidePassword') : t('auth.fields.showPassword')}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && <p id={`${id}-error`} className="field__error">{tr(error)}</p>}
    </div>
  )
}