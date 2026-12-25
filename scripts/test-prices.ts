// npm run db:test-prices: test prices of 50–500₮ for the sample salon in DATABASE_URL (once).
import { applyTestPrices } from '../src/server/seed/test-prices'
import { resolveSalonId } from '../src/server/services/salon'
import { loadEnv, withDb } from './lib/tasks'

withDb(loadEnv(), async (db) => console.log(await applyTestPrices(db, await resolveSalonId(db)))).catch((error) => {
  console.error(error)
  process.exit(1)
})
