import apiClient from './apiClient'
import { ENDPOINTS } from './endpoints'
import { loadSession } from './tokenStorage'
import * as mockChat from './mock/mockChat'

// Separate flag so chat can use the real gateway while login still uses the mock.
const USE_MOCK = import.meta.env.VITE_USE_MOCK_CHAT === 'true'

/* ------------------------------------------------------------------
   The gateway only has POST /generate (no conversations, no history).
   So: the ANSWER comes from the gateway, and the conversation HISTORY
   is kept in this browser (localStorage), one bucket per user.
   ------------------------------------------------------------------ */

// One id per browser tab session = one "visitor" in the dashboard.
function getSessionId() {
  try {
    let id = sessionStorage.getItem('agriai.sessionId')
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem('agriai.sessionId', id)
    }
    return id
  } catch {
    return 'anonymous'
  }
}

function storageKey() {
  const id = loadSession()?.user?.id ?? 'anonymous'
  return `agriai.chat.${id}`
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
  try {
    localStorage.setItem(storageKey(), JSON.stringify(data))
  } catch {
    // storage full or blocked: the chat still works, history just won't persist
  }
}

const newId = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`

export async function listConversations() {
  if (USE_MOCK) return mockChat.listConversations()
  const { conversations } = read()
  return [...conversations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function getMessages(conversationId) {
  if (USE_MOCK) return mockChat.getMessages(conversationId)
  return read().messages[conversationId] ?? []
}

export async function sendMessage({ conversationId, content }) {
  if (USE_MOCK) return mockChat.sendMessage({ conversationId, content })

  // 1) Ask the gateway. If it fails, axios throws and errors.js turns it into a message.
  const { data } = await apiClient.post(ENDPOINTS.sendMessage, {
    prompt: content,
    question: content,
    session_id: getSessionId(),
  })

  // 2) Save the exchange in the local history.
  const store = read()
  const userTime = new Date().toISOString()

  let conversation = store.conversations.find((c) => c.id === conversationId)
  if (!conversation) {
    conversation = {
      id: newId(),
      title: content.length > 40 ? `${content.slice(0, 40)}…` : content,
      createdAt: userTime,
      updatedAt: userTime,
    }
    store.conversations.push(conversation)
    store.messages[conversation.id] = []
  }

  const userMessage = { id: newId(), sender: 'user', content, createdAt: userTime }
  const assistantMessage = {
    id: data.request_id || newId(),
    sender: 'assistant',
    content: data.text,
    createdAt: data.timestamp || new Date().toISOString(),
  }

  store.messages[conversation.id].push(userMessage, assistantMessage)
  conversation.updatedAt = assistantMessage.createdAt
  write(store)

  return { conversation, userMessage, assistantMessage }
}