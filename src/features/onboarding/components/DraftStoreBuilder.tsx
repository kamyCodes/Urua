'use client'

import { Check, ImagePlus, Store } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, useTransition, type ChangeEvent } from 'react'
import { processLogo, processPhoto, type ProcessedLogo, type ProcessedImage } from '@/features/images/compress'
import { uploadLogo, uploadProductImage } from '@/features/images/upload'
import { saveStorefrontAction } from '@/features/storefront/actions'
import { saveProductAction } from '@/features/products/actions'
import { ACCENTS, ACCENT_KEYS, accentCssVars, type AccentKey } from '@/lib/palette'
import { slugify } from '@/lib/slug'
import { MARKETPLACE_CATEGORIES, type MarketplaceCategory } from '@/lib/marketplace'
import {
  clearOnboardingDraft,
  EMPTY_ONBOARDING_DRAFT,
  readOnboardingDraft,
  saveOnboardingDraft,
  type OnboardingDraft,
} from '@/lib/onboarding-draft'

interface DraftStoreBuilderProps {
  resume?: boolean
  userId?: string
}

export function DraftStoreBuilder({ resume = false, userId }: DraftStoreBuilderProps) {
  const [draft, setDraft] = useState<OnboardingDraft>(EMPTY_ONBOARDING_DRAFT)
  const [ready, setReady] = useState(false)
  const [saving, startSaving] = useTransition()
  const [saveError, setSaveError] = useState('')
  const [saved, setSaved] = useState(false)
  const [missingDraft, setMissingDraft] = useState(false)
  const [slugTouched, setSlugTouched] = useState(false)
  const logoUrlRef = useRef<string | null>(null)
  const productUrlRef = useRef<string | null>(null)

  useEffect(() => {
    let mounted = true
    readOnboardingDraft()
      .then((stored) => {
        if (!mounted) return
        if (stored) {
          setDraft(stored)
          if (stored.logo) {
            if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current)
            logoUrlRef.current = URL.createObjectURL(stored.logo)
          }
          if (stored.productImage) {
            if (productUrlRef.current) URL.revokeObjectURL(productUrlRef.current)
            productUrlRef.current = URL.createObjectURL(stored.productImage)
          }
        }
        else if (resume) setMissingDraft(true)
        setReady(true)
      })
      .catch(() => {
        if (!mounted) return
        if (resume) setMissingDraft(true)
        setReady(true)
      })
    return () => {
      mounted = false
      if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current)
      if (productUrlRef.current) URL.revokeObjectURL(productUrlRef.current)
    }
  }, [resume])

  useEffect(() => {
    if (!ready) return
    const timer = window.setTimeout(() => {
      saveOnboardingDraft(draft).catch((error) => {
        setSaveError(error instanceof Error ? error.message : 'The draft could not be saved in this browser.')
      })
    }, 250)
    return () => window.clearTimeout(timer)
  }, [draft, ready])

  function updateDraft<K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function handleName(value: string) {
    setDraft((current) => ({
      ...current,
      name: value,
      slug: slugTouched ? current.slug : slugify(value),
    }))
  }

  async function handleLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const processed = await processLogo(file)
      if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current)
      const preview = URL.createObjectURL(processed.blob)
      logoUrlRef.current = preview
      setDraft((current) => ({
        ...current,
        logo: processed.blob,
        logoName: file.name,
        uploadedLogoPath: null,
      }))
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'The logo could not be prepared.')
    }
  }

  async function handleProductImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const processed = await processPhoto(file)
      if (productUrlRef.current) URL.revokeObjectURL(productUrlRef.current)
      const preview = URL.createObjectURL(processed.lg.blob)
      productUrlRef.current = preview
      setDraft((current) => ({
        ...current,
        productImage: processed.lg.blob,
        productImageName: file.name,
        uploadedProductImages: null,
      }))
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'The product photo could not be prepared.')
    }
  }

  function completeSignupHref() {
    const next = '/onboarding?resume=1'
    return `/signup?kind=vendor&next=${encodeURIComponent(next)}`
  }

  async function finishDraft() {
    if (!userId) return
    if (!canPreview) {
      setSaveError('Complete the store details and add one product photo before saving.')
      return
    }
    setSaveError('')
    setSaved(false)

    startSaving(async () => {
      try {
        let uploadedLogoPath = draft.uploadedLogoPath
        let uploadedProductImages = draft.uploadedProductImages
        let logoBlob = draft.logo
        let productBlob = draft.productImage

        if (logoBlob && !uploadedLogoPath) {
          const file = new File([logoBlob], draft.logoName || 'logo.webp', { type: logoBlob.type || 'image/webp' })
          const processed = await processLogo(file)
          uploadedLogoPath = await uploadLogo(userId, processed)
          await saveOnboardingDraft({ ...draft, uploadedLogoPath })
        }

        if (productBlob && !uploadedProductImages) {
          const file = new File([productBlob], draft.productImageName || 'product.webp', { type: productBlob.type || 'image/webp' })
          const processed = await processPhoto(file)
          const image = await uploadProductImage(userId, processed)
          uploadedProductImages = [{
            pathSm: image.pathSm,
            pathMd: image.pathMd,
            pathLg: image.pathLg,
            width: image.width,
            height: image.height,
          }]
          await saveOnboardingDraft({ ...draft, uploadedProductImages })
        }

        if (!uploadedProductImages) {
          setSaveError('Add one product photo before saving the store.')
          return
        }

        const storeResult = await saveStorefrontAction({
          name: draft.name,
          slug: draft.slug,
          bio: draft.bio,
          serviceArea: draft.serviceArea,
          deliveryInfo: draft.deliveryInfo,
          publicContactEmail: draft.publicContactEmail,
          whatsapp: draft.whatsapp,
          accent: draft.accent,
          logoPath: uploadedLogoPath,
        })
        if (!storeResult.ok) {
          setSaveError(storeResult.error || 'The store details could not be saved. Please try again.')
          return
        }

        await saveOnboardingDraft({
          ...draft,
          uploadedLogoPath,
          uploadedProductImages,
          storefrontSaved: true,
          storefrontSlug: storeResult.slug || draft.slug,
        })

        const productResult = await saveProductAction({
          productId: draft.productId,
          name: draft.productName,
          category: draft.productCategory,
          price: draft.productPrice,
          description: draft.productDescription,
          inStock: true,
          images: uploadedProductImages,
        })
        if (!productResult.ok) {
          setSaveError(productResult.error || 'The store was saved, but the first product could not be saved. Retry to finish.')
          return
        }

        await saveOnboardingDraft({
          ...draft,
          uploadedLogoPath,
          uploadedProductImages,
          storefrontSaved: true,
          storefrontSlug: storeResult.slug || draft.slug,
          productId: productResult.productId || draft.productId,
        })
        await clearOnboardingDraft()
        setSaved(true)
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : 'The draft could not be saved. Please retry.')
      }
    })
  }

  const palette = ACCENTS[draft.accent]
  const logoPreview = draft.logo
    ? logoUrlRef.current
    : null
  const productPreview = draft.productImage
    ? productUrlRef.current
    : null

  if (!ready) {
    return (
      <main className="min-h-dvh bg-paper px-5 py-10">
        <div className="mx-auto max-w-5xl text-sm text-muted">Loading your draft…</div>
      </main>
    )
  }

  if (missingDraft) {
    return (
      <main id="main" className="min-h-dvh bg-paper px-5 py-10">
        <div className="mx-auto max-w-xl rounded-[28px] border border-line bg-cream p-6">
          <h1 className="display text-[2rem]">Your draft is not available here.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Store drafts stay in the browser where they were created. If you opened email confirmation on another device or cleared browser data, the images and details cannot be recovered.
          </p>
          <Link href="/draft-store" className="btn btn-primary mt-6 w-full">Start a new draft</Link>
        </div>
      </main>
    )
  }

  const canPreview =
    draft.name.trim().length >= 2 &&
    draft.slug.trim().length >= 3 &&
    draft.bio.trim().length >= 12 &&
    draft.whatsapp.trim().length > 0 &&
    draft.productName.trim().length > 0 &&
    draft.productPrice >= 1 &&
    Boolean(draft.productImage)

  return (
    <main id="main" className="min-h-dvh bg-paper">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <p className="eyebrow text-muted">Store builder</p>
          <h1 className="display mt-2 text-[2.3rem]">Build a working store preview.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Your draft is saved in this browser. You only create an account when you are ready to publish.
          </p>

          {saveError ? (
            <p role="alert" className="mt-5 rounded-2xl border border-danger/15 bg-danger-soft px-4 py-3 text-sm text-danger">
              {saveError}
            </p>
          ) : null}

          {saved ? (
            <div role="status" className="mt-5 rounded-2xl border border-success/15 bg-success-soft px-4 py-3 text-sm text-success">
              Your store and first product are saved.
              <Link href={`/s/${draft.storefrontSlug}`} className="ml-2 font-semibold underline underline-offset-4">
                View store
              </Link>
            </div>
          ) : null}

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="field-label">Store name</span>
              <input value={draft.name} onChange={(event) => handleName(event.target.value)} className="field-input" placeholder="Aduke Accessories" />
            </label>
            <label>
              <span className="field-label">Store link</span>
              <input value={draft.slug} onChange={(event) => { setSlugTouched(true); updateDraft('slug', event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')) }} className="field-input" placeholder="aduke-accessories" />
            </label>
            <label>
              <span className="field-label">Service area</span>
              <input value={draft.serviceArea} onChange={(event) => updateDraft('serviceArea', event.target.value)} className="field-input" placeholder="Lagos" />
            </label>
            <label className="sm:col-span-2">
              <span className="field-label">Short description</span>
              <textarea value={draft.bio} onChange={(event) => updateDraft('bio', event.target.value)} className="field-input min-h-24" placeholder="What does your store sell?" />
            </label>
            <label>
              <span className="field-label">WhatsApp number</span>
              <input value={draft.whatsapp} onChange={(event) => updateDraft('whatsapp', event.target.value)} className="field-input" placeholder="08031234567" />
            </label>
            <label>
              <span className="field-label">Public email</span>
              <input type="email" value={draft.publicContactEmail} onChange={(event) => updateDraft('publicContactEmail', event.target.value)} className="field-input" placeholder="you@example.com" />
            </label>

            <fieldset className="sm:col-span-2">
              <legend className="field-label">Brand colour</legend>
              <div className="flex flex-wrap gap-2">
                {ACCENT_KEYS.map((accent) => (
                  <button
                    key={accent}
                    type="button"
                    onClick={() => updateDraft('accent', accent as AccentKey)}
                    className={`h-11 w-11 rounded-full border ${draft.accent === accent ? 'ring-2 ring-ink ring-offset-2' : 'border-line'}`}
                    style={{ backgroundColor: ACCENTS[accent].base }}
                    aria-label={`Use ${ACCENTS[accent].label}`}
                  />
                ))}
              </div>
            </fieldset>

            <label className="sm:col-span-2">
              <span className="field-label">Store logo</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleLogo} className="block w-full text-sm" />
            </label>

            <label className="sm:col-span-2">
              <span className="field-label">First product name</span>
              <input value={draft.productName} onChange={(event) => updateDraft('productName', event.target.value)} className="field-input" placeholder="Everyday leather tote" />
            </label>
            <label>
              <span className="field-label">Category</span>
              <select value={draft.productCategory} onChange={(event) => updateDraft('productCategory', event.target.value)} className="field-input">
                {MARKETPLACE_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>{category.label}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="field-label">Price (₦)</span>
              <input type="number" min="1" value={draft.productPrice || ''} onChange={(event) => updateDraft('productPrice', Number(event.target.value) || 0)} className="field-input" placeholder="12500" />
            </label>
            <label className="sm:col-span-2">
              <span className="field-label">Product description</span>
              <textarea value={draft.productDescription} onChange={(event) => updateDraft('productDescription', event.target.value)} className="field-input min-h-24" placeholder="What makes this product useful?" />
            </label>
            <label className="sm:col-span-2">
              <span className="field-label">Product photo</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleProductImage} className="block w-full text-sm" />
            </label>
          </div>

          {resume && userId ? (
            <button type="button" disabled={saving || !canPreview} onClick={finishDraft} className="btn btn-primary mt-7 w-full">
              {saving ? 'Saving your store…' : 'Save store and first product'}
            </button>
          ) : (
            <Link
              href={completeSignupHref()}
              className={`btn btn-primary mt-7 w-full ${canPreview ? '' : 'pointer-events-none opacity-50'}`}
              aria-disabled={!canPreview}
            >
              Create account and publish draft
            </Link>
          )}
        </section>

        <aside className="lg:sticky lg:top-8" aria-label="Live store preview">
          <p className="eyebrow text-muted">Live preview</p>
          <div className="mt-3 overflow-hidden rounded-[28px] border border-line bg-cream shadow-card" style={accentCssVars(draft.accent)}>
            <div className="flex items-center justify-between px-5 py-4">
              <span className="font-bold">urua.</span>
              <span className="text-xs text-muted">Store preview</span>
            </div>
            <div className="px-4">
              <div className="rounded-[22px] p-4" style={{ backgroundColor: palette.soft }}>
                <div className="flex items-center gap-3">
                  {logoPreview ? (
                    <img src={logoPreview} alt="" className="h-14 w-14 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink text-lg font-semibold text-cream">
                      <Store aria-hidden="true" size={20} />
                    </span>
                  )}
                  <div>
                    <p className="font-semibold">{draft.name || 'Your store name'}</p>
                    <p className="mt-1 text-xs text-muted">{draft.serviceArea || 'Your service area'}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4">
              {productPreview ? (
                <img src={productPreview} alt="" className="aspect-[4/3] w-full rounded-[18px] object-cover" />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center rounded-[18px] bg-paper-deep/70">
                  <ImagePlus aria-hidden="true" size={28} className="text-muted" />
                </div>
              )}
              <div className="mt-3 flex items-start justify-between gap-3">
                <p className="font-semibold">{draft.productName || 'Your first product'}</p>
                {draft.productPrice > 0 ? (
                  <p className="text-sm font-semibold">₦{draft.productPrice.toLocaleString()}</p>
                ) : null}
              </div>
            </div>
            <div className="border-t border-line p-4">
              <div className="flex min-h-12 items-center justify-center rounded-full bg-ink text-sm font-semibold text-cream">
                <Check aria-hidden="true" size={17} className="mr-2" />
                Preview ready
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  )
}
