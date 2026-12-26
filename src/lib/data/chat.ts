import 'server-only'
import { getCurrentUser } from '@/lib/auth'
import { getAccent } from '@/lib/palette'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { ChatMessage, ChatThreadSummary } from '@/lib/types'

interface ThreadRow {
  id: string
  storefront_id: string
  customer_id: string
  customer_email: string | null
  product_id: string | null
  products: unknown
  status: 'open' | 'closed'
  last_message_at: string
  last_message_sender_id: string | null
  customer_last_read_at: string | null
  vendor_last_read_at: string | null
  storefronts: unknown
}

interface ShopJoin {
  name: string
  slug: string
  logo_path: string | null
  accent: string
}

interface ProductJoin {
  name: string
}

function mapThread(row: ThreadRow, userId: string): ChatThreadSummary | null {
  const shop = row.storefronts as ShopJoin | null
  if (!shop) return null
  const product = row.products as ProductJoin | null
  const isCustomer = row.customer_id === userId
  const lastReadAt = isCustomer ? row.customer_last_read_at : row.vendor_last_read_at
  const unread =
    row.last_message_sender_id !== null &&
    row.last_message_sender_id !== userId &&
    (!lastReadAt || new Date(row.last_message_at).getTime() > new Date(lastReadAt).getTime())

  return {
    id: row.id,
    storefrontId: row.storefront_id,
    customerId: row.customer_id,
    productId: row.product_id,
    productName: product?.name ?? null,
    status: row.status,
    lastMessageAt: row.last_message_at,
    lastMessageSenderId: row.last_message_sender_id,
    customerEmail: row.customer_email,
    unread,
    storefront: {
      name: shop.name,
      slug: shop.slug,
      logoPath: shop.logo_path,
      accent: getAccent(shop.accent).key,
    },
  }
}

const THREAD_COLUMNS =
  'id, storefront_id, customer_id, customer_email, product_id, status, last_message_at, last_message_sender_id, customer_last_read_at, vendor_last_read_at, storefronts(name, slug, logo_path, accent), products(name)'

export async function getCustomerThreads(): Promise<ChatThreadSummary[]> {
  const user = await getCurrentUser()
  if (!user) return []
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('chat_threads')
    .select(THREAD_COLUMNS)
    .eq('customer_id', user.id)
    .order('last_message_at', { ascending: false })

  if (error) {
    console.error('[chat] customer thread list failed:', error.message)
    throw new Error('Could not load your conversations.')
  }
  return (data ?? []).flatMap((row) => {
    const mapped = mapThread(row as unknown as ThreadRow, user.id)
    return mapped ? [mapped] : []
  })
}

export async function getVendorThreads(storefrontId: string): Promise<ChatThreadSummary[]> {
  const user = await getCurrentUser()
  if (!user) return []
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('chat_threads')
    .select(THREAD_COLUMNS)
    .eq('storefront_id', storefrontId)
    .order('last_message_at', { ascending: false })

  if (error) {
    console.error('[chat] vendor thread list failed:', error.message)
    throw new Error('Could not load customer messages.')
  }
  return (data ?? []).flatMap((row) => {
    const mapped = mapThread(row as unknown as ThreadRow, user.id)
    return mapped ? [mapped] : []
  })
}

export async function getUnreadVendorThreadCount(storefrontId: string): Promise<number> {
  const user = await getCurrentUser()
  if (!user) return 0
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('chat_threads')
    .select('last_message_at, last_message_sender_id, vendor_last_read_at')
    .eq('storefront_id', storefrontId)
  if (error) {
    console.error('[chat] unread count failed:', error.message)
    throw new Error('Could not load unread message count.')
  }

  return (data ?? []).filter((thread) =>
    thread.last_message_sender_id !== null &&
    thread.last_message_sender_id !== user.id &&
    (!thread.vendor_last_read_at ||
      new Date(thread.last_message_at).getTime() > new Date(thread.vendor_last_read_at).getTime()),
  ).length
}

export async function markChatThreadRead(threadId: string): Promise<void> {
  const user = await getCurrentUser()
  if (!user) return
  const supabase = await createSupabaseServerClient()
  const { data: thread, error: lookupError } = await supabase
    .from('chat_threads')
    .select('id, customer_id')
    .eq('id', threadId)
    .maybeSingle()
  if (lookupError) {
    console.error('[chat] read-state lookup failed:', lookupError.message)
    throw new Error('Could not update conversation status.')
  }
  if (!thread) return

  const column = thread.customer_id === user.id ? 'customer_last_read_at' : 'vendor_last_read_at'
  const { error } = await supabase
    .from('chat_threads')
    .update({ [column]: new Date().toISOString() })
    .eq('id', threadId)
  if (error) {
    console.error('[chat] read-state update failed:', error.message)
    throw new Error('Could not update conversation status.')
  }
}

export async function getThreadMessages(
  threadId: string,
): Promise<{ thread: ChatThreadSummary | null; messages: ChatMessage[]; hasOlder: boolean }> {
  const user = await getCurrentUser()
  if (!user) return { thread: null, messages: [], hasOlder: false }
  const supabase = await createSupabaseServerClient()
  const { data: row, error: threadError } = await supabase
    .from('chat_threads')
    .select(THREAD_COLUMNS)
    .eq('id', threadId)
    .maybeSingle()

  if (threadError) {
    console.error('[chat] thread lookup failed:', threadError.message)
    throw new Error('Could not load this conversation.')
  }
  if (!row) return { thread: null, messages: [], hasOlder: false }

  const { data: messageRows, error: messageError } = await supabase
    .from('chat_messages')
    .select('id, thread_id, sender_id, body, created_at')
    .eq('thread_id', threadId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(51)

  if (messageError) {
    console.error('[chat] message history lookup failed:', messageError.message)
    throw new Error('Could not load conversation messages.')
  }

  const thread = mapThread(row as unknown as ThreadRow, user.id)
  if (!thread) return { thread: null, messages: [], hasOlder: false }
  const hasOlder = (messageRows ?? []).length > 50
  return {
    thread,
    hasOlder,
    messages: (messageRows ?? []).slice(0, 50).reverse().map((message) => ({
      id: message.id,
      threadId: message.thread_id,
      senderId: message.sender_id,
      body: message.body,
      createdAt: message.created_at,
    })),
  }
}
