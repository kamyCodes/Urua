'use client'

import { Check, CircleAlert, ImagePlus, Link2, MessageCircle, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from 'react'
import { Spinner } from '@/components/Spinner'
import { checkSlugAction, saveStorefrontAction } from '@/features/storefront/actions'
import type { StorefrontFieldErrors } from '@/features/storefront/types'
import { ImageProcessingError, processLogo, type ProcessedLogo } from '@/features/images/compress'
import { removeStoragePaths, uploadLogo } from '@/features/images/upload'
import { initialsFor } from '@/lib/format'
import { ACCENTS, ACCENT_KEYS, accentCssVars, getAccent, type AccentKey } from '@/lib/palette'
import { SLUG_MAX, slugify } from '@/lib/slug'
import { cn, firstError } from '@/lib/utils'
import { slugSchema, storefrontFieldsSchema } from '@/lib/validation/storefront'

interface StorefrontFormProps {
  mode: 'create' | 'update'
  userId: string
  siteHost: string
  initial?: {
    name: string
    slug: string
    bio: string
    serviceArea: string
    deliveryInfo: string
    publicContactEmail: string
    /** Normalised (+234 ...) or raw; the server accepts either and normalises. */
    whatsapp: string
    accent: AccentKey
    logoPath: string | null
    logoUrl: string | null
  }
}

type SlugStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid'
type PickedLogo = ProcessedLogo & { previewUrl: string }

const FIELD_ORDER: Array<{ key: keyof StorefrontFieldErrors; id: string }> = [
  { key: 'name', id: 'shop-name' },
  { key: 'slug', id: 'shop-slug' },
  { key: 'bio', id: 'shop-bio' },
  { key: 'serviceArea', id: 'shop-service-area' },
  { key: 'deliveryInfo', id: 'shop-delivery-info' },
  { key: 'publicContactEmail', id: 'shop-contact-email' },
  { key: 'whatsapp', id: 'shop-whatsapp' },
]

function sanitizeSlugInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, SLUG_MAX)
}

function focusFirstError(errors: StorefrontFieldErrors) {
  const first = FIELD_ORDER.find((field) => errors[field.key])
  if (!first) return
  window.setTimeout(() => document.getElementById(first.id)?.focus(), 0)
}

export function StorefrontForm({ mode, userId, siteHost, initial }: StorefrontFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewUrlRef = useRef<string | null>(null)

  const [name, setName] = useState(initial?.name ?? '')
  const [slug, setSlug] = useState(initial?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(mode === 'update')
  const [bio, setBio] = useState(initial?.bio ?? '')
  const [serviceArea, setServiceArea] = useState(initial?.serviceArea ?? '')
  const [deliveryInfo, setDeliveryInfo] = useState(initial?.deliveryInfo ?? '')
  const [publicContactEmail, setPublicContactEmail] = useState(initial?.publicContactEmail ?? '')
  const [whatsapp, setWhatsapp] = useState(initial?.whatsapp ?? '')
  const [accent, setAccent] = useState<AccentKey>(initial?.accent ?? 'ink')

  const [existingLogo, setExistingLogo] = useState<{ path: string | null; url: string | null }>({
    path: initial?.logoPath ?? null,
    url: initial?.logoUrl ?? null,
  })
  const [pickedLogo, setPickedLogo] = useState<PickedLogo | null>(null)
  const [logoBusy, setLogoBusy] = useState(false)

  const [slugStatus, setSlugStatus] = useState<SlugStatus>('idle')
  const [errors, setErrors] = useState<StorefrontFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  // Revoke the last local preview URL when the form goes away.
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [])

  // Check slug availability after a short pause. Server validation still runs on submit.
  useEffect(() => {
    if (!slug) {
      setSlugStatus('idle')
      return
    }
    const parsed = slugSchema.safeParse(slug)
    if (!parsed.success) {
      setSlugStatus('invalid')
      return
    }
    if (initial?.slug && initial.slug === slug) {
      setSlugStatus('available')
      return
    }

    let cancelled = false
    setSlugStatus('checking')
    const timer = window.setTimeout(async () => {
      try {
        const result = await checkSlugAction(slug)
        if (cancelled) return
        setSlugStatus(result.available ? 'available' : 'taken')
      } catch {
        if (!cancelled) setSlugStatus('idle')
      }
    }, 450)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [slug, initial?.slug])

  function clearError(key: keyof StorefrontFieldErrors) {
    setErrors((previous) => (previous[key] ? { ...previous, [key]: undefined } : previous))
  }

  function handleNameChange(value: string) {
    setName(value)
    clearError('name')
    if (!slugTouched) {
      setSlug(slugify(value))
      clearError('slug')
    }
  }

  function handleSlugChange(value: string) {
    setSlugTouched(true)
    setSlug(sanitizeSlugInput(value))
    clearError('slug')
  }

  function handleSlugBlur() {
    setSlug((previous) => previous.replace(/-+$/g, ''))
  }

  async function handleLogoFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setLogoBusy(true)
    clearError('logo')
    setFormError(null)
    try {
      const processed = await processLogo(file)
      const previewUrl = URL.createObjectURL(processed.blob)
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = previewUrl
      setPickedLogo({ ...processed, previewUrl })
    } catch (error) {
      setErrors((previous) => ({
        ...previous,
        logo:
          error instanceof ImageProcessingError
            ? error.message
            : 'We could not read that image. Try a JPG or PNG file.',
      }))
    } finally {
      setLogoBusy(false)
    }
  }

  function handleRemoveLogo() {
    if (pickedLogo) {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
        previewUrlRef.current = null
      }
      setPickedLogo(null)
      return
    }
    if (existingLogo.url) {
      setExistingLogo({ path: null, url: null })
    }
    clearError('logo')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    const parsed = storefrontFieldsSchema.safeParse({
      name,
      slug,
      bio,
      serviceArea,
      deliveryInfo,
      publicContactEmail,
      whatsapp,
      accent,
    })
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors
      const nextErrors: StorefrontFieldErrors = {
        name: firstError(fieldErrors.name),
        slug: firstError(fieldErrors.slug),
        bio: firstError(fieldErrors.bio),
        serviceArea: firstError(fieldErrors.serviceArea),
        deliveryInfo: firstError(fieldErrors.deliveryInfo),
        publicContactEmail: firstError(fieldErrors.publicContactEmail),
        whatsapp: firstError(fieldErrors.whatsapp),
        accent: firstError(fieldErrors.accent),
      }
      setErrors(nextErrors)
      focusFirstError(nextErrors)
      return
    }

    if (slugStatus === 'taken') {
      const nextErrors: StorefrontFieldErrors = { slug: 'That link is already taken. Try another one.' }
      setErrors(nextErrors)
      focusFirstError(nextErrors)
      return
    }

    setErrors({})
    startTransition(async () => {
      let uploadedLogoPath: string | null = null
      try {
        if (pickedLogo) {
          uploadedLogoPath = await uploadLogo(userId, pickedLogo)
        }
        const logoPath = pickedLogo ? uploadedLogoPath : existingLogo.path

        const result = await saveStorefrontAction({
          name,
          slug,
          bio,
          serviceArea,
          deliveryInfo,
          publicContactEmail,
          whatsapp,
          accent,
          logoPath,
        })
        if (!result.ok) {
          if (uploadedLogoPath) await removeStoragePaths([uploadedLogoPath])
          setErrors(result.fieldErrors ?? {})
          setFormError(result.error ?? null)
          if (result.fieldErrors) focusFirstError(result.fieldErrors)
          return
        }

        if (mode === 'create') {
          router.push('/dashboard?welcome=1')
        } else {
          router.push('/dashboard/storefront?saved=1')
        }
        router.refresh()
      } catch (error) {
        if (uploadedLogoPath) await removeStoragePaths([uploadedLogoPath])
        console.error('[storefront form] save failed:', error instanceof Error ? error.message : 'unknown error')
        setFormError('We could not save your shop. Check your connection and try again.')
      }
    })
  }

  const palette = getAccent(accent)
  const previewLogoUrl = pickedLogo?.previewUrl ?? existingLogo.url
  const displayName = name.trim() || 'Your shop name'
  const displayBio = bio.trim() || 'Your short bio will appear here.'
  const slugError =
    errors.slug ?? (slugStatus === 'taken' ? 'That link is already taken. Try another one.' : undefined)
  const slugDescribedBy = slugError ? 'shop-slug-error' : 'shop-slug-hint'

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,370px)] lg:items-start">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-label={mode === 'create' ? 'Create your storefront' : 'Edit your storefront'}
        className="card p-5 sm:p-7"
      >
        {formError ? (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-2xl border border-danger/15 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0" />
            <p>{formError}</p>
          </div>
        ) : null}

        <div className="space-y-5">
          <div>
            <label htmlFor="shop-name" className="field-label">
              Shop name
            </label>
            <input
              id="shop-name"
              name="name"
              type="text"
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              placeholder="e.g. Ada's Accessories"
              autoComplete="organization"
              maxLength={60}
              required
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'shop-name-error' : undefined}
              className="field-input"
            />
            {errors.name ? (
              <p id="shop-name-error" className="field-error">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="shop-slug" className="field-label">
              Shop link
            </label>
            <div
              className={cn(
                'flex items-stretch overflow-hidden rounded-[14px] border bg-cream transition-shadow focus-within:ring-[3px]',
                slugError
                  ? 'border-danger focus-within:ring-danger/15'
                  : 'border-line-strong focus-within:border-ink focus-within:ring-ink/10',
              )}
            >
              <span className="flex max-w-[48%] shrink-0 items-center border-r border-line bg-paper/60 px-3 text-sm text-muted">
                <span className="truncate">{siteHost}/s/</span>
              </span>
              <input
                id="shop-slug"
                name="slug"
                type="text"
                value={slug}
                onChange={(event) => handleSlugChange(event.target.value)}
                onBlur={handleSlugBlur}
                placeholder="your-shop"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                inputMode="url"
                maxLength={SLUG_MAX}
                required
                aria-invalid={slugError ? true : undefined}
                aria-describedby={slugDescribedBy}
                className="min-h-12 min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none placeholder:text-[#9a9386]"
              />
            </div>
            {slugError ? (
              <p id="shop-slug-error" className="field-error">
                {slugError}
              </p>
            ) : slugStatus === 'checking' ? (
              <p id="shop-slug-hint" className="field-hint">
                Checking if that link is free…
              </p>
            ) : slugStatus === 'available' ? (
              <p id="shop-slug-hint" className="field-hint flex items-center gap-1 font-medium text-success">
                <Check aria-hidden="true" size={14} strokeWidth={2.5} />
                That link is free.
              </p>
            ) : (
              <p id="shop-slug-hint" className="field-hint">
                Lowercase letters, numbers and hyphens. This is the one link you will share.
              </p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="shop-bio" className="field-label">
                Short bio
              </label>
              <span id="shop-bio-count" className="mb-2 text-xs tabular-nums text-muted">
                {bio.length}/160
              </span>
            </div>
            <textarea
              id="shop-bio"
              name="bio"
              value={bio}
              onChange={(event) => {
                setBio(event.target.value)
                clearError('bio')
              }}
              placeholder="Handpicked earrings, bags and little extras for every day. Based in Uyo."
              rows={3}
              maxLength={160}
              required
              aria-invalid={errors.bio ? true : undefined}
              aria-describedby={errors.bio ? 'shop-bio-error' : 'shop-bio-hint'}
              className="field-input min-h-[104px]"
            />
            {errors.bio ? (
              <p id="shop-bio-error" className="field-error">
                {errors.bio}
              </p>
            ) : (
              <p id="shop-bio-hint" className="field-hint">
                This also appears when you share your link on WhatsApp.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="shop-whatsapp" className="field-label">
              WhatsApp number
            </label>
            <input
              id="shop-whatsapp"
              name="whatsapp"
              type="tel"
              value={whatsapp}
              onChange={(event) => {
                setWhatsapp(event.target.value)
                clearError('whatsapp')
              }}
              placeholder="0803 123 4567"
              autoComplete="tel"
              inputMode="tel"
              maxLength={24}
              required
              aria-invalid={errors.whatsapp ? true : undefined}
              aria-describedby={errors.whatsapp ? 'shop-whatsapp-error' : 'shop-whatsapp-hint'}
              className="field-input"
            />
            {errors.whatsapp ? (
              <p id="shop-whatsapp-error" className="field-error">
                {errors.whatsapp}
              </p>
            ) : (
              <p id="shop-whatsapp-hint" className="field-hint">
                Nigerian mobile numbers only. We convert it to +234 for WhatsApp.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="shop-service-area" className="field-label">
              Where do you serve? <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="shop-service-area"
              name="serviceArea"
              value={serviceArea}
              onChange={(event) => {
                setServiceArea(event.target.value)
                clearError('serviceArea')
              }}
              maxLength={100}
              placeholder="e.g. Uyo and nearby areas"
              aria-invalid={errors.serviceArea ? true : undefined}
              aria-describedby={errors.serviceArea ? 'shop-service-area-error' : 'shop-service-area-hint'}
              className="field-input"
            />
            {errors.serviceArea ? (
              <p id="shop-service-area-error" className="field-error">{errors.serviceArea}</p>
            ) : (
              <p id="shop-service-area-hint" className="field-hint">Only share an area, not a private home address.</p>
            )}
          </div>

          <div>
            <label htmlFor="shop-delivery-info" className="field-label">
              Delivery or pickup details <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id="shop-delivery-info"
              name="deliveryInfo"
              value={deliveryInfo}
              onChange={(event) => {
                setDeliveryInfo(event.target.value)
                clearError('deliveryInfo')
              }}
              rows={3}
              maxLength={280}
              placeholder="Share delivery options, fees or pickup arrangements."
              aria-invalid={errors.deliveryInfo ? true : undefined}
              aria-describedby={errors.deliveryInfo ? 'shop-delivery-info-error' : 'shop-delivery-info-hint'}
              className="field-input min-h-[92px]"
            />
            {errors.deliveryInfo ? (
              <p id="shop-delivery-info-error" className="field-error">{errors.deliveryInfo}</p>
            ) : (
              <p id="shop-delivery-info-hint" className="field-hint">Keep prices and delivery terms up to date.</p>
            )}
          </div>

          <div>
            <label htmlFor="shop-notification-email" className="field-label">
              Public business email <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="shop-contact-email"
              name="publicContactEmail"
              type="email"
              value={publicContactEmail}
              onChange={(event) => {
                setPublicContactEmail(event.target.value)
                clearError('publicContactEmail')
              }}
              maxLength={254}
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={errors.publicContactEmail ? true : undefined}
              aria-describedby={errors.publicContactEmail ? 'shop-contact-email-error' : 'shop-contact-email-hint'}
              className="field-input"
            />
            {errors.publicContactEmail ? (
              <p id="shop-contact-email-error" className="field-error">{errors.publicContactEmail}</p>
            ) : (
              <p id="shop-contact-email-hint" className="field-hint">
                Shown on your public shop. If configured, we’ll also send new-chat alerts here.
              </p>
            )}
          </div>
        </div>

        <div className="mt-8 border-t border-line pt-7">
          <h2 className="text-base font-semibold tracking-[-0.015em]">Logo</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Optional. A simple monogram is used if you skip it.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={logoBusy}
              aria-describedby={errors.logo ? 'shop-logo-error' : 'shop-logo-hint'}
              className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-black/10 text-2xl font-semibold tracking-[-0.03em] transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: palette.base, color: palette.onBase }}
              aria-label={previewLogoUrl ? 'Change logo' : 'Upload logo'}
            >
              {previewLogoUrl ? (
                <img src={previewLogoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsFor(displayName)
              )}
              {logoBusy ? (
                <span className="absolute inset-0 flex items-center justify-center bg-ink/50 text-cream">
                  <Spinner />
                </span>
              ) : null}
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={logoBusy}
                  className="btn btn-outline"
                >
                  <ImagePlus aria-hidden="true" size={17} />
                  {logoBusy ? 'Preparing…' : previewLogoUrl ? 'Change logo' : 'Upload logo'}
                </button>
                {previewLogoUrl ? (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    disabled={logoBusy}
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted transition-colors hover:text-ink"
                  >
                    <X aria-hidden="true" size={16} />
                    Remove
                  </button>
                ) : null}
              </div>
              <p id="shop-logo-hint" className="field-hint">
                JPG, PNG or WebP. We centre-crop it into a circle and compress it.
              </p>
              {errors.logo ? (
                <p id="shop-logo-error" className="field-error">
                  {errors.logo}
                </p>
              ) : null}
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            onChange={handleLogoFile}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
          />
        </div>

        <fieldset className="mt-8 border-t border-line pt-7">
          <legend className="field-label">Accent colour</legend>
          <div className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {ACCENT_KEYS.map((key) => {
              const item = ACCENTS[key]
              const selected = accent === key
              return (
                <label
                  key={key}
                  className={cn(
                    'relative flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border bg-cream px-2 py-2.5 text-center transition-all focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink',
                    selected
                      ? 'border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]'
                      : 'border-line hover:border-line-strong',
                  )}
                >
                  <input
                    type="radio"
                    name="accent"
                    value={key}
                    checked={selected}
                    onChange={() => setAccent(key)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="h-6 w-6 rounded-full"
                    style={{ backgroundColor: item.base }}
                  />
                  <span className="text-xs font-semibold">{item.label}</span>
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-cream"
                    >
                      <Check size={10} strokeWidth={3} />
                    </span>
                  ) : null}
                </label>
              )
            })}
          </div>
          <p className="field-hint">Used for buttons and soft backgrounds on your shop.</p>
        </fieldset>

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">
            {mode === 'create' ? 'You can change any of this later.' : 'Changes go live as soon as you save.'}
          </p>
          <button type="submit" disabled={pending || logoBusy} className="btn btn-primary w-full sm:w-auto sm:min-w-[190px]">
            {pending ? (
              <>
                <Spinner />
                {mode === 'create' ? 'Opening your shop…' : 'Saving changes…'}
              </>
            ) : mode === 'create' ? (
              'Create my shop'
            ) : (
              'Save changes'
            )}
          </button>
        </div>
      </form>

      <aside className="lg:sticky lg:top-8" aria-label="Live storefront preview">
        <div className="mb-3 flex items-center justify-between px-1">
          <p className="eyebrow text-muted">Live preview</p>
          <span className="pill bg-ink text-cream">Customer view</span>
        </div>

        <div className="overflow-hidden rounded-[32px] border border-line bg-cream shadow-card" style={accentCssVars(accent)}>
          <div className="flex items-center justify-between px-5 py-3.5">
            <span className="text-sm font-bold tracking-[-0.06em]">
              urua<span className="text-lime-strong">.</span>
            </span>
            <span className="text-[11px] font-medium text-muted">Shop on WhatsApp</span>
          </div>

          <div className="px-4">
            <div className="rounded-[24px] p-4" style={{ backgroundColor: palette.soft }}>
              <div className="flex items-start gap-3">
                {previewLogoUrl ? (
                  <img
                    src={previewLogoUrl}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-full border border-black/10 object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
                    style={{ backgroundColor: palette.base, color: palette.onBase }}
                  >
                    {initialsFor(displayName)}
                  </span>
                )}
                <div className="min-w-0 pt-0.5">
                  <p className="break-words text-[1.2rem] font-semibold leading-tight tracking-[-0.035em] text-ink">
                    {displayName}
                  </p>
                  <p className="mt-1 line-clamp-2 break-words text-[12.5px] leading-relaxed text-ink/65">
                    {displayBio}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 p-4">
            {[0, 1].map((slot) => (
              <div key={slot} aria-hidden="true">
                <div className="flex aspect-[4/5] items-center justify-center rounded-[18px] bg-paper-deep/70">
                  <ImagePlus size={22} className="text-muted/45" />
                </div>
                <div className="mt-2.5 h-2.5 w-4/5 rounded-full bg-paper-deep" />
                <div className="mt-2 h-2.5 w-2/5 rounded-full bg-paper-deep" />
              </div>
            ))}
          </div>

          <div className="border-t border-line p-4">
            <div className="shop-cta flex min-h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold">
              <MessageCircle aria-hidden="true" size={17} />
              Chat on WhatsApp
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-line bg-paper/60 px-4 py-3">
          <Link2 aria-hidden="true" size={16} className="shrink-0 text-muted" />
          <p className="min-w-0 truncate text-sm text-muted">
            {siteHost}/s/<span className="font-semibold text-ink">{slug || 'your-shop'}</span>
          </p>
        </div>
        <p className="mt-3 px-1 text-xs leading-relaxed text-muted">
          Product photos fill the two tiles once you add them. The link preview on WhatsApp uses your shop name, bio,
          logo and first product photo.
        </p>
      </aside>
    </div>
  )
}
