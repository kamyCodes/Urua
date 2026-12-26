'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { sendChatNotification } from '@/lib/email/resend'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { ChatActionState } from './types'

function isVendorNotificationTarget(
  value: unknown,
): value is { shop_name: string; recipient_email: string | null } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'shop_name' in value &&
    typeof value.shop_name === 'string' &&
    'recipient_email' in value &&
    (typeof value.recipient_email === 'string' || value.recipient_email === null)
  )
}

const startThreadSchema = z.object({
  slug: z.string().min(3).max(32).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  productId: z.string().uuid().optional().or(z.literal('')),
  message: z.string().trim().min(1).max(2000),
  shareEmail: z.literal('yes'),
  emailReplies: z.boolean(),
})

export async function startChatAction(
  _previousState: ChatActionState,
  formData: FormData,
): Promise<ChatActionState> {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/messages')

  const parsed = startThreadSchema.safeParse({
    slug: formData.get('slug'),
    productId: formData.get('productId') || undefined,
    message: formData.get('message'),
    shareEmail: formData.get('shareEmail'),
    emailReplies: formData.get('emailReplies') === 'yes',
  })
  if (!parsed.success) return { error: 'Enter a message and confirm sharing your account email with the shop.' }

  const supabase = await createSupabaseServerClient()
  const { data: shop, error: shopError } = await supabase
    .from('storefronts')
    .select('id, name')
    .eq('slug', parsed.data.slug)
    .maybeSingle()

  if (shopError || !shop) {
    if (shopError) console.error('[chat] storefront lookup failed:', shopError.message)
    return { error: 'This shop is unavailable.' }
  }
  if ((await getStorefrontForOwner(user.id))?.id === shop.id) {
    return { error: 'You cannot start a customer conversation with your own shop.' }
  }
  if (!user.email) return { error: 'Your account needs a confirmed email to start a conversation.' }

  if (parsed.data.productId) {
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id')
      .eq('id', parsed.data.productId)
      .eq('storefront_id', shop.id)
      .eq('is_visible', true)
      .maybeSingle()
    if (productError || !product) return { error: 'This product is no longer available.' }
  }

  const { data: existing, error: existingError } = await supabase
    .from('chat_threads')
    .select('id')
    .eq('storefront_id', shop.id)
    .eq('customer_id', user.id)
    .maybeSingle()
  if (existingError) {
    console.error('[chat] existing thread lookup failed:', existingError.message)
    return { error: 'Could not open this conversation. Please try again.' }
  }

  let threadId = existing?.id as string | undefined
  if (threadId) {
    const { error: preferenceError } = await supabase
      .from('chat_threads')
      .update({ customer_email_notifications: parsed.data.emailReplies })
      .eq('id', threadId)
    if (preferenceError) {
      console.error('[chat] notification preference update failed:', preferenceError.message)
      return { error: 'Could not update your email preference. Please try again.' }
    }
  }
  if (!threadId) {
    const { data: created, error: createError } = await supabase
      .from('chat_threads')
      .insert({
        storefront_id: shop.id,
        customer_id: user.id,
        customer_email: user.email,
        customer_email_notifications: parsed.data.emailReplies,
        product_id: parsed.data.productId || null,
      })
      .select('id')
      .single()
    if (createError?.code === '23505') {
      const { data: racedThread } = await supabase
        .from('chat_threads')
        .select('id')
        .eq('storefront_id', shop.id)
        .eq('customer_id', user.id)
        .maybeSingle()
      threadId = racedThread?.id
    } else if (createError || !created) {
      console.error('[chat] thread creation failed:', createError?.message ?? 'no row returned')
      return { error: 'Could not start the conversation.' }
    } else {
      threadId = created.id
    }
  }
  if (!threadId) return { error: 'Could not start the conversation.' }

  const { error: messageError } = await supabase.from('chat_messages').insert({
    thread_id: threadId,
    sender_id: user.id,
    body: parsed.data.message,
  })
  if (messageError) {
    console.error('[chat] first message send failed:', messageError.message)
    return { error: 'Could not send your message.' }
  }
  let notificationWarning = false
  const { data: notificationTarget, error: notificationTargetError } = await supabase
    .rpc('get_vendor_chat_notification_target', { p_thread_id: threadId })
    .maybeSingle()
  if (notificationTargetError) {
    console.error('[chat] vendor notification preference lookup failed:', notificationTargetError.message)
    notificationWarning = true
  } else if (notificationTarget && !isVendorNotificationTarget(notificationTarget)) {
    console.error('[chat] vendor notification target returned an invalid response')
    notificationWarning = true
  } else if (isVendorNotificationTarget(notificationTarget) && notificationTarget.recipient_email) {
    notificationWarning = !(await sendChatNotification({
      to: notificationTarget.recipient_email,
      recipient: 'vendor',
      shopName: notificationTarget.shop_name,
      threadId,
      message: parsed.data.message,
    }))
  }

  revalidatePath('/messages')
  revalidatePath(`/dashboard/messages`)
  redirect(`/messages/${threadId}${notificationWarning ? '?notification=email-unavailable' : ''}`)
}

const sendMessageSchema = z.object({
  threadId: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
})

export async function sendChatMessageAction(
  _previousState: ChatActionState,
  formData: FormData,
): Promise<ChatActionState> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Your session has expired. Log in again.' }

  const parsed = sendMessageSchema.safeParse({
    threadId: formData.get('threadId'),
    body: formData.get('body'),
  })
  if (!parsed.success) return { error: 'Enter a message between 1 and 2,000 characters.' }

  const supabase = await createSupabaseServerClient()
  const { error } = await supabase.from('chat_messages').insert({
    thread_id: parsed.data.threadId,
    sender_id: user.id,
    body: parsed.data.body,
  })
  if (error) {
    console.error('[chat] message send failed:', error.message)
    return { error: 'You cannot send messages in this conversation.' }
  }

  const { data: thread, error: threadError } = await supabase
    .from('chat_threads')
    .select('customer_id, customer_email, customer_email_notifications, storefronts(name, public_contact_email)')
    .eq('id', parsed.data.threadId)
    .maybeSingle()
  if (threadError) {
    console.error('[chat] notification lookup failed:', threadError.message)
  }
  let warning: string | undefined
  const shop = thread?.storefronts as unknown as { name: string; public_contact_email: string | null } | null
  if (thread?.customer_id === user.id) {
    const { data: notificationTarget, error: targetError } = await supabase
      .rpc('get_vendor_chat_notification_target', { p_thread_id: parsed.data.threadId })
      .maybeSingle()
    if (targetError) {
      console.error('[chat] vendor notification preference lookup failed:', targetError.message)
      warning = 'Your message was sent, but the shop email alert could not be checked.'
    } else if (notificationTarget && !isVendorNotificationTarget(notificationTarget)) {
      console.error('[chat] vendor notification target returned an invalid response')
      warning = 'Your message was sent, but the shop email alert could not be checked.'
    } else if (isVendorNotificationTarget(notificationTarget) && notificationTarget.recipient_email) {
      const emailSent = await sendChatNotification({
        to: notificationTarget.recipient_email,
        recipient: 'vendor',
        shopName: notificationTarget.shop_name,
        threadId: parsed.data.threadId,
        message: parsed.data.body,
      })
      if (!emailSent) warning = 'Your message was sent, but the shop’s email alert could not be delivered.'
    }
  } else if (thread?.customer_id !== user.id && thread?.customer_email_notifications && thread.customer_email && shop) {
    const emailSent = await sendChatNotification({
      to: thread.customer_email,
      recipient: 'customer',
      shopName: shop.name,
      threadId: parsed.data.threadId,
      message: parsed.data.body,
    })
    if (!emailSent) warning = 'Your message was sent, but the email alert could not be delivered.'
  }

  revalidatePath('/messages')
  revalidatePath(`/messages/${parsed.data.threadId}`)
  revalidatePath('/dashboard/messages')
  return { sent: true, warning }
}
