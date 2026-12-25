'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { getStorefrontForOwner } from '@/lib/data/storefronts'
import { sendStorefrontReportEmail } from '@/lib/email/resend'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export interface ReportState {
  error?: string
  submitted?: boolean
  warning?: string
}

const reportSchema = z.object({
  slug: z.string().min(3).max(32).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  threadId: z.string().uuid().optional().or(z.literal('')),
  reason: z.enum(['misleading', 'unsafe', 'spam', 'other']),
  details: z.string().trim().max(1000),
})

export async function reportStorefrontAction(
  _previousState: ReportState,
  formData: FormData,
): Promise<ReportState> {
  const user = await getCurrentUser()
  if (!user) {
    const rawSlug = formData.get('slug')
    const rawThreadId = formData.get('threadId')
    const slug = typeof rawSlug === 'string' ? rawSlug : ''
    const threadId = typeof rawThreadId === 'string' ? rawThreadId : ''
    const destination = `/report?slug=${encodeURIComponent(slug)}${threadId ? `&thread=${encodeURIComponent(threadId)}` : ''}`
    redirect(`/signup?kind=customer&next=${encodeURIComponent(destination)}`)
  }

  const parsed = reportSchema.safeParse({
    slug: formData.get('slug'),
    threadId: formData.get('threadId') || undefined,
    reason: formData.get('reason'),
    details: formData.get('details') ?? '',
  })
  if (!parsed.success) return { error: 'Choose a reason and check the report details.' }

  const ownShop = await getStorefrontForOwner(user.id)
  if (ownShop?.slug === parsed.data.slug) return { error: 'You cannot report your own shop.' }

  const supabase = await createSupabaseServerClient()
  const { data: shop, error: shopError } = await supabase
    .from('storefronts')
    .select('id, name, slug')
    .eq('slug', parsed.data.slug)
    .maybeSingle()
  if (shopError || !shop) {
    if (shopError) console.error('[report] storefront lookup failed:', shopError.message)
    return { error: 'This shop could not be found.' }
  }

  const { error } = await supabase.from('storefront_reports').insert({
    storefront_id: shop.id,
    thread_id: parsed.data.threadId || null,
    reporter_id: user.id,
    reason: parsed.data.reason,
    details: parsed.data.details,
  })
  if (error) {
    if (error.code === '23505') return { error: 'You have already sent a report about this shop.' }
    console.error('[report] report submission failed:', error.message)
    return { error: 'We could not submit your report. Please try again.' }
  }

  const emailSent = await sendStorefrontReportEmail({
    storefrontName: shop.name,
    storefrontSlug: shop.slug,
    reason: parsed.data.reason,
    details: parsed.data.details,
  })
  revalidatePath(`/s/${shop.slug}`)
  return {
    submitted: true,
    warning: emailSent ? undefined : 'Your report was recorded, but the support alert could not be delivered.',
  }
}
