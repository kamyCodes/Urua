export interface ProductFieldErrors {
  name?: string
  category?: string
  price?: string
  description?: string
  inStock?: string
  images?: string
}

export interface SaveProductResult {
  ok: boolean
  error?: string
  fieldErrors?: ProductFieldErrors
  productId?: string
}

export interface SimpleActionResult {
  ok: boolean
  error?: string
}

export type MoveDirection = 'up' | 'down'
