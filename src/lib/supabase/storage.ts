import type { ProductImage } from '@/lib/types'

export const STORAGE_BUCKET = 'storefronts'

/** Public URL for a stored object, e.g. "<uid>/products/<uuid>/md.webp". */
export function storagePublicUrl(path: string | null | undefined): string | null {
  if (!path) return null
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '')
  if (!base) return null
  const encodedPath = path
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  return `${base}/storage/v1/object/public/${STORAGE_BUCKET}/${encodedPath}`
}

export interface ResponsiveImage {
  sm: string
  md: string
  lg: string
  srcSet: string
}

export function responsiveImage(
  image: Pick<ProductImage, 'pathSm' | 'pathMd' | 'pathLg'>,
): ResponsiveImage | null {
  const sm = storagePublicUrl(image.pathSm)
  const md = storagePublicUrl(image.pathMd)
  const lg = storagePublicUrl(image.pathLg)
  if (!sm || !md || !lg) return null
  // Widths match the browser upload pipeline: 480 / 960 / 1600 px on the longest edge.
  const unique: Array<[string, number]> = []
  const add = (url: string, width: number) => {
    if (!unique.some(([existing]) => existing === url)) unique.push([url, width])
  }
  add(sm, 480)
  add(md, 960)
  add(lg, 1600)
  return { sm, md, lg, srcSet: unique.map(([url, width]) => `${url} ${width}w`).join(', ') }
}
