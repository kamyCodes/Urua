export type DraftAccent = 'ink' | 'palm' | 'clay' | 'cobalt' | 'plum' | 'rose'

export interface OnboardingDraft {
  name: string
  slug: string
  bio: string
  serviceArea: string
  deliveryInfo: string
  publicContactEmail: string
  whatsapp: string
  accent: DraftAccent
  logo: Blob | null
  logoName: string
  productName: string
  productDescription: string
  productCategory: string
  productPrice: number
  productImage: Blob | null
  productImageName: string
  uploadedLogoPath: string | null
  uploadedProductImages: Array<{
    pathSm: string
    pathMd: string
    pathLg: string
    width: number
    height: number
  }> | null
  storefrontSaved: boolean
  storefrontSlug: string
  productId: string | null
}

const DB_NAME = 'urua-onboarding'
const STORE_NAME = 'drafts'
const DRAFT_KEY = 'vendor-draft'

export const EMPTY_ONBOARDING_DRAFT: OnboardingDraft = {
  name: '',
  slug: '',
  bio: '',
  serviceArea: '',
  deliveryInfo: '',
  publicContactEmail: '',
  whatsapp: '',
  accent: 'ink',
  logo: null,
  logoName: '',
  productName: '',
  productDescription: '',
  productCategory: 'other',
  productPrice: 0,
  productImage: null,
  productImageName: '',
  uploadedLogoPath: null,
  uploadedProductImages: null,
  storefrontSaved: false,
  storefrontSlug: '',
  productId: null,
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'))
      return
    }
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open draft storage.'))
  })
}

export async function readOnboardingDraft(): Promise<OnboardingDraft | null> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const request = transaction.objectStore(STORE_NAME).get(DRAFT_KEY)
    request.onsuccess = () => resolve((request.result as OnboardingDraft | undefined) ?? null)
    request.onerror = () => reject(request.error ?? new Error('Could not read the saved draft.'))
    transaction.oncomplete = () => database.close()
  })
}

export async function saveOnboardingDraft(draft: OnboardingDraft): Promise<void> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(draft, DRAFT_KEY)
    transaction.oncomplete = () => {
      database.close()
      resolve()
    }
    transaction.onerror = () => {
      database.close()
      reject(transaction.error ?? new Error('Could not save the draft.'))
    }
  })
}

export async function clearOnboardingDraft(): Promise<void> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).delete(DRAFT_KEY)
    transaction.oncomplete = () => {
      database.close()
      resolve()
    }
    transaction.onerror = () => {
      database.close()
      reject(transaction.error ?? new Error('Could not clear the completed draft.'))
    }
  })
}
