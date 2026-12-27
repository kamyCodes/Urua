'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

const POINT_COUNT = 280
const SEGMENT_DURATION = 3000
const HOLD_DURATION = 1500
const NS = 'http://www.w3.org/2000/svg'

const SHAPES = [
  [
    'M28 42V68C28 86 54 86 54 68V42V82',
    'M70 82V42V57C71 46 79 40 90 43',
    'M100 42V68C100 86 126 86 126 68V42V82',
    'M140 47C147 39 164 39 164 55V82V70C160 86 138 86 138 71C138 60 153 58 164 62',
  ],
  ['M60 56V104H86V76H114V104H140V56L150 50L138 24H62L50 50Q62.5 68 75 50Q87.5 68 100 50Q112.5 68 125 50Q137.5 68 150 50'],
  ['M60 42H82C82 8 118 8 118 42H140L148 106H52L60 42'],
  ['M70 24H130Q154 24 154 48V66Q154 90 130 90H94L66 110L70 90Q46 90 46 66V48Q46 24 70 24'],
] as const

type Point = [number, number]
interface ShapeSample { points: Point[]; breaks: Set<number> }

function clamp(value: number) { return Math.min(1, Math.max(0, value)) }
function ease(value: number) { return value * value * value * (value * (value * 6 - 15) + 10) }
function spring(value: number) {
  if (value <= 0) return 0
  if (value >= 1) return 1
  if (value < 0.5) return (Math.pow(2 * value, 2) * (7.2 * value - 2.6)) / 2
  return (Math.pow(2 * value - 2, 2) * (3.6 * (2 * value - 2) + 2.6) + 2) / 2
}
function fixed(value: number) { return value.toFixed(2) }

function sampleShape(parts: readonly string[]): ShapeSample {
  const paths = parts.map((data) => {
    const path = document.createElementNS(NS, 'path')
    path.setAttribute('d', data)
    return path
  })
  const lengths = paths.map((path) => path.getTotalLength())
  const total = lengths.reduce((sum, length) => sum + length, 0)
  const points: Point[] = []
  const breaks = new Set<number>()
  let used = 0

  paths.forEach((path, shapeIndex) => {
    const length = lengths[shapeIndex] ?? 0
    const count = shapeIndex === paths.length - 1
      ? POINT_COUNT - used
      : Math.round((POINT_COUNT * length) / total)
    for (let pointIndex = 0; pointIndex < count; pointIndex++) {
      const point = path.getPointAtLength(length * pointIndex / Math.max(1, count - 1))
      points.push([point.x, point.y])
    }
    used += count
    if (used < POINT_COUNT) breaks.add(used - 1)
  })
  return { points, breaks }
}

function MorphingMark() {
  const pathRef = useRef<SVGPathElement>(null)
  const dotRef = useRef<SVGCircleElement>(null)
  const [samples, setSamples] = useState<ShapeSample[]>([])

  useEffect(() => {
    setSamples(SHAPES.map((parts) => sampleShape(parts)))
  }, [])

  useEffect(() => {
    if (samples.length !== SHAPES.length) return

    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let start: number | undefined

    const draw = (fromIndex: number, toIndex: number, progress: number) => {
      const path = pathRef.current
      const dot = dotRef.current
      if (!path || !dot) return

      const from = samples[fromIndex] ?? samples[0]
      const to = samples[toIndex] ?? samples[0]
      if (!from || !to) return
      const points = from.points.map((point, index) => {
        const amount = spring(clamp((progress - (0.18 * index) / POINT_COUNT) / 0.82))
        const target: Point = to.points[index] ?? [point[0], point[1]]
        return [
          point[0] + (target[0] - point[0]) * amount,
          point[1] + (target[1] - point[1]) * amount,
        ] as Point
      })

      const first = points[0] ?? [0, 0]
      let data = `M${fixed(first[0])} ${fixed(first[1])}`
      for (let index = 0; index < POINT_COUNT - 1; index++) {
        const [x, y] = points[index] ?? [0, 0]
        const [nextX, nextY] = points[index + 1] ?? [x, y]
        const gap =
          (from.breaks.has(index) ? 1 - ease(progress) : 0) +
          (to.breaks.has(index) ? ease(progress) : 0)
        if (gap > 0) {
          data += `L${fixed(nextX + (x - nextX) * gap)} ${fixed(nextY + (y - nextY) * gap)}M${fixed(nextX)} ${fixed(nextY)}`
        } else {
          data += `L${fixed(nextX)} ${fixed(nextY)}`
        }
      }
      path.setAttribute('d', data)

      const leavingWord = fromIndex === 0 ? 1 - clamp(progress * 3) : 0
      const enteringWord = toIndex === 0 ? clamp((progress - 0.7) / 0.3) : 0
      dot.style.opacity = String(fromIndex === 0 && toIndex === 0 ? 1 : leavingWord + enteringWord)
    }

    const drawReduced = () => {
      const word = samples[0]
      if (!word) return
      const first = word.points[0] ?? [0, 0]
      let data = `M${fixed(first[0])} ${fixed(first[1])}`
      for (let index = 0; index < POINT_COUNT - 1; index++) {
        const next = word.points[index + 1] ?? first
        if (word.breaks.has(index)) {
          data += `M${fixed(next[0])} ${fixed(next[1])}`
        } else {
          data += `L${fixed(next[0])} ${fixed(next[1])}`
        }
      }
      pathRef.current?.setAttribute('d', data)
      if (dotRef.current) dotRef.current.style.opacity = '1'
    }

    const animate = (now: number) => {
      start ??= now
      const elapsed = (now - start) % (SEGMENT_DURATION * 4)
      const fromIndex = Math.floor(elapsed / SEGMENT_DURATION)
      const toIndex = (fromIndex + 1) % 4
      const progress = clamp(((elapsed % SEGMENT_DURATION) - HOLD_DURATION) / (SEGMENT_DURATION - HOLD_DURATION))
      draw(fromIndex, toIndex, progress)
      frame = window.requestAnimationFrame(animate)
    }

    const run = () => {
      cancelAnimationFrame(frame)
      if (media.matches) drawReduced()
      else {
        start = undefined
        frame = window.requestAnimationFrame(animate)
      }
    }

    media.addEventListener('change', run)
    run()
    return () => {
      cancelAnimationFrame(frame)
      media.removeEventListener('change', run)
    }
  }, [samples])

  return (
    <svg className="loading-morph" viewBox="10 4 180 120" aria-hidden="true">
      <path
        ref={pathRef}
        className="loading-morph__path"
        d="M28 42V68C28 86 54 86 54 68V42V82M70 82V42V57C71 46 79 40 90 43M100 42V68C100 86 126 86 126 68V42V82M140 47C147 39 164 39 164 55V82V70C160 86 138 86 138 71C138 60 153 58 164 62"
      />
      <circle ref={dotRef} className="loading-morph__dot" cx="179" cy="80" r="6" style={{ opacity: 1 }} />
    </svg>
  )
}

export function LoadingBrand({
  message,
  className,
}: {
  message: string
  className?: string
}) {
  const [showWaitMessage, setShowWaitMessage] = useState(false)

  useEffect(() => {
    const timeout = window.setTimeout(() => setShowWaitMessage(true), 8000)
    return () => window.clearTimeout(timeout)
  }, [])

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-busy="true"
      className={cn('loading-brand', className)}
    >
      <span className="sr-only">Loading Urua. Please wait.</span>
      <MorphingMark />
      {showWaitMessage ? (
        <p className="loading-brand__wait-message">{message}</p>
      ) : null}
    </div>
  )
}
