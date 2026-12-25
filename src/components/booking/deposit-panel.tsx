'use client'

import { Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { formatMoney } from '@/lib/money'
import { SAMPLE_LINE, SAMPLE_PAYMENT_LINE } from '@/lib/test-shop'
import { checkPaymentAction, simulatePaymentAction, startPaymentAction } from '@/server/actions/customer-booking'
import type { PaymentView } from '@/server/payments/service'

const POLL_MS = 4_000
const POLL_FOR_MS = 10 * 60_000

// The banks a QPay invoice lists for paying on a phone. In the sample, choosing one stands in
// for that bank's app confirming the payment. Plain letters, not the banks' logos.
const SAMPLE_BANKS = [
  { name: 'Хаан банк', mark: 'Х', color: '#0b6b52' },
  { name: 'Голомт банк', mark: 'Г', color: '#1f4e8c' },
  { name: 'ХХБ', mark: 'ХХ', color: '#24417a' },
  { name: 'Төрийн банк', mark: 'Т', color: '#a33a2c' },
  { name: 'Хас банк', mark: 'ХА', color: '#8a5a12' },
  { name: 'MonPay', mark: 'M', color: '#5b3a86' },
]
const bankClass =
  'flex min-h-16 items-center gap-3 rounded-xs border border-line-strong bg-white px-3 py-2 text-left text-base leading-tight font-medium text-ink transition-colors hover:border-cocoa-700 disabled:opacity-60'

function useCountdown(until: string | null) {
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    if (!until) return
    const tick = () => setLeft(Math.max(0, new Date(until).getTime() - Date.now()))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [until])
  return left
}

/** The pay step: a real QPay invoice while Ursgal's door is open, otherwise the marked sample. */
export function DepositPanel({
  reference,
  token,
  amount,
  holdExpiresAt,
}: {
  reference: string
  token: string | null
  amount: number
  holdExpiresAt: string | null
}) {
  const router = useRouter()
  const [payment, setPayment] = useState<PaymentView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [bank, setBank] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const [waiting, setWaiting] = useState(true)
  const busy = useRef(false)
  const left = useCountdown(holdExpiresAt)
  const real = payment !== null && payment.mode !== 'mock'

  const done = useCallback(
    () => router.replace(`/booking/${reference}?${new URLSearchParams({ ...(token ? { t: token } : {}), paid: '1' })}`),
    [router, reference, token],
  )

  useEffect(() => {
    let cancelled = false
    startPaymentAction({ reference, token }).then((res) => {
      if (cancelled) return
      if (res.ok) setPayment(res.data)
      else setError(res.error)
    })
    return () => {
      cancelled = true
    }
  }, [reference, token])

  // A real invoice: ask the server every 4 seconds; the browser never decides that it is paid.
  useEffect(() => {
    if (!real || !waiting) return
    const until = Date.now() + POLL_FOR_MS
    const check = async () => {
      if (busy.current || document.visibilityState !== 'visible') return
      if (Date.now() > until) return setWaiting(false)
      busy.current = true
      try {
        const res = await checkPaymentAction({ reference, token })
        if (res.ok && res.data.status === 'paid') done()
      } catch {
        // Offline for a moment: the next tick asks again.
      } finally {
        busy.current = false
      }
    }
    const timer = setInterval(check, POLL_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [real, waiting, reference, token, done])

  const goOn = () =>
    start(async () => {
      setError(null)
      const res = await simulatePaymentAction({ reference, token })
      if (res.ok && res.data.status === 'paid') done()
      else setError(res.ok ? 'Төлбөр хараахан ороогүй байна.' : res.error)
    })

  const expired = left !== null && left <= 0
  const clock = left !== null ? `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}` : null

  return (
    <section aria-labelledby="deposit-title" className="surface p-5 sm:p-8">
      <h2 id="deposit-title" className="font-display text-3xl text-cocoa-900">
        Урьдчилгаа <span className="tabular whitespace-nowrap">{formatMoney(amount)}</span>
      </h2>
      {clock && !expired ? (
        <p className="mt-1 text-base text-ink-3">
          Цаг тань <span className="tabular font-medium text-ink">{clock}</span> минут хадгалагдана.
        </p>
      ) : null}

      {!payment && !error ? (
        <div className="mt-6 grid grid-cols-2 gap-2.5" aria-hidden>
          {SAMPLE_BANKS.map((b) => (
            <span key={b.name} className="h-16 animate-pulse rounded-xs bg-sand" />
          ))}
        </div>
      ) : null}

      {payment && expired ? (
        <p className="mt-5 text-base text-rose-700">Хугацаа дууссан. Шинээр цаг сонгоод захиалаарай.</p>
      ) : null}

      {payment && !expired && !real ? (
        <div className="mt-5 space-y-4">
          <p className="rounded-xs bg-sky-50 px-4 py-3 text-base font-medium text-sky-700">{SAMPLE_PAYMENT_LINE}</p>
          <p className="text-base text-ink-2">Банкаа сонгоод төлнө үү.</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {SAMPLE_BANKS.map((b) => (
              <button
                key={b.name}
                type="button"
                disabled={pending}
                className={bankClass}
                onClick={() => {
                  setBank(b.name)
                  goOn()
                }}
              >
                <span
                  className="grid size-10 shrink-0 place-items-center rounded-xs text-[15px] text-white"
                  style={{ backgroundColor: b.color }}
                  aria-hidden
                >
                  {pending && bank === b.name ? <Loader2 className="size-5 animate-spin" /> : b.mark}
                </span>
                {b.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {payment && !expired && real ? (
        <div className="mt-5 space-y-5">
          <p className="rounded-xs bg-amber-50 px-4 py-3 text-base leading-relaxed text-amber-700">
            <strong className="font-semibold">Жинхэнэ QPay төлбөр:</strong> таны данснаас {formatMoney(amount)} гарна.
            Туршилт тул цаг товлогдохгүй, мөнгийг буцаахгүй.
          </p>
          {payment.links.length ? (
            <ul className="grid grid-cols-2 gap-2.5 lg:hidden">
              {payment.links.map((b) => (
                <li key={b.link}>
                  <a href={b.link} className={bankClass}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- bank logos come from QPay, already small. */}
                    {b.logo ? <img src={b.logo} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0 object-contain" /> : null}
                    {b.name}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          {payment.qrImage ? (
            <div className={payment.links.length ? 'hidden text-center lg:block' : 'text-center'}>
              {/* eslint-disable-next-line @next/next/no-img-element -- QPay returns the QR as base64. */}
              <img src={`data:image/png;base64,${payment.qrImage}`} alt="QPay QR код" className="mx-auto w-56" />
              <p className="mt-2 text-base text-ink-3">Банкны аппаараа уншуулна уу</p>
            </div>
          ) : null}
          {waiting ? (
            <p className="text-center text-base text-ink-3" role="status">
              Төлбөр ормогц энэ хуудас өөрөө шилжинэ.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setWaiting(true)}
              className="min-h-12 w-full rounded-xs border border-cocoa-800 px-4 text-base font-medium"
            >
              Төлбөр орсныг шалгах
            </button>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={goOn}
            className="min-h-12 w-full text-base text-ink-3 underline underline-offset-4 hover:text-ink disabled:opacity-60"
          >
            {pending ? 'Нээж байна…' : 'Мөнгө төлөхгүйгээр үзэх'}
          </button>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-4 text-base text-rose-700">
          {error}
        </p>
      ) : null}
      <p className="mt-6 border-t border-line pt-4 text-base text-ink-3">{SAMPLE_LINE}</p>
    </section>
  )
}
