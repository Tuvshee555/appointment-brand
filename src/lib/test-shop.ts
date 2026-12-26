// This is a sample salon that visitors try with test prices: a service costs 100–500₮ and its
// normal price stays visible beside it, crossed out. Everything the site, the admin and the
// assistant say about "this is a sample" lives here.
//
// A real salon copied from this project has no normal prices in its database (`normal_price`
// is null), so none of the test wording about prices appears.

export const TEST_PRICE_LABEL = 'Туршилтын үнэ'
/** Said once near the pay button and on the booking pages. */
export const SAMPLE_LINE = 'Энэ бол жишээ салон. Бодит цаг товлогдохгүй, хэн ч таныг хүлээхгүй.'
export const SAMPLE_PAYMENT_LINE = 'Жишээ төлбөр, мөнгө шилжихгүй'
export const TEST_PERSON_LINE =
  'Туршилтын хүний мэдээлэл бэлэн бөглөсөн. Шууд захиалаад үзээрэй, эсвэл өөрийнхөө нэрийг бичиж болно.'

/** The person already filled in, so a booking takes no typing. */
export const TEST_PERSON = { name: 'Болд (туршилт)', phone: '9900 0000' }

/**
 * Everyone who tries the salon shares this phone number, so a booking made with it is never opened
 * by "reference + phone": only the browser that made it (or its own link) may.
 */
export const TEST_PHONE = TEST_PERSON.phone.replace(/\D/g, '')

/** What every booking pays now, so each visitor sees the payment step. */
export const TEST_DEPOSIT = 100

/** The range a visitor may try a price change in (lib/own-prices.ts). */
export const OWN_PRICE_MIN = 50
export const OWN_PRICE_MAX = 500

const SERVICE_BANDS: readonly [below: number, price: number][] = [
  [50_000, 100],
  [80_000, 200],
  [130_000, 300],
]
export const testServicePrice = (normal: number) => SERVICE_BANDS.find(([below]) => normal < below)?.[1] ?? 500
export const testAddonPrice = (normal: number) => (normal < 15_000 ? 50 : 100)
