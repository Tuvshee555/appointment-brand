// What a visitor of the sample admin may see: the invented salon and the bookings they made
// themselves. Nothing another visitor typed (name, note, chat) ever reaches their screen; those
// bookings only keep their time slots taken. Staff accounts see everything.
import 'server-only'
import { eq, inArray, isNull, or, type SQL } from 'drizzle-orm'
import * as t from '@/server/db/schema'
import type { SessionActor } from '@/server/auth/session'
import { chatVisitorHash } from '@/server/request'
import { sampleChatHashes } from '@/server/seed/demo-data'

type Viewer = Pick<SessionActor, 'isDemo' | 'demoVisitorHash'>

export function visibleAppointments(viewer: Viewer): SQL | undefined {
  if (!viewer.isDemo) return undefined
  const sample = isNull(t.appointments.demoVisitorHash)
  return viewer.demoVisitorHash ? or(sample, eq(t.appointments.demoVisitorHash, viewer.demoVisitorHash)) : sample
}

export function visibleCustomers(viewer: Viewer): SQL | undefined {
  if (!viewer.isDemo) return undefined
  const sample = isNull(t.customers.demoVisitorHash)
  return viewer.demoVisitorHash ? or(sample, eq(t.customers.demoVisitorHash, viewer.demoVisitorHash)) : sample
}

/** Sample conversations and the visitor's own chat. */
export async function visibleChats(viewer: Viewer): Promise<SQL | undefined> {
  if (!viewer.isDemo) return undefined
  const own = await chatVisitorHash({ create: false })
  return inArray(t.chatSessions.visitorHash, own ? [...sampleChatHashes(), own] : sampleChatHashes())
}
