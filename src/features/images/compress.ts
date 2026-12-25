// Browser-only image preparation. Photos are decoded, resized, re-encoded and
// stripped of EXIF metadata before they leave the phone. This keeps uploads small
// on slow networks and removes location data from vendor photos.

export type ImageExtension = 'webp' | 'jpg'
export type ImageMime = 'image/webp' | 'image/jpeg'

export interface SizeVariant {
  blob: Blob
  width: number
  height: number
}

export interface ProcessedImage {
  /** Largest variant size; stored with the product so the browser reserves space. */
  width: number
  height: number
  ext: ImageExtension
  sm: SizeVariant
  md: SizeVariant
  lg: SizeVariant
}

export interface ProcessedLogo {
  blob: Blob
  ext: ImageExtension
  width: number
  height: number
  mime: ImageMime
}

export const MAX_PHOTO_BYTES = 12 * 1024 * 1024
export const MAX_LOGO_BYTES = 8 * 1024 * 1024
export const MAX_PRODUCT_IMAGES = 6
export const VARIANT_CAPS = [480, 960, 1600] as const
const LOGO_SIZE = 320
const MAX_ENCODED_BYTES = 1_900_000

export class ImageProcessingError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ImageProcessingError'
  }
}

function validateFile(file: File, maxBytes: number): void {
  const looksLikeImage =
    file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif)$/i.test(file.name)
  if (!looksLikeImage) {
    throw new ImageProcessingError('That file is not a photo. Choose a JPG, PNG or WebP image.')
  }
  if (file.size === 0) {
    throw new ImageProcessingError('That photo is empty. Choose another one.')
  }
  if (file.size > maxBytes) {
    const limitMb = Math.round(maxBytes / (1024 * 1024))
    throw new ImageProcessingError(`That photo is too large. Choose one under ${limitMb} MB.`)
  }
}

interface DecodedImage {
  source: CanvasImageSource
  width: number
  height: number
  close: () => void
}

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      }
    } catch {
      // Fall through to the <img> decoder for browsers with partial createImageBitmap support.
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('decode failed'))
      image.src = objectUrl
    })
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('empty image')
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => URL.revokeObjectURL(objectUrl),
    }
  } catch {
    URL.revokeObjectURL(objectUrl)
    throw new ImageProcessingError('We could not read that photo. Try a JPG or PNG version of it.')
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: ImageMime, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mime, quality)
    } catch {
      resolve(null)
    }
  })
}

async function encodeCanvas(
  canvas: HTMLCanvasElement,
  mime: ImageMime,
  startQuality: number,
): Promise<Blob | null> {
  const qualities = [startQuality, Math.max(0.5, startQuality - 0.16), Math.max(0.42, startQuality - 0.3)]
  let last: Blob | null = null

  for (const quality of qualities) {
    const blob = await canvasToBlob(canvas, mime, quality)
    if (!blob || blob.size === 0) continue
    // Some browsers silently return PNG when WebP encoding is unavailable.
    if (mime === 'image/webp' && blob.type !== 'image/webp') return null
    last = blob
    if (blob.size <= MAX_ENCODED_BYTES) return blob
  }
  return last
}

function drawScaled(
  image: DecodedImage,
  targetWidth: number,
  targetHeight: number,
  crop?: { sx: number; sy: number; sw: number; sh: number },
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight
  const context = canvas.getContext('2d')
  if (!context) throw new ImageProcessingError('Your browser could not prepare this photo. Try another browser.')

  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  // A warm white base gives transparent PNGs a clean background if they become JPEG.
  context.fillStyle = '#fffdf8'
  context.fillRect(0, 0, targetWidth, targetHeight)

  if (crop) {
    context.drawImage(image.source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, targetWidth, targetHeight)
  } else {
    context.drawImage(image.source, 0, 0, targetWidth, targetHeight)
  }
  return canvas
}

/**
 * Produce three responsive WebP files (falling back to JPEG where WebP encoding is missing).
 * The longest edge is capped at 480, 960 and 1600 px. Small sources are never upscaled.
 */
export async function processPhoto(file: File): Promise<ProcessedImage> {
  validateFile(file, MAX_PHOTO_BYTES)
  const image = await decodeImage(file)

  try {
    const maxEdge = Math.max(image.width, image.height)
    const variants: SizeVariant[] = []
    let mime: ImageMime | null = null
    let ext: ImageExtension = 'webp'

    const qualities = [0.8, 0.8, 0.82] as const

    for (let index = 0; index < VARIANT_CAPS.length; index += 1) {
      const cap = VARIANT_CAPS[index] ?? 1600
      const scale = Math.min(1, cap / maxEdge)
      const width = Math.max(1, Math.round(image.width * scale))
      const height = Math.max(1, Math.round(image.height * scale))

      const previous = variants[index - 1]
      if (previous && previous.width === width && previous.height === height) {
        // Reuse the same Blob so the uploader stores one object and points larger sizes at it.
        variants.push({ blob: previous.blob, width, height })
        continue
      }

      const canvas = drawScaled(image, width, height)
      let blob: Blob | null = null
      let chosenMime: ImageMime | null = mime

      if (!chosenMime) {
        blob = await encodeCanvas(canvas, 'image/webp', qualities[index] ?? 0.8)
        if (blob) {
          chosenMime = 'image/webp'
          ext = 'webp'
        } else {
          blob = await encodeCanvas(canvas, 'image/jpeg', qualities[index] ?? 0.8)
          chosenMime = 'image/jpeg'
          ext = 'jpg'
        }
        mime = chosenMime
      } else {
        blob = await encodeCanvas(canvas, chosenMime, qualities[index] ?? 0.8)
        if (!blob && chosenMime === 'image/webp') {
          // Extremely rare: WebP failed mid-way. Encode this and later sizes as JPEG.
          blob = await encodeCanvas(canvas, 'image/jpeg', qualities[index] ?? 0.8)
          chosenMime = 'image/jpeg'
          if (mime === 'image/webp') {
            // Start over as JPEG so every path extension matches its bytes.
            return processAsJpeg(image)
          }
        }
      }

      if (!blob) throw new ImageProcessingError('We could not prepare that photo. Try a JPG or PNG version of it.')
      // Keep the encoder's real MIME on the blob, but normalise the extension pair.
      if (chosenMime === 'image/webp') {
        variants.push({ blob, width, height })
      } else {
        ext = 'jpg'
        variants.push({ blob, width, height })
      }

      // Yield so the progress UI can paint between large photos on low-end phones.
      await new Promise((resolve) => setTimeout(resolve, 0))
    }

    const sm = variants[0]
    const md = variants[1]
    const lg = variants[2]
    if (!sm || !md || !lg) throw new ImageProcessingError('We could not prepare that photo.')

    return { width: lg.width, height: lg.height, ext, sm, md, lg }
  } finally {
    image.close()
  }
}

async function processAsJpeg(image: DecodedImage): Promise<ProcessedImage> {
  const maxEdge = Math.max(image.width, image.height)
  const variants: SizeVariant[] = []

  for (const cap of VARIANT_CAPS) {
    const scale = Math.min(1, cap / maxEdge)
    const width = Math.max(1, Math.round(image.width * scale))
    const height = Math.max(1, Math.round(image.height * scale))
    const previous = variants[variants.length - 1]
    if (previous && previous.width === width && previous.height === height) {
      variants.push({ blob: previous.blob, width, height })
      continue
    }
    const canvas = drawScaled(image, width, height)
    const blob = await encodeCanvas(canvas, 'image/jpeg', 0.8)
    if (!blob) throw new ImageProcessingError('We could not prepare that photo. Try another one.')
    variants.push({ blob, width, height })
  }

  const sm = variants[0]
  const md = variants[1]
  const lg = variants[2]
  if (!sm || !md || !lg) throw new ImageProcessingError('We could not prepare that photo.')
  return { width: lg.width, height: lg.height, ext: 'jpg', sm, md, lg }
}

/** Centre-crop a shop logo to a 320 px square, ready for the circular avatar. */
export async function processLogo(file: File): Promise<ProcessedLogo> {
  validateFile(file, MAX_LOGO_BYTES)
  const image = await decodeImage(file)

  try {
    const side = Math.min(image.width, image.height)
    const crop = {
      sx: Math.max(0, Math.round((image.width - side) / 2)),
      sy: Math.max(0, Math.round((image.height - side) / 2)),
      sw: side,
      sh: side,
    }
    const canvas = drawScaled(image, LOGO_SIZE, LOGO_SIZE, crop)

    let blob = await encodeCanvas(canvas, 'image/webp', 0.82)
    let mime: ImageMime = 'image/webp'
    let ext: ImageExtension = 'webp'
    if (!blob) {
      blob = await encodeCanvas(canvas, 'image/jpeg', 0.84)
      mime = 'image/jpeg'
      ext = 'jpg'
    }
    if (!blob) throw new ImageProcessingError('We could not prepare that logo. Try another image.')

    return { blob, ext, width: LOGO_SIZE, height: LOGO_SIZE, mime }
  } finally {
    image.close()
  }
}
