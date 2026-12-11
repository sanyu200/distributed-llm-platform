import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Mail, Lock } from 'lucide-react'
import AuthShell from '../components/auth/AuthShell'
import FormField from '../components/auth/FormField'
import Alert from '../components/Alert'
import useAuth from '../hooks/useAuth'
import useForm from '../hooks/useForm'
import { validateLogin } from '../utils/validators'
import { normalizeError } from '../services/errors'
import { SESSION_EXPIRED_KEY } from '../services/tokenStorage'

const MOCK = import.meta.env.VITE_USE_MOCK === 'true'

export default function Login() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const location = useLocation()
  const [formError, setFormError] = useState('') // a translation key or raw message
  const [loading, setLoading] = useState(false)

  const justRegistered = location.state?.registered
  // Read the flag once, then clear it in an effect (safe under StrictMode).
  const [expired] = useState(() => {
    try { return sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1' } catch { return false }
  })
  useEffect(() => {
    try { sessionStorage.removeItem(SESSION_EXPIRED_KEY) } catch { /* ignore */ }
  }, [])
  const { values, getError, handleChange, handleBlur, handleSubmit, setServerErrors } =
    useForm({ email: '', password: '' }, validateLogin)

  const onValid = async ({ email, password }) => {
    setFormError('')
    setLoading(true)
    try {
      await login({ email: email.trim(), password })
      // Redirect is handled by <GuestRoute>.
    } catch (err) {
      const { message, fieldErrors } = normalizeError(err)
      setFormError(message)
      setServerErrors(fieldErrors)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title={t('auth.login.title')}
      subtitle={t('auth.login.subtitle')}
      footer={
        <>
          {t('auth.login.newHere')} <Link to="/register">{t('auth.login.createAccount')}</Link>
        </>
      }
    >
{justRegistered && (
  <Alert type="success">{t('auth.login.registered')}</Alert>
)}

{expired && !justRegistered && (
  <Alert type="error">{t('auth.login.sessionExpired')}</Alert>
)}

{formError && <Alert type="error">{formError}</Alert>}
      <form onSubmit={handleSubmit(onValid)} noValidate>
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
          autoComplete="current-password"
          placeholder={t('auth.login.passwordPlaceholder')}
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={getError('password')}
        />
        <button type="submit" className="btn btn-accent auth__submit" disabled={loading}>
          {loading ? t('auth.login.submitting') : t('auth.login.submit')}
        </button>
      </form>

      {MOCK && (
        <div className="auth__demo">
          <strong>{t('auth.login.demoTitle')}</strong>
          <span>{t('auth.login.demoUser')}: <bdi>user@agriai.test / User1234</bdi></span>
          <span>{t('auth.login.demoDeveloper')}: <bdi>admin@agriai.test / Admin1234</bdi></span>
        </div>
      )}
    </AuthShell>
  )
}