const DB_KEY = 'agriai.mock.users'

const SEED_USERS = [
  { id: 1, username: 'farmer', email: 'user@agriai.test', password: 'User1234', role: 'user' },
  { id: 2, username: 'devadmin', email: 'admin@agriai.test', password: 'Admin1234', role: 'admin' },
]

const delay = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms))

function readUsers() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    return raw ? JSON.parse(raw) : SEED_USERS
  } catch {
    return SEED_USERS
  }
}

function writeUsers(users) {
  localStorage.setItem(DB_KEY, JSON.stringify(users))
}

function toSession(user) {
  return {
    token: `mock-token-${user.id}-${Date.now()}`,
    user: { id: user.id, username: user.username, email: user.email, role: user.role },
  }
}

export async function login({ email, password }) {
  await delay()
  const user = readUsers().find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
  )
  if (!user) throw new Error('errors.invalidCredentials')
  return toSession(user)
}

export async function register({ username, email, password }) {
  await delay()
  const users = readUsers()

  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    const err = new Error('errors.emailTaken')
    err.fieldErrors = { email: 'errors.emailTaken' }
    throw err
  }
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    const err = new Error('errors.usernameTaken')
    err.fieldErrors = { username: 'errors.usernameTaken' }
    throw err
  }

  // New accounts are always regular users. Admin accounts are not self-service.
  const newUser = { id: Date.now(), username, email, password, role: 'user' }
  writeUsers([...users, newUser])
  return { id: newUser.id, username, email, role: 'user' }
}