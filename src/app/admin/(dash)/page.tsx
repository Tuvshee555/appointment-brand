import { ArrowRight, Plus } from 'lucide-react'
import Link from 'next/link'
import { connection } from 'next/server'
import { ActionButton } from '@/components/admin/action-button'
import { RankBars, RevenueBars } from '@/components/admin/charts'
import { Card, EmptyState, PageHeader, StatCard } from '@/components/admin/ui'
import { StaffAvatar } from '@/components/catalog/staff-card'
import { buttonClass } from '@/components/ui/button'
import { StatusBadge } from '@/components/ui/badge'
import {
  addDays,
  dateKeyOf,
  formatDateKey,
  formatDateTime,
  formatDuration,
  formatShortDate,
  formatTime,
  formatTimeRange,
  WEEKDAYS_MN,
  weekdayOf,
} from '@/lib/datetime'
import { formatMoney } from '@/lib/money'
import { transitionAction } from '@/server/actions/admin-appointments'
import { requireAdminPage } from '@/server/auth/current'
import { loadDashboard } from '@/server/queries/admin-dashboard'

export const metadata = { title: 'Тойм' }

const EVENT_LABELS: Record<string, string> = {
  created: 'шинэ захиалга',
  confirmed: 'баталгаажсан',
  deposit_paid: 'урьдчилгаа төлөгдсөн',
  cancelled: 'цуцлагдсан',
  rejected: 'татгалзсан',
  rescheduled: 'цаг өөрчлөгдсөн',
  completed: 'үйлчилгээ дууссан',
  no_show: 'ирээгүй',
  hold_expired: 'урьдчилгааны хугацаа дууссан',
  payment_recorded: 'төлбөр бүртгэгдсэн',
  request_expired: 'хүсэлтийн хугацаа дууссан',
  late_payment: 'хоцорсон төлбөр',
}

const REQUESTS_SHOWN = 5

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const session = await requireAdminPage('dashboard.view')
  await connection()
  const now = new Date()
  const [data, sp] = await Promise.all([loadDashboard(session, now), searchParams])
  const scoped = session.role === 'specialist'
  // Closed today: the schedule and staff cards show the next working day.
  const closedToday = data.focusDay !== data.today
  const focusLabel =
    data.focusDay === addDays(data.today, 1)
      ? 'маргааш'
      : `${WEEKDAYS_MN[weekdayOf(data.focusDay) - 1]}, ${formatShortDate(data.focusDay)}`

  return (
    <>
      <PageHeader
        eyebrow={formatDateKey(data.today)}
        title={scoped ? 'Миний өдөр' : 'Өнөөдөр'}
        description={
          scoped
            ? 'Мастерын эрх: зөвхөн өөрийн захиалга, хуваарь харагдана.'
            : session.isDemo ? 'Тоо, захиалга нь жишээ. Таны хийсэн захиалга ч энд орж ирнэ.' : undefined
        }
        actions={
          session.permissions.includes('appointments.view') ? (
            <Link href="/admin/appointments/new" className={buttonClass('primary', 'md')}>
              <Plus className="size-4" aria-hidden /> Захиалга нэмэх
            </Link>
          ) : null
        }
      />
      {sp.denied ? (
        <p className="mb-6 rounded-xs bg-amber-50 px-4 py-3 text-sm text-amber-700">Тэр хэсгийг харах эрх танд алга.</p>
      ) : null}

      {data.own ? (
        <Link
          href={`/admin/appointments/${data.own.id}`}
          className="mb-4 block rounded-card border-2 border-cocoa-800 bg-porcelain p-5 hover:bg-white"
        >
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-lg font-semibold text-cocoa-900">Таны захиалга {data.own.reference}</span>
            <StatusBadge status={data.own.status} />
          </span>
          <span className="mt-1 block text-base text-ink-2">
            {data.own.customerName} · {data.own.services}
          </span>
          <span className="mt-0.5 block text-base text-ink-3">
            {formatDateTime(data.own.startsAt)} · {data.own.staffName} · {formatMoney(data.own.total)}
          </span>
          <span className="mt-3 inline-flex items-center gap-1.5 text-base font-medium text-cocoa-800">
            Нээх <ArrowRight className="size-4" aria-hidden />
          </span>
        </Link>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {closedToday ? (
          <StatCard label={`Захиалга, ${focusLabel}`} value={data.todayList.length} hint="Өнөөдөр салон амарна" tone="accent" />
        ) : (
          <StatCard label="Өнөөдрийн захиалга" value={data.counts.today} tone="accent" />
        )}
        <StatCard
          label="Хариу хүлээж байгаа"
          value={data.counts.pending}
          tone={data.counts.pending ? 'warning' : 'default'}
        />
        {data.revenue ? (
          <>
            <StatCard label="Өнөөдрийн орлого" value={formatMoney(data.revenue.today)} />
            <StatCard label="7 хоногийн орлого" value={formatMoney(data.revenue.week)} />
          </>
        ) : (
          <>
            <StatCard label="Ойрын 7 хоног" value={data.counts.upcoming} />
            <StatCard label="Энэ сард дууссан" value={data.counts.completedMonth} />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card
          title={closedToday ? `Цагийн хуваарь · ${focusLabel}` : 'Өнөөдрийн цагийн хуваарь'}
          action={
            <Link
              href="/admin/calendar"
              className="inline-flex items-center gap-1 text-sm text-cocoa-700 hover:text-cocoa-900"
            >
              Хуанли <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
          bodyClassName="p-0"
        >
          {closedToday ? (
            <p className="border-b border-line px-5 py-2.5 text-xs text-ink-3">
              Өнөөдөр салон амарна — дараагийн ажлын өдрийг харуулж байна.
            </p>
          ) : null}
          {data.todayList.length === 0 ? (
            <div className="p-5">
              <EmptyState title={closedToday ? 'Захиалга алга' : 'Өнөөдөр захиалга алга'} />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {data.todayList.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/admin/appointments/${a.id}`}
                    className="flex items-center gap-4 px-5 py-3 hover:bg-ivory"
                  >
                    <span className="tabular w-24 shrink-0 text-sm text-cocoa-900">
                      {formatTimeRange(a.startsAt, a.endsAt)}
                    </span>
                    <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: a.staffColor }} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{a.customerName}</span>
                      <span className="block truncate text-xs text-ink-3">
                        {a.services} · {a.staffName}
                      </span>
                    </span>
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title={`Баталгаажуулах хүсэлт (${data.pendingRequests.length})`}
          action={
            data.pendingRequests.length > REQUESTS_SHOWN ? (
              <Link
                href="/admin/appointments?tab=pending"
                className="inline-flex items-center gap-1 text-sm text-ink-2 hover:text-cocoa-900"
              >
                Бүгд <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            ) : null
          }
          bodyClassName="p-0"
        >
          {data.pendingRequests.length === 0 ? (
            <div className="p-5">
              <EmptyState title="Хүлээгдэж буй хүсэлт алга" />
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {data.pendingRequests.slice(0, REQUESTS_SHOWN).map((r) => (
                <li key={r.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/admin/appointments/${r.id}`} className="min-w-0 hover:underline">
                      <span className="block text-sm font-medium text-ink">
                        {r.customerName}
                        {r.demoVisitorHash && session.demoVisitorHash === r.demoVisitorHash ? (
                          <span className="ml-2 rounded-xs bg-sage-50 px-1.5 py-0.5 text-sm text-sage-700">
                            таны захиалга
                          </span>
                        ) : null}
                      </span>
                      <span className="block text-xs text-ink-3">
                        {formatDateTime(r.startsAt)} · {r.staffName} · {r.reference}
                      </span>
                    </Link>
                    <StatusBadge status={r.status} />
                  </div>
                  {r.status === 'pending' && session.permissions.includes('appointments.view') && !scoped ? (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <ActionButton
                        action={transitionAction.bind(null, { appointmentId: r.id, to: 'confirmed' })}
                        variant="primary"
                        okText="Баталгаажлаа."
                      >
                        Баталгаажуулах
                      </ActionButton>
                      <ActionButton
                        action={transitionAction.bind(null, {
                          appointmentId: r.id,
                          to: 'rejected',
                          note: 'Тухайн цагт боломжгүй',
                        })}
                        variant="ghost"
                        okText="Татгалзлаа."
                        confirm="Энэ хүсэлтээс татгалзах уу?"
                      >
                        Татгалзах
                      </ActionButton>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {data.revenue ? (
          <Card title="Сүүлийн 14 хоногийн орлого">
            <RevenueBars data={data.revenue.daily} />
            <p className="mt-3 text-xs text-ink-3">
              Төлбөрийн системээр баталгаажсан болон ажилтны бүртгэсэн төлбөр. Буцаасан төлбөр орохгүй.
            </p>
          </Card>
        ) : null}
        <Card title="Эрэлттэй үйлчилгээ (30 хоног)">
          {data.popular.length ? (
            <RankBars rows={data.popular.map((p) => ({ label: p.name, value: p.n }))} format={(n) => `${n} удаа`} />
          ) : (
            <EmptyState title="Мэдээлэл алга" />
          )}
        </Card>
        <Card title={closedToday ? `Мастерууд · ${focusLabel}` : 'Өнөөдрийн мастерууд'}>
          <ul className="space-y-3">
            {data.staffToday.map((s) => (
              <li key={s.id} className="flex items-center gap-3">
                <StaffAvatar staff={{ photoUrl: s.photoUrl, photoAlt: s.name, displayName: s.name }} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{s.name}</p>
                  <p className="text-xs text-ink-3">
                    {s.working
                      ? `${formatDuration(s.bookedMinutes)} захиалгатай · ${formatDuration(Math.max(0, s.shiftMinutes - s.bookedMinutes))} сул`
                      : s.salonClosed
                        ? `Салон амарна${s.salonClosed.label ? ` · ${s.salonClosed.label}` : ''}`
                        : s.timeOff?.fullDay
                          ? 'Чөлөөтэй (амралт)'
                          : 'Амралтын өдөр'}
                  </p>
                </div>
                <span
                  className={`size-2 rounded-full ${s.working ? 'bg-sage-600' : 'bg-line-strong'}`}
                  role="img"
                  aria-label={s.working ? 'ажиллаж байна' : 'ажиллахгүй'}
                />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Сүүлийн үйл явдал" className="mt-6" bodyClassName="p-0">
        <ul className="divide-y divide-line">
          {data.activity.map((a, i) => (
            <li key={i} className="flex items-start gap-4 px-5 py-3 text-sm">
              <span className="tabular w-28 shrink-0 text-xs text-ink-3">
                {dateKeyOf(a.at) === data.today ? formatTime(a.at) : formatDateTime(a.at)}
              </span>
              {a.type === 'event' ? (
                <Link href={`/admin/appointments/${a.appointmentId}`} className="min-w-0 flex-1 hover:underline">
                  <span className="font-medium text-ink">{a.reference}</span> · {a.customerName} —{' '}
                  {EVENT_LABELS[a.kind] ?? a.kind}
                  {a.actorType === 'assistant' ? ' (AI туслахаар)' : a.actorType === 'customer' ? ' (үйлчлүүлэгч)' : ''}
                </Link>
              ) : (
                <span className="min-w-0 flex-1 text-ink-2">{a.summary}</span>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
