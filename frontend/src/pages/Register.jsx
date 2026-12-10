import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { User, Mail, Lock } from 'lucide-react'
import AuthShell from '../components/auth/AuthShell'
import FormField from '../components/auth/FormField'
import Alert from '../components/Alert'
import useAuth from '../hooks/useAuth'
import useForm from '../hooks/useForm'
import { validateRegister } from '../utils/validators'
import { normalizeError } from '../services/errors'

export default function Register() {
  const { t } = useTranslation()
  const { register } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  const { values, getError, handleChange, handleBlur, handleSubmit, setServerErrors } =
    useForm(
      { username: '', email: '', password: '', confirmPassword: '' },
      validateRegister,
    )

  const onValid = async ({ username, email, password }) => {
    setFormError('')
    setLoading(true)
    try {
      await register({ username: username.trim(), email: email.trim(), password })
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (err) {
      const { message, fieldErrors } = normalizeError(err)
      setFormError(message)
      setServerErrors(fieldErrors)
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={t('auth.register.title')}
      subtitle={t('auth.register.subtitle')}
      footer={
        <>
          {t('auth.register.haveAccount')} <Link to="/login">{t('auth.register.loginLink')}</Link>
        </>
      }
    >
      {formError && <Alert type="error">{formError}</Alert>}

      <form onSubmit={handleSubmit(onValid)} noValidate>
        <FormField
          label={t('auth.fields.username')}
          name="username"
          icon={User}
          autoComplete="username"
          placeholder="farmer_jane"
          value={values.username}
          onChange={handleChange}
          onBlur={handleBlur}
          error={getError('username')}
        />
        <FormField
          label={t('auth.fields.email')}
          name="email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          error={getError('email')}
        />
        <FormField
          label={t('auth.fields.password')}
          name="password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder={t('auth.register.passwordPlaceholder')}
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={getError('password')}
        />
        <FormField
          label={t('auth.fields.confirmPassword')}
          name="confirmPassword"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder={t('auth.register.confirmPlaceholder')}
          value={values.confirmPassword}
          onChange={handleChange}
          onBlur={handleBlur}
          error={getError('confirmPassword')}
        />
        <button type="submit" className="btn btn-primary auth__submit" disabled={loading}>
          {loading ? t('auth.register.submitting') : t('auth.register.submit')}
        </button>
      </form>
    </AuthShell>
  )
}