'use client'

import { useState, useTransition, type FormEvent } from 'react'
import {
  deleteAccountAction,
  updatePasswordAction,
  updateProfileAction,
  updateVendorNotificationsAction,
} from '@/features/settings/actions'
import type { SettingsActionResult } from '@/features/settings/actions'

function ActionMessage({ result }: { result: SettingsActionResult | null }) {
  if (!result) return null
  return (
    <p role={result.ok ? 'status' : 'alert'} className={`mt-3 text-sm ${result.ok ? 'text-success' : 'text-danger'}`}>
      {result.message}
    </p>
  )
}

function useSettingsAction(action: (formData: FormData) => Promise<SettingsActionResult>) {
  const [result, setResult] = useState<SettingsActionResult | null>(null)
  const [pending, startTransition] = useTransition()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    startTransition(async () => {
      let nextResult: SettingsActionResult
      try {
        nextResult = await action(formData)
      } catch (error) {
        console.error('[settings] request failed:', error instanceof Error ? error.message : 'unknown error')
        setResult({ ok: false, message: 'We could not save this setting. Check your connection and try again.' })
        return
      }
      setResult(nextResult)
      if (nextResult.ok && action === updatePasswordAction) form.reset()
      if (nextResult.ok && action === updateProfileAction) {
        const theme = String(formData.get('theme'))
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && prefersDark))
        document.documentElement.dataset.theme = theme
      }
    })
  }
  return { result, pending, submit }
}

interface SettingsFormsProps {
  displayName: string
  preferredArea: string
  theme: 'light' | 'dark' | 'system'
  showPreferredArea: boolean
  chatEmailNotifications: boolean
  showVendorNotifications: boolean
}

export function SettingsForms({
  displayName,
  preferredArea,
  theme,
  showPreferredArea,
  chatEmailNotifications,
  showVendorNotifications,
}: SettingsFormsProps) {
  const profile = useSettingsAction(updateProfileAction)
  const password = useSettingsAction(updatePasswordAction)
  const notification = useSettingsAction(updateVendorNotificationsAction)
  const deletion = useSettingsAction(deleteAccountAction)

  return (
    <div className="space-y-5">
      <section className="card p-5 sm:p-7">
        <h2 className="text-lg font-semibold">Profile and appearance</h2>
        <p className="mt-1 text-sm text-muted">Choose how Urua looks and how we address you.</p>
        <form onSubmit={profile.submit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-display-name" className="field-label">Display name</label>
            <input
              id="settings-display-name"
              name="displayName"
              defaultValue={displayName}
              maxLength={60}
              className="field-input"
              autoComplete="name"
            />
          </div>
          {showPreferredArea ? (
            <div>
              <label htmlFor="settings-preferred-area" className="field-label">Preferred area</label>
              <input
                id="settings-preferred-area"
                name="preferredArea"
                defaultValue={preferredArea}
                maxLength={100}
                className="field-input"
                placeholder="e.g. Uyo"
              />
              <p className="field-hint">Used as your default marketplace location filter.</p>
            </div>
          ) : (
            <input type="hidden" name="preferredArea" value={preferredArea} />
          )}
          <div>
            <label htmlFor="settings-theme" className="field-label">Theme</label>
            <select id="settings-theme" name="theme" defaultValue={theme} className="field-input">
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={profile.pending} className="btn btn-primary">
              {profile.pending ? 'Saving…' : 'Save profile'}
            </button>
            <ActionMessage result={profile.result} />
          </div>
        </form>
      </section>

      {showVendorNotifications ? (
        <section className="card p-5 sm:p-7">
          <h2 className="text-lg font-semibold">Vendor notifications</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Chat alerts go to your shop&apos;s public business email. Customers can still message you when alerts are off.
          </p>
          <form onSubmit={notification.submit} className="mt-5">
            <label className="flex min-h-12 items-center gap-3 text-sm font-medium">
              <input
                type="checkbox"
                name="chatEmailNotifications"
                defaultChecked={chatEmailNotifications}
                className="size-5 accent-[var(--color-ink)]"
              />
              Email me when a customer sends a chat message
            </label>
            <button type="submit" disabled={notification.pending} className="btn btn-outline mt-3">
              {notification.pending ? 'Saving…' : 'Save notification preference'}
            </button>
            <ActionMessage result={notification.result} />
          </form>
        </section>
      ) : null}

      <section className="card p-5 sm:p-7">
        <h2 className="text-lg font-semibold">Change password</h2>
        <form onSubmit={password.submit} className="mt-5 flex flex-col gap-4 sm:max-w-md">
          <div>
            <label htmlFor="settings-password" className="field-label">New password</label>
            <input
              id="settings-password"
              name="password"
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
              className="field-input"
            />
          </div>
          <div>
            <label htmlFor="settings-password-confirm" className="field-label">Confirm new password</label>
            <input
              id="settings-password-confirm"
              name="confirmPassword"
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
              className="field-input"
            />
          </div>
          <button type="submit" disabled={password.pending} className="btn btn-outline self-start">
            {password.pending ? 'Changing…' : 'Change password'}
          </button>
          <ActionMessage result={password.result} />
        </form>
      </section>

      <section className="rounded-3xl border border-danger/25 bg-danger-soft p-5 sm:p-7">
        <h2 className="text-lg font-semibold text-danger">Delete account</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-danger">
          This permanently removes your Urua account, shop, products, conversations and uploaded shop photos. This cannot be undone.
        </p>
        <form onSubmit={deletion.submit} className="mt-5 flex flex-col gap-3 sm:max-w-md">
          <label htmlFor="settings-delete-confirmation" className="field-label">Type DELETE to confirm</label>
          <input
            id="settings-delete-confirmation"
            name="confirmation"
            autoComplete="off"
            className="field-input"
            required
          />
          <button type="submit" disabled={deletion.pending} className="btn btn-danger self-start">
            {deletion.pending ? 'Deleting account…' : 'Permanently delete account'}
          </button>
          <ActionMessage result={deletion.result} />
        </form>
      </section>
    </div>
  )
}
