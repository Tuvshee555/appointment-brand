import 'server-only'
import { and, eq } from 'drizzle-orm'
import { ServiceError } from '@/server/context'
import * as t from '@/server/db/schema'
import { isDemoMode } from '@/server/notifications'
import { publicContext, userAgent, visitorHash } from '@/server/request'
import { enforceRateLimit, LIMITS } from '@/server/security/rate-limit'
import { DEMO_SPECIALIST_EMAIL, DEMO_VIEWER_EMAIL } from '@/server/seed/base'
import { createSession, getSessionActor } from './session'

/**
 * Opens the sample admin: a 60-minute session of a role that can look at everything but really
 * change only the visitor's own bookings. Refused anywhere but the sample salon in demo mode.
 */
export async function enterDemo(view: 'owner' | 'specialist') {
  if (!isDemoMode()) throw new ServiceError('demo_disabled', 'Жишээ админ энэ орчинд идэвхгүй.')
  const ctx = await publicContext()
  const [salon] = await ctx.db.select({ isDemo: t.salons.isDemo }).from(t.salons).where(eq(t.salons.id, ctx.salonId))
  if (!salon?.isDemo) throw new ServiceError('demo_disabled', 'Жишээ админ зөвхөн жишээ салонд ажиллана.')
  const visitor = await visitorHash({ create: true })
  const email = view === 'owner' ? DEMO_VIEWER_EMAIL : DEMO_SPECIALIST_EMAIL
  const current = await getSessionActor()
  // A signed-in member of staff keeps their session; a visitor who comes back keeps theirs.
  if (current && (!current.isDemo || (current.email === email && current.demoVisitorHash === visitor))) return
  await enforceRateLimit(ctx.db, LIMITS.demoSession, ctx.ipHash)
  const [user] = await ctx.db
    .select({ id: t.adminUsers.id })
    .from(t.adminUsers)
    .where(and(eq(t.adminUsers.email, email), eq(t.adminUsers.salonId, ctx.salonId)))
  if (!user) throw new ServiceError('demo_missing', 'Жишээ админы хэрэглэгч олдсонгүй.')
  await createSession(user.id, {
    userAgent: await userAgent(),
    ipHash: ctx.ipHash ?? null,
    demo: { visitorHash: visitor },
  })
}
