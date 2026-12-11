import apiClient from './apiClient'
import { ENDPOINTS } from './endpoints'
import * as mockChat from './mock/mockChat'
import { LLM_TIMEOUT_MS } from '../config'
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

/* ------------------------------------------------------------------
   ADAPTERS: backend format <-> our internal format.
   TODO(teammate): adjust all of these to the real API contract.
   ------------------------------------------------------------------ */
function toConversation(raw) {
  return {
    id: raw.id,
    title: raw.title,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
  }
}

function toMessage(raw) {
  return {
    id: raw.id,
    sender: raw.sender, // 'user' | 'assistant'
    content: raw.content,
    createdAt: raw.created_at,
  }
}

// What we send when the user submits a message.
// conversationId is null when starting a new conversation.
function toSendPayload({ conversationId, content }) {
  return { conversation_id: conversationId, content }
}

// Must return { conversation, userMessage, assistantMessage }.
function toSendResult(data) {
  return {
    conversation: toConversation(data.conversation),
    userMessage: toMessage(data.user_message),
    assistantMessage: toMessage(data.assistant_message),
  }
}
/* ------------------------------------------------------------------ */

function assertConfigured(path, name) {
  if (!path) {
    throw new Error(
      `The "${name}" endpoint is not configured yet. Set it in src/services/endpoints.js or use VITE_USE_MOCK=true.`,
    )
  }
}

export async function listConversations() {
  if (USE_MOCK) return mockChat.listConversations()
  assertConfigured(ENDPOINTS.listConversations, 'listConversations')
  const { data } = await apiClient.get(ENDPOINTS.listConversations)
  return data.map(toConversation)
}

export async function getMessages(conversationId) {
  if (USE_MOCK) return mockChat.getMessages(conversationId)
  const path = ENDPOINTS.getMessages(conversationId)
  assertConfigured(path, 'getMessages')
  const { data } = await apiClient.get(path)
  return data.map(toMessage)
}

export async function sendMessage(args) {
  if (USE_MOCK) return mockChat.sendMessage(args)

  assertConfigured(ENDPOINTS.sendMessage, 'sendMessage')

  const { data } = await apiClient.post(
    ENDPOINTS.sendMessage,
    toSendPayload(args),
    {
      timeout: LLM_TIMEOUT_MS,
    },
  )

  return toSendResult(data)
}