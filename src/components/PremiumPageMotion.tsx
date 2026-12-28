'use client'

import { useEffect } from 'react'

export function PremiumPageMotion() {
  useEffect(() => {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        'main section, main article, main .card, main [role="tabpanel"], [role="dialog"]',
      ),
    )
    if (candidates.length === 0) return

    document.documentElement.classList.add('premium-motion-ready')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const element = entry.target as HTMLElement
          element.classList.add('premium-is-visible')
          observer.unobserve(element)
        })
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )

    candidates.forEach((element, index) => {
      element.classList.add('premium-reveal')
      element.style.setProperty('--premium-delay', `${Math.min(index * 55, 275)}ms`)
      observer.observe(element)
    })

    return () => {
      observer.disconnect()
      document.documentElement.classList.remove('premium-motion-ready')
    }
  }, [])

  return null
}
