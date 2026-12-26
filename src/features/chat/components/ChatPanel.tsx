'use client'

import { Send } from 'lucide-react'
import { useActionState, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { sendChatMessageAction } from '@/features/chat/actions'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import type { ChatMessage } from '@/lib/types'

interface ChatPanelProps {
  threadId: string
  senderId: string
  initialMessages: ChatMessage[]
  hasOlder: boolean
  counterpartName: string
  productName: string | null
}

interface ChatMessageRow {
  id: number
  thread_id: string
  sender_id: string
  body: string
  created_at: string
}

export function ChatPanel({
  threadId,
  senderId,
  initialMessages,
  hasOlder: initiallyHasOlder,
  counterpartName,
  productName,
}: ChatPanelProps) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const preservedScrollRef = useRef<{ height: number; top: number } | null>(null)
  const [messages, setMessages] = useState(initialMessages)
  const [hasOlder, setHasOlder] = useState(initiallyHasOlder)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [sendState, sendAction, sending] = useActionState(sendChatMessageAction, {})
  const [connection, setConnection] = useState<'connecting' | 'connected' | 'disconnected'>('connecting')

  useEffect(() => {
    setMessages((current) => {
      const byId = new Map(current.map((message) => [message.id, message]))
      initialMessages.forEach((message) => byId.set(message.id, message))
      return [...byId.values()].sort((left, right) => {
        const timeDiff = new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
        return timeDiff || left.id - right.id
      })
    })
  }, [initialMessages])

  useEffect(() => {
    if (sendState.sent && !sendState.error) formRef.current?.reset()
  }, [sendState])

  useLayoutEffect(() => {
    const previous = preservedScrollRef.current
    const container = messagesRef.current
    if (previous && container) {
      container.scrollTop = previous.top + container.scrollHeight - previous.height
      preservedScrollRef.current = null
    }
  }, [messages])

  async function loadOlderMessages() {
    const oldest = messages[0]
    if (!oldest || loadingOlder || !hasOlder) return
    setLoadingOlder(true)
    setHistoryError('')
    const supabase = createSupabaseBrowserClient()
    const cursor = `created_at.lt.${oldest.createdAt},and(created_at.eq.${oldest.createdAt},id.lt.${oldest.id})`
    const { data, error } = await supabase
      .from('chat_messages')
      .select('id, thread_id, sender_id, body, created_at')
      .eq('thread_id', threadId)
      .or(cursor)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(51)
    if (error) {
      console.error('[chat] older message load failed:', error.message)
      setHistoryError('Could not load earlier messages. Try again.')
      setLoadingOlder(false)
      return
    }

    const rows: ChatMessageRow[] = data ?? []
    setHasOlder(rows.length > 50)
    const olderMessages = rows.slice(0, 50).reverse().map((row) => ({
      id: row.id,
      threadId: row.thread_id,
      senderId: row.sender_id,
      body: row.body,
      createdAt: row.created_at,
    }))
    const container = messagesRef.current
    if (container && olderMessages.length > 0) {
      preservedScrollRef.current = { height: container.scrollHeight, top: container.scrollTop }
      setMessages((current) => [...olderMessages, ...current])
    }
    setLoadingOlder(false)
  }

  useEffect(() => {
    const supabase = createSupabaseBrowserClient()
    const channel = supabase
      .channel(`chat:${threadId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `thread_id=eq.${threadId}` },
        (payload: { new: Record<string, unknown> }) => {
          const row = payload.new as {
            id: number
            thread_id: string
            sender_id: string
            body: string
            created_at: string
          }
          setMessages((current) =>
            current.some((message) => message.id === row.id)
              ? current
              : [
                  ...current,
                  {
                    id: row.id,
                    threadId: row.thread_id,
                    senderId: row.sender_id,
                    body: row.body,
                    createdAt: row.created_at,
                  },
                ],
          )
          router.refresh()
        },
      )
      .subscribe((status: 'SUBSCRIBED' | 'TIMED_OUT' | 'CLOSED' | 'CHANNEL_ERROR') => {
        setConnection(status === 'SUBSCRIBED' ? 'connected' : status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' ? 'disconnected' : 'connecting')
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [router, threadId])

  return (
    <div className="flex min-h-[560px] flex-col overflow-hidden rounded-[28px] border border-line bg-cream">
      <div className="border-b border-line px-5 py-4">
        <p className="text-sm font-semibold">{counterpartName}</p>
        {productName ? <p className="mt-0.5 text-xs text-muted">About {productName}</p> : null}
        <p className="mt-0.5 text-xs text-muted" role="status">
          {connection === 'connected'
            ? 'Live updates on'
            : connection === 'connecting'
              ? 'Connecting to live updates…'
              : 'Live updates paused. Refresh this page to check for replies.'}
        </p>
      </div>
      <div ref={messagesRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-5" aria-live="polite">
        {hasOlder ? (
          <div className="pb-2 text-center">
            <button type="button" disabled={loadingOlder} onClick={loadOlderMessages} className="text-xs font-semibold text-muted underline underline-offset-4 disabled:opacity-50">
              {loadingOlder ? 'Loading…' : 'Load earlier messages'}
            </button>
            {historyError ? <p className="mt-2 text-xs text-danger" role="alert">{historyError}</p> : null}
          </div>
        ) : null}
        {messages.length === 0 ? (
          <p className="mx-auto mt-16 max-w-xs text-center text-sm text-muted">
            Start the conversation with a message.
          </p>
        ) : (
          messages.map((message) => {
            const mine = message.senderId === senderId
            return (
              <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-[20px] px-4 py-3 text-sm leading-relaxed ${
                    mine ? 'brand-dark-surface rounded-br-md bg-ink text-cream' : 'rounded-bl-md border border-line bg-paper text-ink'
                  }`}
                >
                  {message.body}
                </div>
              </div>
            )
          })
        )}
      </div>
      <form ref={formRef} action={sendAction} className="border-t border-line p-3">
        <input type="hidden" name="threadId" value={threadId} />
        <label htmlFor={`message-${threadId}`} className="sr-only">Message</label>
        <div className="flex gap-2">
          <input
            id={`message-${threadId}`}
            name="body"
            required
            maxLength={2000}
            placeholder="Type a message..."
            className="min-h-12 min-w-0 flex-1 rounded-full border border-line bg-paper px-4 text-sm outline-none focus:border-ink"
          />
          <button type="submit" disabled={sending} aria-label="Send message" className="brand-dark-surface icon-btn h-12 w-12 shrink-0 bg-ink text-cream">
            <Send aria-hidden="true" size={18} />
          </button>
        </div>
        {sendState.error ? <p className="mt-2 text-sm text-danger" role="alert">{sendState.error}</p> : null}
        {sendState.warning ? <p className="mt-2 text-xs text-muted" role="status">{sendState.warning}</p> : null}
        {sendState.sent && !sendState.warning ? <p className="sr-only" role="status">Message sent.</p> : null}
      </form>
    </div>
  )
}
