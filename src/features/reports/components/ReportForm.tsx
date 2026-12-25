'use client'

import { useActionState } from 'react'
import { reportStorefrontAction } from '@/features/reports/actions'

export function ReportForm({ slug, threadId }: { slug: string; threadId?: string }) {
  const [state, formAction, pending] = useActionState(reportStorefrontAction, {})
  if (state.submitted) {
    return (
      <div className="rounded-2xl border border-success/15 bg-success-soft p-5 text-sm text-success" role="status">
        <p className="font-semibold">Report received.</p>
        <p className="mt-1">Thank you. We’ll review it.</p>
        {state.warning ? <p className="mt-2 text-xs">{state.warning}</p> : null}
      </div>
    )
  }

  return (
    <form action={formAction} className="card space-y-5 p-5 sm:p-7">
      <input type="hidden" name="slug" value={slug} />
      {threadId ? <input type="hidden" name="threadId" value={threadId} /> : null}
      <div>
        <label htmlFor="report-reason" className="field-label">What is the issue?</label>
        <select id="report-reason" name="reason" required defaultValue="" className="field-input">
          <option value="" disabled>Select a reason</option>
          <option value="misleading">Misleading shop or product information</option>
          <option value="unsafe">Unsafe or inappropriate content</option>
          <option value="spam">Spam or suspicious activity</option>
          <option value="other">Something else</option>
        </select>
      </div>
      <div>
        <label htmlFor="report-details" className="field-label">More details <span className="font-normal text-muted">(optional)</span></label>
        <textarea id="report-details" name="details" rows={5} maxLength={1000} className="field-input min-h-[120px]" />
      </div>
      {state.error ? <p className="text-sm text-danger" role="alert">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? 'Sending report…' : 'Submit report'}
      </button>
      <p className="text-xs leading-relaxed text-muted">
        Reports are reviewed by Urua support. Don’t include passwords, payment details, or other sensitive information.
      </p>
    </form>
  )
}
