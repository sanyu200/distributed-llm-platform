const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_RE = /^[A-Za-z0-9_]+$/

// Every function returns a translation key, or '' when the value is valid.
export function validateEmail(value) {
  if (!value.trim()) return 'validation.emailRequired'
  if (!EMAIL_RE.test(value.trim())) return 'validation.emailInvalid'
  return ''
}

export function validateUsername(value) {
  const v = value.trim()
  if (!v) return 'validation.usernameRequired'
  if (v.length < 3) return 'validation.usernameMin'
  if (v.length > 30) return 'validation.usernameMax'
  if (!USERNAME_RE.test(v)) return 'validation.usernameChars'
  return ''
}

export function validatePassword(value) {
  if (!value) return 'validation.passwordRequired'
  if (value.length < 8) return 'validation.passwordMin'
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'validation.passwordStrength'
  return ''
}

export function validateConfirmPassword(password, confirm) {
  if (!confirm) return 'validation.confirmRequired'
  if (password !== confirm) return 'validation.passwordMismatch'
  return ''
}

function compact(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg))
}

// On login we only check that fields are filled in. The backend decides
// whether the credentials are correct.
export function validateLogin({ email, password }) {
  return compact({
    email: validateEmail(email),
    password: password ? '' : 'validation.passwordRequired',
  })
}

export function validateRegister({ username, email, password, confirmPassword }) {
  return compact({
    username: validateUsername(username),
    email: validateEmail(email),
    password: validatePassword(password),
    confirmPassword: validateConfirmPassword(password, confirmPassword),
  })
}