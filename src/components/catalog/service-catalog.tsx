'use client'

import { Clock, Plus } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { StaffAvatar } from '@/components/catalog/staff-card'
import { buttonClass } from '@/components/ui/button'
import { OwnMoney } from '@/components/ui/own-money'
import { Photo } from '@/components/ui/photo'
import { formatDuration } from '@/lib/datetime'
import { cn } from '@/lib/cn'
import type { PublicCatalog } from '@/server/queries/public'

export function ServiceCatalog({ catalog }: { catalog: PublicCatalog }) {
  const params = useSearchParams()
  const router = useRouter()
  const requested = params.get('category')
  const active = catalog.categories.some((c) => c.slug === requested) ? requested : null
  const addonById = new Map(catalog.addons.map((a) => [a.id, a]))
  const staffById = new Map(catalog.staff.map((s) => [s.id, s]))
  const visible = catalog.categories.filter((c) => !active || c.slug === active)

  const select = (slug: string | null) =>
    router.replace(slug ? `/services?category=${slug}` : '/services', { scroll: false })

  return (
    <div>
      <div className="sticky top-[4.5rem] z-20 -mx-4 border-b border-line bg-ivory/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0">
        <div role="tablist" aria-label="Үйлчилгээний ангилал" className="no-scrollbar flex gap-2 overflow-x-auto">
          {[{ slug: null, name: 'Бүгд' }, ...catalog.categories].map((c) => (
            <button
              key={c.slug ?? 'all'}
              type="button"
              role="tab"
              aria-selected={active === c.slug}
              onClick={() => select(c.slug)}
              className={cn(
                'shrink-0 rounded-full border px-4 py-2 text-sm transition-colors',
                active === c.slug
                  ? 'border-cocoa-800 bg-cocoa-800 text-ivory'
                  : 'border-line-strong text-ink-2 hover:border-cocoa-600',
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {visible.map((category) => (
        <section key={category.id} aria-labelledby={`cat-${category.slug}`} className="py-12 first:pt-10">
          <div className="max-w-2xl">
            <h2 id={`cat-${category.slug}`} className="display text-4xl text-cocoa-900">
              {category.name}
            </h2>
            <p className="mt-2 text-ink-3">{category.description}</p>
          </div>
          <ul className="mt-8 grid gap-6 lg:grid-cols-2">
            {catalog.services
              .filter((s) => s.categoryId === category.id)
              .map((s) => (
                <li key={s.id} className="surface flex flex-col overflow-hidden sm:flex-row">
                  <div className="relative shrink-0 bg-sand max-sm:hidden sm:w-44">
                    {s.imageUrl ? (
                      <Photo
                        src={s.imageUrl}
                        alt={s.imageAlt ?? s.name}
                        fill
                        loading="lazy"
                        sizes="(min-width: 640px) 176px, 100vw"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start gap-4">
                      {s.imageUrl ? (
                        <span className="relative size-20 shrink-0 overflow-hidden rounded-xs bg-sand sm:hidden">
                          <Photo src={s.imageUrl} alt="" fill loading="lazy" sizes="80px" className="object-cover" />
                        </span>
                      ) : null}
                      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                        <div>
                          <h3 className="font-display text-[1.55rem] leading-tight text-cocoa-900">{s.name}</h3>
                          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-3">
                            <Clock className="size-4" aria-hidden /> {formatDuration(s.durationMinutes)}
                          </p>
                        </div>
                        <OwnMoney
                          id={s.id}
                          amount={s.price}
                          normal={s.normalPrice}
                          from={s.priceType === 'from'}
                          className="self-start text-lg font-medium text-cocoa-900 sm:pt-1"
                        />
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-2 text-base leading-relaxed text-ink-2 sm:line-clamp-none">
                      {s.description}
                    </p>
                    {s.addonIds.length ? (
                      <details className="group/add mt-2">
                        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium text-cocoa-700">
                          <Plus className="size-4 transition-transform group-open/add:rotate-45" aria-hidden />
                          Нэмэлт сонголт ({s.addonIds.length})
                        </summary>
                        <ul className="space-y-1.5 pb-1 text-sm">
                          {s.addonIds.map((id) => {
                            const a = addonById.get(id)!
                            return (
                              <li key={id} className="flex items-baseline gap-2 text-ink-2">
                                <Plus className="size-3 shrink-0 text-blush-500" aria-hidden />
                                <span>{a.name}</span>
                                <span className="leader" aria-hidden />
                                <span className="shrink-0 text-xs text-ink-3">
                                  +{formatDuration(a.durationMinutes)}
                                </span>
                                <span className="tabular shrink-0">
                                  +<OwnMoney id={a.id} amount={a.price} from={a.priceType === 'from'} />
                                </span>
                              </li>
                            )
                          })}
                        </ul>
                      </details>
                    ) : null}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                          {s.staffIds.slice(0, 4).map((id) => {
                            const st = staffById.get(id)
                            return st ? <StaffAvatar key={id} staff={st} size={30} /> : null
                          })}
                        </div>
                        <span className="text-xs text-ink-3">
                          {s.staffIds
                            .map((id) => staffById.get(id)?.displayName)
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </div>
                      {s.onlineBookable ? (
                        <Link
                          href={`/book?service=${s.slug}`}
                          className={buttonClass('primary', 'md', 'max-sm:w-full')}
                        >
                          Захиалах
                        </Link>
                      ) : (
                        <span className="text-xs text-ink-3">Утсаар захиална</span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
