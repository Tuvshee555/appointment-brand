import { and, eq, inArray } from 'drizzle-orm'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { AdminSidebar } from '@/components/admin/nav'
import { PORTFOLIO } from '@/lib/brand'
import { getSessionActor } from '@/server/auth/session'
import { db } from '@/server/db'
import * as t from '@/server/db/schema'
import { visibleAppointments } from '@/server/queries/visible'

export const metadata: Metadata = {
  title: { default: 'Самбар', template: '%s · Сувд самбар' },
  robots: { index: false },
}

// Every admin page authorizes itself and streams behind loading.tsx.
export const instant = false

async function Sidebar() {
  const session = await getSessionActor()
  if (!session) return null
  const [salon] = await db.select({ name: t.salons.name }).from(t.salons).where(eq(t.salons.id, session.salonId))
  const pending = await db.$count(
    t.appointments,
    and(
      eq(t.appointments.salonId, session.salonId),
      visibleAppointments(session),
      inArray(t.appointments.status, ['pending', 'awaiting_deposit']),
      session.role === 'specialist' && session.staffId ? eq(t.appointments.staffId, session.staffId) : undefined,
    ),
  )
  return (
    <AdminSidebar
      permissions={session.permissions}
      pending={pending}
      user={{ name: session.name, roleName: session.roleName, isDemo: session.isDemo }}
      salonName={salon?.name ?? 'Салон'}
    />
  )
}

async function DemoBanner() {
  const session = await getSessionActor()
  if (!session?.isDemo) return null
  const item = 'inline-flex h-11 items-center whitespace-nowrap underline underline-offset-4'
  return (
    <div className="flex h-11 items-center justify-between gap-3 border-b border-blush-200 bg-blush-50 px-4 text-[13.5px] text-blush-700 sm:justify-start sm:gap-8 sm:px-6 sm:text-[15px] lg:px-10">
      <span className="whitespace-nowrap">Жишээ админ</span>
      <Link href="/" className={item}>
        Сайт руу буцах
      </Link>
      <a href={PORTFOLIO.orderUrl} target="_blank" rel="noopener" className={`${item} font-medium`}>
        Ийм сайт хийлгэх
      </a>
    </div>
  )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-admin className="min-h-dvh bg-ivory lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <div className="bg-cocoa-900 lg:min-h-dvh">
        <Suspense fallback={<div className="h-16 lg:h-dvh" />}>
          <Sidebar />
        </Suspense>
      </div>
      <div className="min-w-0">
        <Suspense fallback={null}>
          <DemoBanner />
        </Suspense>
        <main id="main" className="px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
