// Website chat endpoint. Anonymous, rate-limited per hashed IP; the visitor
// is identified by a random httpOnly cookie (only its hash is stored).
// POST runs one turn; GET returns the current conversation (reopening the
// widget) and new staff replies after `after`.
import { chatRequestSchema } from '@/lib/assistant/schema'
import { handleChat, loadChatHistory } from '@/server/assistant/handler'
import { ServiceError } from '@/server/context'
import { grantLookup } from '@/server/queries/customer-booking'
import { chatVisitorHash, publicContext, visitorHash } from '@/server/request'
import { enforceRateLimit, LIMITS } from '@/server/security/rate-limit'

function failure(err: unknown) {
  if (err instanceof ServiceError) {
    const status = err.code === 'rate_limited' ? 429 : err.code === 'busy' ? 409 : 400
    return Response.json({ messages: [], mode: 'rules', error: err.message }, { status })
  }
  console.error('[chat]', err instanceof Error ? `${err.name}: ${err.message}` : err)
  return Response.json({ messages: [], mode: 'rules', error: 'Алдаа гарлаа. Дахин оролдоно уу.' }, { status: 500 })
}

export async function POST(req: Request) {
  const parsed = chatRequestSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success)
    return Response.json({ messages: [], mode: 'rules', error: 'Хүсэлт буруу байна.' }, { status: 400 })
  try {
    const ctx = await publicContext()
    await enforceRateLimit(ctx.db, LIMITS.chat, ctx.ipHash)
    if ('message' in parsed.data) await enforceRateLimit(ctx.db, LIMITS.chatDaily, ctx.ipHash)
    const hash = (await chatVisitorHash({ create: true }))!
    const result = await handleChat(ctx, parsed.data, {
      channel: 'web',
      visitorHash: hash,
      demoVisitorHash: await visitorHash({ create: true }),
    })
    // Bookings the visitor created or proved in the chat open on «Миний захиалга» without the link.
    for (const reference of result.grantReferences) await grantLookup(reference)
    return Response.json({ messages: result.messages, mode: result.mode, status: result.status })
  } catch (err) {
    return failure(err)
  }
}

export async function GET(req: Request) {
  try {
    const ctx = await publicContext()
    await enforceRateLimit(ctx.db, LIMITS.availability, ctx.ipHash)
    const hash = await chatVisitorHash({ create: false })
    if (!hash) return Response.json({ messages: [], status: 'bot' })
    const after = new URL(req.url).searchParams.get('after')
    const since = after && !Number.isNaN(Date.parse(after)) ? new Date(after) : null
    const history = await loadChatHistory(ctx, { channel: 'web', visitorHash: hash, demoVisitorHash: null }, since)
    return Response.json(history ?? { messages: [], status: 'bot' })
  } catch (err) {
    return failure(err)
  }
}
