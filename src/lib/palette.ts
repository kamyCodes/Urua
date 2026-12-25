import type { CSSProperties } from 'react'

// Six accents curated for white text contrast (all pairs pass WCAG AA).
// Vendors pick a mood, not a hex code, so every storefront stays legible.
export const ACCENT_KEYS = ['ink', 'palm', 'clay', 'cobalt', 'plum', 'rose'] as const
export type AccentKey = (typeof ACCENT_KEYS)[number]

export interface Accent {
  key: AccentKey
  label: string
  base: string
  soft: string
  onBase: string
}

export const ACCENTS: Record<AccentKey, Accent> = {
  ink: { key: 'ink', label: 'Ink', base: '#1d1b18', soft: '#efebe3', onBase: '#fffdf8' },
  palm: { key: 'palm', label: 'Palm', base: '#1d6a4b', soft: '#e6f1ea', onBase: '#fffdf8' },
  clay: { key: 'clay', label: 'Clay', base: '#a4402a', soft: '#f7e8e1', onBase: '#fffdf8' },
  cobalt: { key: 'cobalt', label: 'Cobalt', base: '#214fa3', soft: '#e7edf8', onBase: '#fffdf8' },
  plum: { key: 'plum', label: 'Plum', base: '#682d75', soft: '#f1e8f3', onBase: '#fffdf8' },
  rose: { key: 'rose', label: 'Rose', base: '#9b3355', soft: '#f7e8ee', onBase: '#fffdf8' },
}

export function getAccent(key: string | null | undefined): Accent {
  return ACCENTS[key as AccentKey] ?? ACCENTS.ink
}

export function accentCssVars(key: string | null | undefined): CSSProperties {
  const accent = getAccent(key)
  return {
    '--shop-accent': accent.base,
    '--shop-accent-soft': accent.soft,
    '--shop-on-accent': accent.onBase,
  } as CSSProperties
}
