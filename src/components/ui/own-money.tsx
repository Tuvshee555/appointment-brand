'use client'

import type { ComponentProps } from 'react'
import { Money } from '@/components/ui/money'
import { useOwnPrice } from '@/lib/own-prices'

/** A price that shows the visitor's own tried change (sample salon), marked so they know it is theirs. */
export function OwnMoney({ id, amount, ...rest }: ComponentProps<typeof Money> & { id: string }) {
  const own = useOwnPrice(id)
  if (own === undefined) return <Money amount={amount} {...rest} />
  return (
    <span className="inline-flex flex-col items-end">
      <Money amount={own} {...rest} />
      <span className="text-sm font-normal whitespace-nowrap text-blush-700">таны өөрчилсөн үнэ</span>
    </span>
  )
}
