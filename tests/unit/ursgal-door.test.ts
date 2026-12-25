// The one payment door, with fetch stubbed: this suite never reaches the real one.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { doorInvoice, getDoor } from '@/server/payments/ursgal'

const answer = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }) as Response)
beforeEach(() => void (process.env.SAMPLE_PAY_URL = 'http://door.test/pay'))
afterEach(() => {
  delete process.env.SAMPLE_PAY_URL
  vi.unstubAllGlobals()
})

describe('payment door', () => {
  it('is never used outside production without a stub address', () => {
    delete process.env.SAMPLE_PAY_URL
    expect(getDoor()).toBeNull()
  })
  it('asks for the deposit itself and keeps only safe bank links', async () => {
    const fetch = answer({ on: true, ref: 'abcdefgh12', amount: 100, qrImage: 'aGk=', links: [{ name: 'Банк', link: 'bank://pay', logo: 'https://x.mn/a.png' }, { name: 'X', link: 'javascript:alert(1)' }] })
    vi.stubGlobal('fetch', fetch)
    const invoice = await doorInvoice(100)
    expect(invoice?.providerInvoiceId).toBe('abcdefgh12')
    expect(invoice?.deeplinks).toHaveLength(1)
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://door.test/pay')
    expect(JSON.parse(String(init.body))).toEqual({ shop: 'suvd', amount: 100 })
  })
  it('gives no invoice when the door is closed, fails or answers for another amount', async () => {
    for (const body of [{ on: false }, { on: true, ref: 'abcdefgh12', amount: 500, qrImage: 'aGk=' }, null]) {
      vi.stubGlobal('fetch', answer(body))
      expect(await doorInvoice(100)).toBeNull()
    }
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))))
    expect(await doorInvoice(100)).toBeNull()
  })
  it('believes only the door about a payment', async () => {
    vi.stubGlobal('fetch', answer({ paid: true, amount: 100 }))
    expect((await getDoor()!.checkInvoice('abcdefgh12', 100)).paid).toBe(true)
    vi.stubGlobal('fetch', answer({ paid: true, amount: 50 }))
    expect((await getDoor()!.checkInvoice('abcdefgh12', 100)).paid).toBe(false)
  })
})
