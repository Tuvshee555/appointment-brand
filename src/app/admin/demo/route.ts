import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { withBasePath } from '@/lib/base-path'
import { enterDemo } from '@/server/auth/demo'

/** Only addresses inside the admin; anything else opens the first screen. */
const safeNext = (next: string | null) => (next && /^\/admin(?:[/?][\w\-/?=&%.]*)?$/.test(next) && !next.includes('..') ? next : '/admin')

/**
 * «Админыг үзэх»: opens the sample admin at `next` with no login form, so the address can be sent
 * to anyone. Links to it are plain <a> tags: a prefetch must never open a session.
 */
export async function GET(request: NextRequest) {
  let target = safeNext(request.nextUrl.searchParams.get('next'))
  try {
    await enterDemo('owner')
  } catch (err) {
    console.error('[admin/demo]', err)
    target = '/admin/login'
  }
  redirect(withBasePath(target))
}
