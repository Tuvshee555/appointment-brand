// The sample salon people try: test prices, a customer of their own, and no look at each other.
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { TEST_PERSON } from '@/lib/test-shop'
import type { SessionActor } from '@/server/auth/session'
import * as t from '@/server/db/schema'
import { ensureDepositInvoice, simulateBankPayment } from '@/server/payments/service'
import { applyTestPrices } from '@/server/seed/test-prices'
import { createBooking, transitionAppointment } from '@/server/services/booking'
import { context, freshDatabase, h, serviceId, type TestDb } from './db'

const NOW = new Date('2026-11-03T00:00:00Z')
let env: TestDb
let gel: string
beforeAll(async () => {
  env = await freshDatabase()
  await applyTestPrices(env.db, env.salonId)
  gel = await serviceId(env.db, env.salonId, 'gel-polish')
})
afterAll(() => env.close())
const ctx = () => context(env.db, env.salonId, NOW)
const book = (visitor: string, name: string, start: number) =>
  createBooking(
    ctx(),
    {
      items: [{ serviceId: gel, addonIds: [] }],
      staffId: null,
      date: '2026-11-12',
      start,
      customer: { name, phone: TEST_PERSON.phone.replace(' ', ''), email: null, note: null, preferences: null },
    },
    { source: 'website', actor: 'customer', publicRules: true, isDemo: true, demoVisitorHash: visitor },
  )

describe('test prices', () => {
  it('cost 50–500₮, keep the normal price, and are set once', async () => {
    const rows = await env.db.select().from(t.services).where(eq(t.services.salonId, env.salonId))
    for (const s of rows) {
      expect(s.price).toBeGreaterThanOrEqual(100)
      expect(s.price).toBeLessThanOrEqual(500)
      expect(s.normalPrice).toBeGreaterThan(s.price)
    }
    await env.db.update(t.services).set({ price: 150 }).where(eq(t.services.id, gel))
    expect(await applyTestPrices(env.db, env.salonId)).toContain('already')
    const [own] = await env.db.select().from(t.services).where(eq(t.services.id, gel))
    expect(own.price).toBe(150)
  })
})

describe('visitors', () => {
  it('share the test phone number but never a customer record, and see only their own booking', async () => {
    const a = await book('visitor-a', 'Нэгдүгээр зочин', h(10))
    const b = await book('visitor-b', TEST_PERSON.name, h(14))
    const names = await env.db.select({ name: t.customers.name, visitor: t.customers.demoVisitorHash }).from(t.customers)
    expect(names).toContainEqual({ name: 'Нэгдүгээр зочин', visitor: 'visitor-a' })
    expect(names).toContainEqual({ name: TEST_PERSON.name, visitor: 'visitor-b' })

    process.env.DATABASE_URL = env.url
    const { listAppointments, loadAppointmentDetail } = await import('@/server/queries/admin-appointments')
    const { listCustomers } = await import('@/server/queries/admin-customers')
    const session = { salonId: env.salonId, role: 'demo_viewer', permissions: [], isDemo: true, demoVisitorHash: 'visitor-b' } as unknown as SessionActor
    const list = await listAppointments(session, { tab: 'all', staffId: null, q: null, from: null, to: null, page: 1, now: NOW })
    expect(list.rows.map((r) => r.id)).toEqual([b.appointmentId])
    expect(await loadAppointmentDetail(session, a.appointmentId)).toBeNull()
    expect((await listCustomers(session, { q: null, filter: 'all', page: 1 })).rows.map((r) => r.name)).toEqual([TEST_PERSON.name])
  })

  it('pay a 100₮ deposit that confirms the booking and is not given back', async () => {
    const b = await book('visitor-c', TEST_PERSON.name, h(16))
    expect(b.depositAmount).toBe(100)
    await ensureDepositInvoice(ctx(), b.depositPaymentId!)
    expect((await simulateBankPayment(ctx(), b.depositPaymentId!)).appointmentStatus).toBe('confirmed')
    const cancelled = await transitionAppointment(ctx(), b.appointmentId, 'cancelled', { actor: 'customer', reason: 'customer_request', note: null })
    expect(cancelled.depositOutcome).toBe('forfeit')
  })
})
