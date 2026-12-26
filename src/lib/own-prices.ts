/**
 * The sample salon: a visitor tries a price change and sees it, in their own browser only. The
 * server still checks the change and rolls it back (server/actions/admin-run.ts), so the shared
 * price list and every real booking keep the salon's own prices.
 */
import { useSyncExternalStore } from 'react'
import { OWN_PRICE_MAX, OWN_PRICE_MIN } from '@/lib/test-shop'

const KEY = 'suvd.prices'
const CHANGED = 'suvd:prices'

export function parseOwnPrices(raw: string | null): Record<string, number> {
  try {
    const data: unknown = JSON.parse(raw ?? '{}')
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    return Object.fromEntries(
      Object.entries(data).filter(
        (e): e is [string, number] => Number.isInteger(e[1]) && e[1] >= OWN_PRICE_MIN && e[1] <= OWN_PRICE_MAX,
      ),
    )
  } catch {
    return {}
  }
}

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return null
  }
}

/** Remembers the price here. False: outside the sample range, or the browser keeps nothing. */
export function saveOwnPrice(id: string, price: number): boolean {
  if (!Number.isInteger(price) || price < OWN_PRICE_MIN || price > OWN_PRICE_MAX) return false
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...parseOwnPrices(read()), [id]: price }))
    window.dispatchEvent(new Event(CHANGED))
    return true
  } catch {
    return false
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(CHANGED, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(CHANGED, onChange)
  }
}

/** The price this visitor gave the item, if any. */
export function useOwnPrice(id: string): number | undefined {
  const raw = useSyncExternalStore(subscribe, read, () => null)
  return parseOwnPrices(raw)[id]
}
