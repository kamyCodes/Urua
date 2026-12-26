'use client'

import { ChevronLeft, ChevronRight, CircleAlert, ImagePlus, MessageCircle, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from 'react'
import { Spinner } from '@/components/Spinner'
import {
  ImageProcessingError,
  MAX_PRODUCT_IMAGES,
  processPhoto,
  type ProcessedImage,
} from '@/features/images/compress'
import { removeStoragePaths, uploadProductImage } from '@/features/images/upload'
import { saveProductAction } from '@/features/products/actions'
import type { ProductFieldErrors } from '@/features/products/types'
import { formatNaira, formatPriceInput, parsePriceInput } from '@/lib/format'
import {
  isMarketplaceCategory,
  MARKETPLACE_CATEGORIES,
  type MarketplaceCategory,
} from '@/lib/marketplace'
import { responsiveImage } from '@/lib/supabase/storage'
import type { ProductImage } from '@/lib/types'
import { cn, firstError } from '@/lib/utils'
import {
  PRODUCT_DESCRIPTION_MAX,
  PRODUCT_NAME_MAX,
  productFieldsSchema,
  type ProductImageInput,
} from '@/lib/validation/product'

interface ExistingFormImage {
  key: string
  kind: 'existing'
  previewUrl: string
  srcSet?: string
  input: ProductImageInput
}

interface NewFormImage {
  key: string
  kind: 'new'
  previewUrl: string
  processed: ProcessedImage
}

type FormImage = ExistingFormImage | NewFormImage

interface ProductFormProps {
  mode: 'create' | 'update'
  userId: string
  productId?: string
  initial?: {
    name: string
    category: MarketplaceCategory
    price: number
    description: string
    inStock: boolean
    images: ProductImage[]
  }
}

function toExistingFormImage(image: ProductImage): ExistingFormImage {
  const urls = responsiveImage(image)
  return {
    key: image.id,
    kind: 'existing',
    previewUrl: urls?.md ?? '',
    srcSet: urls?.srcSet,
    input: {
      pathSm: image.pathSm,
      pathMd: image.pathMd,
      pathLg: image.pathLg,
      width: image.width,
      height: image.height,
    },
  }
}

function focusFirstError(errors: ProductFieldErrors) {
  const order: Array<[keyof ProductFieldErrors, string]> = [
    ['name', 'product-name'],
    ['category', 'product-category'],
    ['price', 'product-price'],
    ['description', 'product-desc'],
    ['images', 'product-images-error'],
  ]
  const first = order.find(([key]) => errors[key])
  if (!first) return
  window.setTimeout(() => document.getElementById(first[1])?.focus(), 0)
}

export function ProductForm({ mode, userId, productId, initial }: ProductFormProps) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlsRef = useRef<Set<string>>(new Set())

  const [name, setName] = useState(initial?.name ?? '')
  const [category, setCategory] = useState<MarketplaceCategory | ''>(initial?.category ?? '')
  const [price, setPrice] = useState(initial ? formatPriceInput(String(initial.price)) : '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [inStock, setInStock] = useState(initial?.inStock ?? true)
  const [images, setImages] = useState<FormImage[]>(() => (initial?.images ?? []).map(toExistingFormImage))

  const [errors, setErrors] = useState<ProductFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [processing, setProcessing] = useState<{ current: number; total: number } | null>(null)
  const [saveStage, setSaveStage] = useState<'idle' | 'uploading' | 'saving'>('idle')
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null)
  const [pending, startTransition] = useTransition()

  // Revoke every local preview URL when the form closes.
  useEffect(() => {
    const urls = objectUrlsRef.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  function clearError(key: keyof ProductFieldErrors) {
    setErrors((previous) => (previous[key] ? { ...previous, [key]: undefined } : previous))
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (selected.length === 0) return

    const remaining = MAX_PRODUCT_IMAGES - images.length
    if (remaining <= 0) {
      setErrors((previous) => ({
        ...previous,
        images: `You can add up to ${MAX_PRODUCT_IMAGES} photos. Remove one first.`,
      }))
      return
    }

    const batch = selected.slice(0, remaining)
    const extraMessage =
      selected.length > remaining
        ? `Only ${remaining} more photo${remaining === 1 ? '' : 's'} could be added. Up to ${MAX_PRODUCT_IMAGES} photos per product.`
        : undefined

    setFormError(null)
    setErrors((previous) => ({ ...previous, images: extraMessage }))
    setProcessing({ current: 0, total: batch.length })

    const added: NewFormImage[] = []
    let lastError: string | undefined

    for (let index = 0; index < batch.length; index += 1) {
      setProcessing({ current: index + 1, total: batch.length })
      const file = batch[index]
      if (file) {
        try {
          const processed = await processPhoto(file)
          const previewUrl = URL.createObjectURL(processed.md.blob)
          objectUrlsRef.current.add(previewUrl)
          added.push({
            key: `new-${crypto.randomUUID()}`,
            kind: 'new',
            previewUrl,
            processed,
          })
        } catch (error) {
          lastError =
            error instanceof ImageProcessingError
              ? error.message
              : 'We could not read one of those photos. Try a JPG or PNG file.'
        }
      }
      // Let the browser paint progress between photos on slower phones.
      await new Promise((resolve) => setTimeout(resolve, 0))
    }

    if (added.length > 0) {
      setImages((previous) => [...previous, ...added].slice(0, MAX_PRODUCT_IMAGES))
    }
    setErrors((previous) => ({ ...previous, images: lastError ?? extraMessage }))
    setProcessing(null)
  }

  function removeImage(key: string) {
    const target = images.find((image) => image.key === key)
    if (target?.kind === 'new') {
      URL.revokeObjectURL(target.previewUrl)
      objectUrlsRef.current.delete(target.previewUrl)
    }
    setImages((previous) => previous.filter((image) => image.key !== key))
    clearError('images')
  }

  function moveImage(index: number, delta: -1 | 1) {
    setImages((previous) => {
      const target = index + delta
      if (target < 0 || target >= previous.length) return previous
      const next = [...previous]
      const first = next[index]
      const second = next[target]
      if (!first || !second) return previous
      next[index] = second
      next[target] = first
      return next
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || processing) return

    setFormError(null)

    const parsed = productFieldsSchema.safeParse({ name, category, price, description, inStock })
    const nextErrors: ProductFieldErrors = {}

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors
      nextErrors.name = firstError(fieldErrors.name)
      nextErrors.category = firstError(fieldErrors.category)
      nextErrors.price = firstError(fieldErrors.price)
      nextErrors.description = firstError(fieldErrors.description)
    }
    if (images.length === 0) {
      nextErrors.images = 'Add at least one photo so customers can see the product.'
    }

    if (!parsed.success || nextErrors.images) {
      setErrors(nextErrors)
      focusFirstError(nextErrors)
      return
    }

    const fields = parsed.data
    setErrors({})

    startTransition(async () => {
      const uploadedPaths: string[] = []
      let uploadsStarted = false

      try {
        const newImages = images.filter((image): image is NewFormImage => image.kind === 'new')
        const uploadedInputs = new Map<string, ProductImageInput>()

        setSaveStage('uploading')
        uploadsStarted = true
        setUploadProgress({ current: 0, total: newImages.length })

        for (let index = 0; index < newImages.length; index += 1) {
          const image = newImages[index]
          if (!image) continue
          setUploadProgress({ current: index + 1, total: newImages.length })
          const uploaded = await uploadProductImage(userId, image.processed)
          uploadedPaths.push(uploaded.pathSm, uploaded.pathMd, uploaded.pathLg)
          uploadedInputs.set(image.key, uploaded)
        }

        const imagePayload: ProductImageInput[] = []
        for (const image of images) {
          if (image.kind === 'existing') {
            imagePayload.push(image.input)
          } else {
            const uploaded = uploadedInputs.get(image.key)
            if (uploaded) imagePayload.push(uploaded)
          }
        }

        setSaveStage('saving')
        const result = await saveProductAction({
          productId: mode === 'update' ? (productId ?? null) : null,
          name: fields.name,
          category: fields.category,
          price: fields.price,
          description: fields.description,
          inStock: fields.inStock,
          images: imagePayload,
        })

        if (!result.ok) {
          if (uploadedPaths.length > 0) await removeStoragePaths(uploadedPaths)
          setSaveStage('idle')
          setUploadProgress(null)
          setErrors(result.fieldErrors ?? {})
          setFormError(result.error ?? null)
          if (result.fieldErrors) focusFirstError(result.fieldErrors)
          return
        }

        setSaveStage('idle')
        setUploadProgress(null)
        router.push('/dashboard/products?saved=1')
        router.refresh()
      } catch (error) {
        if (uploadedPaths.length > 0) await removeStoragePaths(uploadedPaths)
        setSaveStage('idle')
        setUploadProgress(null)
        console.error(
          '[product form] save failed:',
          error instanceof Error ? error.message : 'unknown error',
        )
        setFormError(
          uploadsStarted && uploadedPaths.length === 0
            ? 'We could not upload your photos. Check your connection and try again.'
            : 'We could not save this product. Check your connection and try again.',
        )
      }
    })
  }

  const cover = images[0]
  const pricePreview = parsePriceInput(price)
  const previewName = name.trim() || 'Product name'
  const busy = pending || processing !== null

  const submitLabel =
    saveStage === 'uploading' && uploadProgress && uploadProgress.total > 0
      ? `Uploading photo ${uploadProgress.current} of ${uploadProgress.total}…`
      : saveStage === 'saving'
        ? mode === 'create'
          ? 'Publishing product…'
          : 'Saving changes…'
        : mode === 'create'
          ? 'Publish product'
          : 'Save changes'

  const coverIsExisting = cover?.kind === 'existing'

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-label={mode === 'create' ? 'Add a product' : 'Edit product'}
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

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold tracking-[-0.015em]">Photos</h2>
            <span className="text-xs tabular-nums text-muted">
              {images.length}/{MAX_PRODUCT_IMAGES}
            </span>
          </div>
          <p id="product-photos-hint" className="mt-1 text-sm leading-relaxed text-muted">
            Add up to {MAX_PRODUCT_IMAGES} photos. The first one is your cover. We resize and compress each photo on
            your phone before upload, so your shop stays fast on small data.
          </p>

          <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3" aria-label="Product photos">
            {images.map((image, index) => (
              <li key={image.key}>
                <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] border border-line bg-paper-deep/70">
                  {image.previewUrl ? (
                    <img
                      src={image.previewUrl}
                      srcSet={image.kind === 'existing' ? image.srcSet : undefined}
                      sizes="(min-width: 640px) 220px, 42vw"
                      alt={`Product photo ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted/50">
                      <ImagePlus aria-hidden="true" size={24} />
                    </div>
                  )}

                  {index === 0 ? (
                    <span className="pill absolute left-2 top-2 bg-ink text-cream">Cover</span>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => removeImage(image.key)}
                    disabled={pending}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute right-1.5 top-1.5 flex h-12 w-12 items-center justify-center rounded-full bg-cream/95 text-ink shadow-sm backdrop-blur transition-colors hover:bg-cream disabled:opacity-50"
                  >
                    <X aria-hidden="true" size={18} />
                  </button>
                </div>

                <div className="mt-1 flex items-center justify-between pl-1">
                  <span className="text-xs text-muted">Photo {index + 1}</span>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => moveImage(index, -1)}
                      disabled={index === 0 || pending}
                      aria-label={`Move photo ${index + 1} earlier`}
                      className="flex h-12 w-12 items-center justify-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink disabled:opacity-25 disabled:hover:bg-transparent"
                    >
                      <ChevronLeft aria-hidden="true" size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(index, 1)}
                      disabled={index === images.length - 1 || pending}
                      aria-label={`Move photo ${index + 1} later`}
                      className="flex h-12 w-12 items-center justify-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink disabled:opacity-25 disabled:hover:bg-transparent"
                    >
                      <ChevronRight aria-hidden="true" size={18} />
                    </button>
                  </div>
                </div>
              </li>
            ))}

            {images.length < MAX_PRODUCT_IMAGES ? (
              <li>
                <button
                  id="product-add-photos"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={processing !== null || pending}
                  aria-describedby={errors.images ? 'product-images-error' : 'product-photos-hint'}
                  className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2.5 rounded-[18px] border border-dashed border-line-strong bg-cream/60 px-3 text-center text-muted transition-colors hover:border-ink hover:bg-cream hover:text-ink disabled:cursor-wait disabled:opacity-70"
                >
                  {processing ? (
                    <>
                      <Spinner className="h-5 w-5 text-ink" />
                      <span className="text-sm font-semibold leading-snug text-ink">
                        Optimising {processing.current} of {processing.total}…
                      </span>
                      <span className="text-xs">Keep this page open</span>
                    </>
                  ) : (
                    <>
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-paper text-ink">
                        <ImagePlus aria-hidden="true" size={20} />
                      </span>
                      <span className="text-sm font-semibold">Add photos</span>
                      <span className="text-xs">JPG, PNG or WebP</span>
                    </>
                  )}
                </button>
              </li>
            ) : null}
          </ul>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            multiple
            onChange={handleFiles}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
          />

          {errors.images ? (
            <p id="product-images-error" tabIndex={-1} className="field-error outline-none">
              {errors.images}
            </p>
          ) : null}
        </div>

        <div className="mt-8 space-y-5 border-t border-line pt-7">
          <div>
            <label htmlFor="product-name" className="field-label">
              Product name
            </label>
            <input
              id="product-name"
              name="name"
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                clearError('name')
              }}
              placeholder="e.g. Gold Hoop Earrings"
              autoComplete="off"
              maxLength={PRODUCT_NAME_MAX}
              required
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'product-name-error' : undefined}
              className="field-input"
            />
            {errors.name ? (
              <p id="product-name-error" className="field-error">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="product-category" className="field-label">
              Category
            </label>
            <select
              id="product-category"
              name="category"
              value={category}
              required
              onChange={(event) => {
                if (isMarketplaceCategory(event.target.value)) setCategory(event.target.value)
                clearError('category')
              }}
              aria-invalid={errors.category ? true : undefined}
              aria-describedby={errors.category ? 'product-category-error' : 'product-category-hint'}
              className="field-input"
            >
              <option value="" disabled>
                Choose a category
              </option>
              {MARKETPLACE_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            {errors.category ? (
              <p id="product-category-error" className="field-error">
                {errors.category}
              </p>
            ) : (
              <p id="product-category-hint" className="field-hint">
                This helps shoppers find your product in the marketplace.
              </p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="product-price" className="field-label">
                Price (₦)
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-medium text-muted"
                >
                  ₦
                </span>
                <input
                  id="product-price"
                  name="price"
                  type="text"
                  value={price}
                  onChange={(event) => {
                    setPrice(formatPriceInput(event.target.value))
                    clearError('price')
                  }}
                  placeholder="12,500"
                  autoComplete="off"
                  inputMode="numeric"
                  required
                  aria-invalid={errors.price ? true : undefined}
                  aria-describedby={errors.price ? 'product-price-error' : 'product-price-hint'}
                  className="field-input pl-8 tabular-nums"
                />
              </div>
              {errors.price ? (
                <p id="product-price-error" className="field-error">
                  {errors.price}
                </p>
              ) : (
                <p id="product-price-hint" className="field-hint">
                  {pricePreview !== null && pricePreview > 0
                    ? `Customers will see ${formatNaira(pricePreview)}.`
                    : 'Whole naira only, for example 12,500.'}
                </p>
              )}
            </div>

            <fieldset>
              <legend className="field-label">Availability</legend>
              <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-paper/70 p-1">
                {[
                  { label: 'In stock', value: true },
                  { label: 'Sold out', value: false },
                ].map((option) => {
                  const selected = inStock === option.value
                  return (
                    <label
                      key={option.label}
                      className={cn(
                        'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[12px] px-2 text-sm font-semibold transition-all focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink',
                        selected
                          ? 'bg-cream text-ink shadow-sm ring-1 ring-line'
                          : 'text-muted hover:text-ink',
                      )}
                    >
                      <input
                        type="radio"
                        name="inStock"
                        checked={selected}
                        onChange={() => setInStock(option.value)}
                        className="sr-only"
                      />
                      {selected ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'h-2 w-2 rounded-full',
                            option.value ? 'bg-success' : 'bg-[#a4402a]',
                          )}
                        />
                      ) : null}
                      {option.label}
                    </label>
                  )
                })}
              </div>
              <p className="field-hint">Sold out items stay visible with a clear label.</p>
            </fieldset>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="product-desc" className="field-label">
                Short description
              </label>
              <span id="product-desc-count" className="mb-2 text-xs tabular-nums text-muted">
                {description.length}/{PRODUCT_DESCRIPTION_MAX}
              </span>
            </div>
            <textarea
              id="product-desc"
              name="description"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value)
                clearError('description')
              }}
              placeholder="Lightweight gold-tone hoops that go with everything. About 5 cm wide."
              rows={4}
              maxLength={PRODUCT_DESCRIPTION_MAX}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={
                errors.description
                  ? 'product-desc-error'
                  : 'product-desc-hint product-desc-count'
              }
              className="field-input"
            />
            {errors.description ? (
              <p id="product-desc-error" className="field-error">
                {errors.description}
              </p>
            ) : (
              <p id="product-desc-hint" className="field-hint">
                Keep it short: material, size, or what makes it special.
              </p>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-7 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/dashboard/products" className="btn btn-outline w-full sm:w-auto" aria-disabled={pending}>
            Cancel
          </Link>
          <button type="submit" disabled={busy} className="btn btn-primary w-full sm:w-auto sm:min-w-[190px]">
            {busy ? (
              <>
                <Spinner />
                {processing ? `Optimising ${processing.current} of ${processing.total}…` : submitLabel}
              </>
            ) : (
              submitLabel
            )}
          </button>
        </div>
      </form>

      <aside className="lg:sticky lg:top-8" aria-label="Customer view preview">
        <div className="mb-3 flex items-center justify-between px-1">
          <p className="eyebrow text-muted">Customer view</p>
          <span className="pill bg-ink text-cream">Live</span>
        </div>

        <div className="card overflow-hidden p-3">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-paper-deep/70">
            {cover?.previewUrl ? (
              <img
                src={cover.previewUrl}
                srcSet={coverIsExisting ? cover.srcSet : undefined}
                sizes="340px"
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-muted/60">
                <ImagePlus aria-hidden="true" size={26} />
                <span className="text-xs font-medium">Your cover photo</span>
              </div>
            )}
            {!inStock ? <span className="pill absolute left-3 top-3 bg-ink text-cream">Sold out</span> : null}
          </div>

          <div className="px-2 pb-2 pt-4">
            <p className="break-words text-xl font-semibold leading-tight tracking-[-0.035em]">{previewName}</p>
            <p className="mt-1.5 text-base font-semibold tabular-nums">
              {pricePreview !== null && pricePreview > 0 ? formatNaira(pricePreview) : '₦—'}
            </p>
            {description.trim() ? (
              <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-muted">
                {description.trim()}
              </p>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-muted/70">
                A short description helps customers decide.
              </p>
            )}
            <div className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-cream">
              <MessageCircle aria-hidden="true" size={16} />
              Ask on WhatsApp
            </div>
          </div>
        </div>

        <p className="mt-3 px-1 text-xs leading-relaxed text-muted">
          On the real product page, the WhatsApp button opens a chat that names this exact product.
        </p>
      </aside>
    </div>
  )
}
