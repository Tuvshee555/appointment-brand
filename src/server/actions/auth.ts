'use server'

import { and, eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { password } from '@/lib/validation/common'
import { DUMMY_PASSWORD_HASH, verifyPassword } from '@/server/auth/password'
import { createSession, destroySession } from '@/server/auth/session'
import { ServiceError } from '@/server/context'
import * as t from '@/server/db/schema'
import { enterDemo } from '@/server/auth/demo'
import { publicContext, userAgent } from '@/server/request'
import { enforceRateLimit, LIMITS } from '@/server/security/rate-limit'
import { toFailure, type ActionResult } from './result'

const loginSchema = z.object({
  email: z.string({ error: 'И-мэйлээ оруулна уу.' }).trim().toLowerCase().max(254),
  password,
})

export async function loginAction(input: unknown): Promise<ActionResult<null>> {
  try {
    const { email, password: pass } = loginSchema.parse(input)
    const ctx = await publicContext()
    await enforceRateLimit(ctx.db, LIMITS.login, ctx.ipHash)
    const [user] = await ctx.db
      .select()
      .from(t.adminUsers)
      .where(and(eq(t.adminUsers.email, email), eq(t.adminUsers.salonId, ctx.salonId), eq(t.adminUsers.isActive, true)))
    // Constant-time path for unknown accounts and passwordless (demo) accounts.
    const ok = await verifyPassword(pass, user?.passwordHash ?? DUMMY_PASSWORD_HASH)
    if (!user || !user.passwordHash || !ok) throw new ServiceError('invalid_login', 'И-мэйл эсвэл нууц үг буруу байна.')
    await createSession(user.id, { userAgent: await userAgent(), ipHash: ctx.ipHash ?? null })
  } catch (err) {
    return toFailure(err)
  }
  redirect('/admin')
}

/** Public portfolio demo: a read-only, 60-minute session on the fictional salon. */
export async function startDemoAction(input: unknown): Promise<ActionResult<null>> {
  try {
    const { view } = z.object({ view: z.enum(['owner', 'specialist']) }).parse(input)
    await enterDemo(view)
  } catch (err) {
    return toFailure(err)
  }
  redirect('/admin')
}

export async function logoutAction() {
  await destroySession()
  redirect('/admin/login')
}
