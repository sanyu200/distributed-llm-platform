import { useCallback, useEffect, useRef, useState } from 'react'
import * as chatService from '../services/chatService'
import { normalizeError } from '../services/errors'

export default function useChat() {
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null) // null = new, unsaved conversation
  const [messages, setMessages] = useState([])
  const [loadingList, setLoadingList] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const activeRef = useRef(null) // guards against out-of-order responses

  const changeActive = (id) => {
    activeRef.current = id
    setActiveId(id)
  }

  // Load the history list once.
  useEffect(() => {
    let cancelled = false
    chatService
      .listConversations()
      .then((list) => !cancelled && setConversations(list))
      .catch((err) => !cancelled && setError(normalizeError(err).message))
      .finally(() => !cancelled && setLoadingList(false))
    return () => { cancelled = true }
  }, [])

  const selectConversation = useCallback(async (id) => {
    changeActive(id)
    setMessages([])
    setError('')
    setLoadingMessages(true)
    try {
      const list = await chatService.getMessages(id)
      if (activeRef.current === id) setMessages(list)
    } catch (err) {
      if (activeRef.current === id) setError(normalizeError(err).message)
    } finally {
      if (activeRef.current === id) setLoadingMessages(false)
    }
  }, [])

  const newConversation = useCallback(() => {
    changeActive(null)
    setMessages([])
    setError('')
  }, [])

  const send = useCallback(
    async (content) => {
      const text = content.trim()
      if (!text || sending) return

      setError('')
      const tempId = `tmp-${Date.now()}`
      const optimistic = {
        id: tempId,
        sender: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      }
      setMessages((m) => [...m, optimistic])
      setSending(true)

      try {
        const res = await chatService.sendMessage({ conversationId: activeId, content: text })
        setMessages((m) => [
          ...m.filter((x) => x.id !== tempId),
          res.userMessage,
          res.assistantMessage,
        ])
        changeActive(res.conversation.id)
        setConversations((list) => [
          res.conversation,
          ...list.filter((c) => c.id !== res.conversation.id),
        ])
      } catch (err) {
        setError(normalizeError(err).message)
        setMessages((m) => m.map((x) => (x.id === tempId ? { ...x, failed: true } : x)))
      } finally {
        setSending(false)
      }
    },
    [activeId, sending],
  )

  // Remove the failed bubble and send the same text again.
  const retry = useCallback(
    (message) => {
      setMessages((m) => m.filter((x) => x.id !== message.id))
      send(message.content)
    },
    [send],
  )

  return {
    conversations, activeId, messages,
    loadingList, loadingMessages, sending, error,
    selectConversation, newConversation, send, retry,
    dismissError: () => setError(''),
  }
}