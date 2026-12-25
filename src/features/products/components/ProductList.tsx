'use client'

import { ArrowDown, ArrowUp, Eye, EyeOff, Package, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { Spinner } from '@/components/Spinner'
import {
  deleteProductAction,
  moveProductAction,
  setProductStockAction,
  setProductVisibilityAction,
} from '@/features/products/actions'
import type { MoveDirection } from '@/features/products/types'
import { formatNaira } from '@/lib/format'
import { responsiveImage } from '@/lib/supabase/storage'
import type { Product } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ProductListProps {
  products: Product[]
}

/**
 * Sortable product rows. Reordering uses up/down buttons (48px targets) instead of
 * drag-and-drop, which is unreliable on low-end touch screens and keyboards.
 */
export function ProductList({ products }: ProductListProps) {
  const router = useRouter()
  const [listError, setListError] = useState<string | null>(null)
  const [moving, startMoving] = useTransition()

  function handleMove(product: Product, direction: MoveDirection) {
    if (moving) return
    setListError(null)
    startMoving(async () => {
      const result = await moveProductAction(product.id, direction)
      if (!result.ok) {
        setListError(result.error ?? 'We could not reorder your products. Try again.')
      }
      router.refresh()
    })
  }

  return (
    <div>
      <p className="mb-3 px-1 text-xs leading-relaxed text-muted">
        {products.length} {products.length === 1 ? 'product' : 'products'} · use the arrows to change the order
        customers see.
      </p>

      {listError ? (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-danger/15 bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger"
        >
          {listError}
        </div>
      ) : null}

      <ul className="space-y-3">
        {products.map((product, index) => (
          <ProductRow
            key={product.id}
            product={product}
            index={index}
            total={products.length}
            moving={moving}
            onMove={handleMove}
          />
        ))}
      </ul>
    </div>
  )
}

interface ProductRowProps {
  product: Product
  index: number
  total: number
  moving: boolean
  onMove: (product: Product, direction: MoveDirection) => void
}

function ProductRow({ product, index, total, moving, onMove }: ProductRowProps) {
  const router = useRouter()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [inStock, setInStock] = useState(product.inStock)
  const [visible, setVisible] = useState(product.isVisible)
  const [rowError, setRowError] = useState<string | null>(null)
  const [rowPending, startRow] = useTransition()
  const [deleting, startDeleting] = useTransition()
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Keep local switch state in step when the server sends fresh props.
  useEffect(() => {
    setInStock(product.inStock)
    setVisible(product.isVisible)
  }, [product.inStock, product.isVisible])

  const image = product.images[0] ? responsiveImage(product.images[0]) : null

  function toggleStock() {
    const next = !inStock
    setInStock(next)
    setRowError(null)
    startRow(async () => {
      const result = await setProductStockAction(product.id, next)
      if (!result.ok) {
        setInStock(!next)
        setRowError(result.error ?? 'We could not update availability. Try again.')
        return
      }
      router.refresh()
    })
  }

  function toggleVisibility() {
    const next = !visible
    setVisible(next)
    setRowError(null)
    startRow(async () => {
      const result = await setProductVisibilityAction(product.id, next)
      if (!result.ok) {
        setVisible(!next)
        setRowError(result.error ?? 'We could not update visibility. Try again.')
        return
      }
      router.refresh()
    })
  }

  function openDeleteDialog() {
    setDeleteError(null)
    dialogRef.current?.showModal()
  }

  function confirmDelete() {
    setDeleteError(null)
    startDeleting(async () => {
      const result = await deleteProductAction(product.id)
      if (!result.ok) {
        setDeleteError(result.error ?? 'We could not delete that product. Try again.')
        return
      }
      dialogRef.current?.close()
      router.refresh()
    })
  }

  const busy = rowPending || deleting

  return (
    <li className="card p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-paper-deep/70 sm:h-28 sm:w-24">
          {image ? (
            <img
              src={image.sm}
              srcSet={image.srcSet}
              sizes="96px"
              alt=""
              loading="lazy"
              decoding="async"
              className={cn('h-full w-full object-cover', !visible && 'opacity-55')}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted/50">
              <Package aria-hidden="true" size={22} />
            </div>
          )}
          {!inStock ? (
            <span className="pill absolute bottom-1.5 left-1.5 bg-ink/90 text-[10px] text-cream">Sold out</span>
          ) : null}
          {!visible ? (
            <span className="pill absolute left-1.5 top-1.5 bg-cream/95 text-[10px] text-ink">Hidden</span>
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold tracking-[-0.02em] sm:text-lg">{product.name}</h3>
              <p className="mt-1 text-sm font-semibold tabular-nums text-ink/80">{formatNaira(product.priceNaira)}</p>
            </div>
            <Link
              href={`/dashboard/products/${product.id}`}
              className="btn btn-outline shrink-0 px-4 text-sm"
              aria-label={`Edit ${product.name}`}
            >
              Edit
            </Link>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={inStock}
              aria-label={`${product.name} is in stock`}
              onClick={toggleStock}
              disabled={busy}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-cream px-3.5 text-xs font-semibold transition-colors hover:border-line-strong disabled:opacity-60"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
                  inStock ? 'bg-success' : 'bg-[#a4402a]',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 rounded-full bg-cream shadow-sm transition-transform',
                    inStock ? 'translate-x-[18px]' : 'translate-x-0.5',
                  )}
                />
              </span>
              {inStock ? 'In stock' : 'Sold out'}
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={visible}
              aria-label={`${product.name} is visible in your shop`}
              onClick={toggleVisibility}
              disabled={busy}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-cream px-3.5 text-xs font-semibold transition-colors hover:border-line-strong disabled:opacity-60"
            >
              <span
                aria-hidden="true"
                className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
                style={{ backgroundColor: visible ? 'var(--color-ink)' : 'var(--color-line-strong)' }}
              >
                <span
                  className={cn(
                    'inline-block h-4 w-4 rounded-full bg-cream shadow-sm transition-transform',
                    visible ? 'translate-x-[18px]' : 'translate-x-0.5',
                  )}
                />
              </span>
              {visible ? (
                <Eye aria-hidden="true" size={14} />
              ) : (
                <EyeOff aria-hidden="true" size={14} />
              )}
              {visible ? 'Visible' : 'Hidden'}
            </button>

            <div className="ml-auto flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onMove(product, 'up')}
                disabled={index === 0 || moving || busy}
                aria-label={`Move ${product.name} up`}
                className="flex h-12 w-12 items-center justify-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink disabled:opacity-25 disabled:hover:bg-transparent"
              >
                <ArrowUp aria-hidden="true" size={17} />
              </button>
              <button
                type="button"
                onClick={() => onMove(product, 'down')}
                disabled={index === total - 1 || moving || busy}
                aria-label={`Move ${product.name} down`}
                className="flex h-12 w-12 items-center justify-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink disabled:opacity-25 disabled:hover:bg-transparent"
              >
                <ArrowDown aria-hidden="true" size={17} />
              </button>
              <button
                type="button"
                onClick={openDeleteDialog}
                disabled={busy}
                aria-label={`Delete ${product.name}`}
                className="flex h-12 w-12 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-40"
              >
                <Trash2 aria-hidden="true" size={17} />
              </button>
            </div>
          </div>

          {rowError ? (
            <p role="alert" className="field-error">
              {rowError}
            </p>
          ) : null}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={`delete-title-${product.id}`}
        onCancel={(event) => {
          if (deleting) event.preventDefault()
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[28px] border border-line bg-cream p-0 text-ink shadow-float"
      >
        <div className="p-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-danger-soft text-danger">
            <Trash2 aria-hidden="true" size={19} />
          </span>
          <h2
            id={`delete-title-${product.id}`}
            className="mt-4 break-words text-xl font-semibold tracking-[-0.03em]"
          >
            Delete &ldquo;{product.name}&rdquo;?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            This removes the product, its photos and its WhatsApp tap count from your shop. This cannot be undone.
          </p>
          {deleteError ? (
            <p role="alert" className="field-error">
              {deleteError}
            </p>
          ) : null}
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              disabled={deleting}
              className="btn btn-outline"
            >
              Keep product
            </button>
            <button type="button" onClick={confirmDelete} disabled={deleting} className="btn btn-danger">
              {deleting ? (
                <>
                  <Spinner />
                  Deleting…
                </>
              ) : (
                'Delete product'
              )}
            </button>
          </div>
        </div>
      </dialog>
    </li>
  )
}
