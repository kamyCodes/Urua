'use client'

import { MessageCircle } from 'lucide-react'
import { useActionState } from 'react'
import { startChatAction } from '@/features/chat/actions'

export function StartChatForm({ slug, productId, shopName }: { slug: string; productId?: string; shopName: string }) {
  const [state, formAction, pending] = useActionState(startChatAction, {})

  return (
    <form action={formAction} className="rounded-[28px] border border-line bg-cream p-5">
      <input type="hidden" name="slug" value={slug} />
      {productId ? <input type="hidden" name="productId" value={productId} /> : null}
      <label htmlFor="chat-message" className="text-sm font-semibold">Message {shopName}</label>
      <textarea
        id="chat-message"
        name="message"
        required
        maxLength={2000}
        rows={5}
        placeholder="Hi, I’d like to ask about..."
        className="mt-3 w-full resize-none rounded-[20px] border border-line bg-paper px-4 py-3 text-sm outline-none focus:border-ink"
      />
      <label className="mt-4 flex items-start gap-2.5 text-xs leading-relaxed text-muted">
        <input type="checkbox" name="shareEmail" value="yes" required className="mt-0.5 accent-ink" />
        <span>
          I agree to share my account email with this shop so it can identify and respond to me.
        </span>
      </label>
      <label className="mt-3 flex items-start gap-2.5 text-xs leading-relaxed text-muted">
        <input type="checkbox" name="emailReplies" value="yes" className="mt-0.5 accent-ink" />
        <span>Email me when this shop replies. You can change this preference in a later message.</span>
      </label>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        Messages are visible to you and the shop. Don’t include payment details or sensitive personal information.
      </p>
      {state.error ? <p className="mt-3 text-sm text-red-700">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="btn btn-primary mt-4 w-full">
        <MessageCircle aria-hidden="true" size={18} />
        {pending ? 'Starting chat…' : 'Start chat'}
      </button>
    </form>
  )
}
