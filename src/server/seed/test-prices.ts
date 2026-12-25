// Turns the sample salon into one people can really try: every sample service gets a test price of
// 100–500₮ and keeps its realistic price as the normal (crossed-out) price, and every booking pays
// a 100₮ deposit. Runs once per salon: a service with a normal price marks it done, so nothing the
// owner edits later in /admin is overwritten. Existing bookings keep the amounts they were made with.
import { and, eq, isNotNull } from 'drizzle-orm'
import { TEST_DEPOSIT, testAddonPrice, testServicePrice } from '@/lib/test-shop'
import type { Database } from '@/server/db/client'
import * as t from '@/server/db/schema'

export const TEST_POLICIES = {
  depositPolicy: `Туршилт тул захиалга бүрд ${TEST_DEPOSIT}₮ урьдчилгаа төлнө. QPay-ээр 20 минутын дотор төлөхөд цаг баталгаажна. Туршилтын төлбөр буцаагдахгүй.`,
  cancellationPolicy:
    'Цагаа эхлэхээс 12 цагийн өмнө хүртэл өөрөө өөрчилж, цуцална. Туршилтын 100₮ буцаагдахгүй. 15 минутаас дээш хоцорвол үйлчилгээг богиносгох эсвэл өөр цаг санал болгож болно.',
}

export async function applyTestPrices(db: Database, salonId: string): Promise<string> {
  return db.transaction(async (tx) => {
    const [salon] = await tx.select({ isDemo: t.salons.isDemo }).from(t.salons).where(eq(t.salons.id, salonId))
    if (!salon?.isDemo) return 'Test prices: not a sample salon, nothing changed.'
    const [done] = await tx
      .select({ id: t.services.id })
      .from(t.services)
      .where(and(eq(t.services.salonId, salonId), isNotNull(t.services.normalPrice)))
      .limit(1)
    if (done) return 'Test prices: already applied.'
    const services = await tx.select().from(t.services).where(eq(t.services.salonId, salonId))
    for (const s of services) {
      await tx
        .update(t.services)
        .set({ normalPrice: s.price, price: testServicePrice(s.price), priceType: 'fixed' })
        .where(eq(t.services.id, s.id))
    }
    const addons = await tx.select().from(t.serviceAddons).where(eq(t.serviceAddons.salonId, salonId))
    for (const a of addons) {
      await tx
        .update(t.serviceAddons)
        .set({ normalPrice: a.price, price: testAddonPrice(a.price), priceType: 'fixed' })
        .where(eq(t.serviceAddons.id, a.id))
    }
    await tx
      .update(t.businessSettings)
      .set({ depositMode: 'fixed', depositFixedAmount: TEST_DEPOSIT, depositMinTotal: 0, ...TEST_POLICIES })
      .where(eq(t.businessSettings.salonId, salonId))
    return `Test prices: ${services.length} services, ${addons.length} add-ons.`
  })
}
