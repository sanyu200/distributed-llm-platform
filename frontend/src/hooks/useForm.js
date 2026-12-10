import { useState } from 'react'

export default function useForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues)
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState({})

  const clientErrors = validate(values)

  const handleChange = (e) => {
    const { name, value } = e.target
    setValues((v) => ({ ...v, [name]: value }))
    // Editing a field clears the server error attached to it.
    setServerErrors((s) => (s[name] ? { ...s, [name]: undefined } : s))
  }

  const handleBlur = (e) => {
    const { name } = e.target
    setTouched((t) => ({ ...t, [name]: true }))
  }

  const getError = (name) =>
    serverErrors[name] || (touched[name] || submitted ? clientErrors[name] : '')

  const handleSubmit = (onValid) => async (e) => {
    e.preventDefault()
    setSubmitted(true)
    if (Object.keys(clientErrors).length > 0) return
    await onValid(values)
  }

  return { values, getError, handleChange, handleBlur, handleSubmit, setServerErrors }
}