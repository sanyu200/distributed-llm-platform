
import apiClient from './apiClient'
import { ENDPOINTS } from './endpoints'
import * as mockChat from './mock/mockChat'
import { LLM_TIMEOUT_MS } from '../config'
import { loadSession } from './tokenStorage'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

// Keep live chat history in this browser, because the backend
// currently provides /generate but no conversation endpoints.
function getStorageKey() {
  const userId = loadSession()?.user?.id ?? 'anonymous'
  return `agriai.live.chat.${userId}`
}

function readHistory() {
  try {
    return JSON.parse(localStorage.getItem(getStorageKey()) || '{}')
  } catch {
    return {}
  }
}

function saveHistory(history) {
  localStorage.setItem(getStorageKey(), JSON.stringify(history))
}

function createId() {
  return globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export async function listConversations() {
  if (USE_MOCK) return mockChat.listConversations()

  const history = readHistory()
  return Object.values(history)
    .map((item) => item.conversation)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function getMessages(conversationId) {
  if (USE_MOCK) return mockChat.getMessages(conversationId)

  const history = readHistory()
  return history[conversationId]?.messages ?? []
}

export async function sendMessage({ conversationId, content }) {
  if (USE_MOCK) {
    return mockChat.sendMessage({ conversationId, content })
  }

  if (!ENDPOINTS.sendMessage) {
    throw new Error('The /generate endpoint is not configured.')
  }

  const { data } = await apiClient.post(
    ENDPOINTS.sendMessage,
    { prompt: content },
    { timeout: LLM_TIMEOUT_MS },
  )

  if (!data?.response) {
    throw new Error('The backend returned an empty response.')
  }

  const now = new Date().toISOString()
  const id = conversationId || createId()
  const history = readHistory()
  const existing = history[id]

  const conversation = {
    id,
    title: existing?.conversation.title
      ?? (content.length > 40 ? `${content.slice(0, 40)}…` : content),
    createdAt: existing?.conversation.createdAt ?? now,
    updatedAt: now,
  }

  const userMessage = {
    id: createId(),
    sender: 'user',
    content,
    createdAt: now,
  }

  const assistantMessage = {
    id: createId(),
    sender: 'assistant',
    content: data.response,
    createdAt: new Date().toISOString(),
  }

  history[id] = {
    conversation,
    messages: [
      ...(existing?.messages ?? []),
      userMessage,
      assistantMessage,
    ],
  }

  saveHistory(history)

  return { conversation, userMessage, assistantMessage }
}
