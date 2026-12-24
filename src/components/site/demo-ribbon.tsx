import { ArrowUpRight } from 'lucide-react'
import { PORTFOLIO } from '@/lib/brand'

/** One thin line: this is a sample (fictional data), and where to order a site like it. */
export function DemoRibbon() {
  return (
    <div className="no-print bg-cocoa-900 text-[0.8rem] text-ivory">
      <a
        href={PORTFOLIO.orderUrl}
        target="_blank"
        rel="noopener"
        className="container-page flex h-9 items-center justify-center gap-2 whitespace-nowrap"
      >
        <span className="text-cocoa-200">Жишээ сайт</span>
        <span className="text-cocoa-300" aria-hidden>
          ·
        </span>
        <span className="inline-flex items-center gap-1 font-medium underline decoration-cocoa-300 underline-offset-4">
          Ийм сайт хийлгэх <ArrowUpRight className="size-3.5" aria-hidden />
        </span>
      </a>
    </div>
  )
}
