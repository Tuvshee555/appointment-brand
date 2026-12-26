import { adminDemoHref } from '@/lib/admin-link'
import { PORTFOLIO } from '@/lib/brand'

const item =
  'inline-flex h-11 items-center whitespace-nowrap underline decoration-cocoa-300 underline-offset-4 hover:decoration-ivory'

/** The one sample line on every page: what this is, its admin, and how to order a site like it. */
export function DemoRibbon() {
  return (
    <div className="no-print bg-cocoa-900 text-ivory">
      <div className="container-page flex h-11 items-center justify-between gap-x-2 text-[0.8125rem] tracking-[-0.01em] min-[380px]:text-[13px] sm:justify-center sm:gap-x-8 sm:text-[15px]">
        <span className="whitespace-nowrap text-cocoa-200">Жишээ сайт</span>
        <a href={adminDemoHref()} className={item}>
          Админыг үзэх
        </a>
        <a href={PORTFOLIO.orderUrl} target="_blank" rel="noopener" className={`${item} font-medium`}>
          Ийм сайт хийлгэх
        </a>
      </div>
    </div>
  )
}
