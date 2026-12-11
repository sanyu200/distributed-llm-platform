import { notifyUnauthorized } from '../apiClient'
import { loadSession } from '../tokenStorage'
import i18n from '../../i18n'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Placeholder answers so the UI can be tested. Not real agricultural advice.
// Keywords in EN / FR / AR -> translation key under "mock.*" (placeholder answers, not real advice).
const REPLIES = [
  { keywords: ['tomato', 'tomate', 'طماطم'], key: 'mock.tomato' },
  { keywords: ['wheat', 'blé', 'قمح'], key: 'mock.wheat' },
  { keywords: ['olive', 'olivier', 'زيتون'], key: 'mock.olive' },
  { keywords: ['fertility', 'fertilité', 'خصوبة'], key: 'mock.fertility' },
  { keywords: ['sustainable', 'durable', 'مستدام'], key: 'mock.sustainable' },
]

function pickReply(text) {
  const t = text.toLowerCase()
  const match = REPLIES.find((r) => r.keywords.some((k) => t.includes(k)))
  return i18n.t(match ? match.key : 'mock.fallback') // answers in the current UI language
}

/* ---------- storage, one bucket per user ---------- */
function storageKey() {
  const id = loadSession()?.user?.id ?? 'anonymous'
  return `agriai.mock.chat.${id}`
}

function read() {
  try {
    const raw = localStorage.getItem(storageKey())
    return raw ? JSON.parse(raw) : { conversations: [], messages: {} }
  } catch {
    return { conversations: [], messages: {} }
  }
}

function write(data) {
  localStorage.setItem(storageKey(), JSON.stringify(data))
}

const newId = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`

/* ---------- API-shaped functions ---------- */
export async function listConversations() {
  await delay(300)
  const { conversations } = read()
  return [...conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function getMessages(conversationId) {
  await delay(300)
  return read().messages[conversationId] ?? []
}

export async function sendMessage({ conversationId, content }) {
  await delay(900 + Math.random() * 700)

  // Type "simulate error" in a message to test the error state.
  if (/simulate error/i.test(content)) {
    throw new Error('errors.aiUnavailable')
  }
  // Test triggers for the new error states.
  if (/simulate 429/i.test(content)) throw new Error('errors.rateLimited')
  if (/simulate 503/i.test(content)) throw new Error('errors.unavailable')
  if (/simulate timeout/i.test(content)) throw new Error('errors.timeout')
  if (/simulate 401/i.test(content)) {
  notifyUnauthorized()
  throw new Error('errors.invalidCredentials')
}
  const data = read()
  const now = new Date().toISOString()

  let conversation = data.conversations.find((c) => c.id === conversationId)
  if (!conversation) {
    conversation = {
      id: newId(),
      title: content.length > 40 ? `${content.slice(0, 40)}…` : content,
      createdAt: now,
      updatedAt: now,
    }
    data.conversations.push(conversation)
    data.messages[conversation.id] = []
  }

  const userMessage = { id: newId(), sender: 'user', content, createdAt: now }
  const assistantMessage = {
    id: newId(),
    sender: 'assistant',
    content: pickReply(content),
    createdAt: new Date().toISOString(),
  }

  data.messages[conversation.id].push(userMessage, assistantMessage)
  conversation.updatedAt = assistantMessage.createdAt
  write(data)

  return { conversation, userMessage, assistantMessage }
}