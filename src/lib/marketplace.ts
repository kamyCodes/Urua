export const MARKETPLACE_CATEGORY_VALUES = [
  'fashion-accessories',
  'beauty-personal-care',
  'home-living',
  'food-drinks',
  'art-crafts',
  'electronics',
  'kids-baby',
  'other',
] as const

export const MARKETPLACE_CATEGORIES = [
  { value: MARKETPLACE_CATEGORY_VALUES[0], label: 'Fashion & accessories' },
  { value: MARKETPLACE_CATEGORY_VALUES[1], label: 'Beauty & personal care' },
  { value: MARKETPLACE_CATEGORY_VALUES[2], label: 'Home & living' },
  { value: MARKETPLACE_CATEGORY_VALUES[3], label: 'Food & drinks' },
  { value: MARKETPLACE_CATEGORY_VALUES[4], label: 'Art & crafts' },
  { value: MARKETPLACE_CATEGORY_VALUES[5], label: 'Electronics' },
  { value: MARKETPLACE_CATEGORY_VALUES[6], label: 'Kids & baby' },
  { value: MARKETPLACE_CATEGORY_VALUES[7], label: 'Other' },
] as const

export type MarketplaceCategory = (typeof MARKETPLACE_CATEGORIES)[number]['value']

export function isMarketplaceCategory(value: string): value is MarketplaceCategory {
  return MARKETPLACE_CATEGORY_VALUES.some((category) => category === value)
}

export function marketplaceCategoryLabel(category: string): string {
  return MARKETPLACE_CATEGORIES.find((item) => item.value === category)?.label ?? 'Other'
}
