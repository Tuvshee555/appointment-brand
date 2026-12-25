import { formatMoney } from '@/lib/money'
import { TEST_PRICE_LABEL } from '@/lib/test-shop'
import { cn } from '@/lib/cn'

/** "65,000₮" or "35,000₮-өөс" for "from" prices; `normal` stands crossed out beside a test price. */
export function Money({
  amount,
  from,
  normal,
  className,
}: {
  amount: number
  from?: boolean
  normal?: number | null
  className?: string
}) {
  return (
    <span className={cn('tabular whitespace-nowrap', className)}>
      {formatMoney(amount)}
      {from ? <span className="text-[0.85em] text-ink-3">-өөс</span> : null}
      {normal && normal > amount ? (
        <s className="ml-2 text-[0.88em] font-normal text-ink-3">
          <span className="sr-only">Үндсэн үнэ </span>
          {formatMoney(normal)}
        </s>
      ) : null}
    </span>
  )
}

/** «Туршилтын үнэ»: said beside a price that has a crossed-out normal price. */
export function TestPriceNote({ show, className }: { show: boolean; className?: string }) {
  return show ? <span className={cn('whitespace-nowrap text-blush-700', className)}>{TEST_PRICE_LABEL}</span> : null
}
