// Real QPay payments for this sample salon, through Ursgal Digital's one door. This salon holds no
// QPay keys: it asks the door for an invoice for the booking's own deposit, shows its QR and bank
// links, and later asks the door whether that invoice was paid. While the owner keeps the door
// closed it answers {on:false}; then, and on any error or an answer slower than 6 seconds, the
// marked simulation is used instead. Server only: a browser never talks to the door.
//
// Used on the production deployment. Elsewhere (local server, tests) the door is left alone
// unless SAMPLE_PAY_URL points at a stub.
import type { ProviderCheck, ProviderInvoice } from './provider'

const DOOR_URL = 'https://www.ursgaldigital.com/api/jishee/pay'
/** This salon's id at the door. */
const SHOP = 'suvd'
const TIMEOUT_MS = 6_000
const REF = /^[a-z0-9]{8,64}$/i

/** `payments.provider` of an invoice that came through the door. */
export const DOOR_PROVIDER = 'ursgal'

function doorUrl(): string | null {
  if (process.env.SAMPLE_PAY_URL) return process.env.SAMPLE_PAY_URL.replace(/\/+$/, '')
  return process.env.VERCEL_ENV === 'production' ? DOOR_URL : null
}

async function ask(url: string, init?: RequestInit): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) })
    const data: unknown = res.ok ? await res.json() : null
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : null
  } catch (err) {
    console.warn('[pay-door]', err instanceof Error ? err.name : 'error')
    return null
  }
}

/** Bank apps have their own address schemes; anything a browser would run is refused. */
const safeLink = (link: string) => /^[a-z][a-z0-9+.-]*:/i.test(link) && !/^(?:javascript|data|vbscript|file|blob):/i.test(link)

function linksOf(value: unknown): ProviderInvoice['deeplinks'] {
  if (!Array.isArray(value)) return []
  return value.flatMap((raw: { name?: unknown; link?: unknown; logo?: unknown }) => {
    if (typeof raw?.name !== 'string' || typeof raw.link !== 'string' || !safeLink(raw.link)) return []
    const logo = typeof raw.logo === 'string' && raw.logo.startsWith('https://') ? raw.logo : null
    return [{ name: raw.name.slice(0, 60), description: null, link: raw.link.slice(0, 2_000), logo }]
  })
}

class DoorClosed extends Error {}

export class UrsgalDoor {
  constructor(private readonly url: string) {}

  /** Throws DoorClosed when the door gives no invoice, for whatever reason. */
  async createInvoice({ amount }: { amount: number }): Promise<ProviderInvoice> {
    const data = await ask(this.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ shop: SHOP, amount }) })
    const ref = data?.on === true && typeof data.ref === 'string' && REF.test(data.ref) ? data.ref : null
    // An invoice for another amount is never shown as this booking's payment.
    if (!data || !ref || (data.amount !== undefined && data.amount !== amount)) throw new DoorClosed()
    const qrImage = typeof data.qrImage === 'string' && /^[A-Za-z0-9+/=\s]+$/.test(data.qrImage) ? data.qrImage : null
    const deeplinks = linksOf(data.links)
    if (!qrImage && deeplinks.length === 0) throw new DoorClosed()
    return { providerInvoiceId: ref, qrText: typeof data.qrText === 'string' ? data.qrText : null, qrImage, shortUrl: null, deeplinks }
  }

  async checkInvoice(ref: string, amount: number): Promise<ProviderCheck> {
    const unpaid = { paid: false, paidAmount: 0, payments: [] }
    if (!REF.test(ref)) return unpaid
    const data = await ask(`${this.url}/${ref}`)
    if (data?.paid !== true || (data.amount !== undefined && Number(data.amount) < amount)) return unpaid
    return { paid: true, paidAmount: amount, payments: [{ providerPaymentId: ref, status: 'PAID', amount }] }
  }
}

/** The door, or null where this salon must not use it. */
export function getDoor(): UrsgalDoor | null {
  const url = doorUrl()
  return url ? new UrsgalDoor(url) : null
}

/** An invoice through the door, or null: then the caller shows the marked simulation. */
export async function doorInvoice(amount: number): Promise<ProviderInvoice | null> {
  const door = getDoor()
  if (!door) return null
  try {
    return await door.createInvoice({ amount })
  } catch (err) {
    if (!(err instanceof DoorClosed)) console.warn('[pay-door]', err)
    return null
  }
}
