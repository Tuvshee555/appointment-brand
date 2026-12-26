/**
 * The smart answer for this sample salon, through Ursgal Digital's one door: when the rules do not
 * know, or the message is a harder one, the site asks there. The model key and the shop's facts
 * live at the door; it only answers, it never books anything. null means "answer as usual".
 *
 * Server only. Used on the production deployment; elsewhere only when SAMPLE_ANSWER_URL points at
 * a stub. Phone numbers never leave the site.
 */
import { maskPhones } from '@/lib/assistant/redact'

const DOOR_URL = 'https://www.ursgaldigital.com/api/jishee/answer'
/** This site's id at the door. */
const SHOP = 'salon'
const TIMEOUT_MS = 14_000

export type DoorTurn = { who: 'c' | 'b'; text: string }
export type AskDoor = (text: string, history: DoorTurn[]) => Promise<string | null>

const UPSET =
  /(?<![\p{L}])(?:муу|худал|луйвар|залил|тэнэг|гомд|удаан|яагаад|ирсэнгүй|ирэхгүй|эвдэр|гэмт|буруу|шударга|аймар|muu|hudal|luivar|zalil|teneg|gomd|udaan|yagaad|yagad|buruu)/iu
const JOINS = /(?<![\p{L}])(?:бас|тэгээд|гэхдээ|харин|эсвэл|bas|tegeed|gehdee|harin|esvel|eswel)(?![\p{L}])/iu

/** A message the rules may read only half of, even when one of them matched. */
export function needsThought(text: string): boolean {
  const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
  return (
    words >= 8 ||
    (text.match(/[?？]/g) ?? []).length > 1 ||
    (words >= 4 && UPSET.test(text)) ||
    (words >= 5 && JOINS.test(text))
  )
}

function doorUrl(): string | null {
  if (process.env.SAMPLE_ANSWER_URL) return process.env.SAMPLE_ANSWER_URL
  return process.env.VERCEL_ENV === 'production' ? DOOR_URL : null
}

export const askDoor: AskDoor = async (text, history) => {
  const url = doorUrl()
  if (!url) return null
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shop: SHOP,
        text: maskPhones(text),
        history: history.slice(-10).map((t) => ({ who: t.who, text: maskPhones(t.text).slice(0, 600) })),
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const data = res.ok ? ((await res.json()) as { text?: unknown } | null) : null
    return typeof data?.text === 'string' && data.text.trim() ? data.text.trim().slice(0, 1500) : null
  } catch (err) {
    console.warn('[answer-door]', err instanceof Error ? err.name : 'error')
    return null
  }
}
