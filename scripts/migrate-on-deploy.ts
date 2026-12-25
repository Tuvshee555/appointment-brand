// Runs before `next build`. On a Vercel production build it applies pending
// migrations and the idempotent base seed (role permissions, sample assistant
// knowledge; never overwrites, no demo bookings) and, once, the sample salon's test prices, so new tables exist before the
// new code goes live. A failure fails the build and the previous deployment keeps
// serving. Everywhere else (local builds, previews) it does nothing.
import { applyTestPrices } from '../src/server/seed/test-prices'
import { runMigrations, seed, withDb } from './lib/tasks'

async function main() {
  if (process.env.VERCEL_ENV !== 'production') {
    console.log('[db] Not a production deploy — migrations skipped.')
    return
  }
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set for the production build')
  await runMigrations(url)
  console.log('[db] Migrations applied.')
  const salonId = await seed(url, { demo: false })
  if (process.env.DEMO_MODE === 'true') await withDb(url, async (db) => console.log(`[db] ${await applyTestPrices(db, salonId)}`))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
