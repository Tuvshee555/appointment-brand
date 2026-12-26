import { afterEach, describe, expect, it, vi } from 'vitest'
import { askDoor, needsThought } from '@/server/assistant/door'

afterEach(() => {
  delete process.env.SAMPLE_ANSWER_URL
  vi.unstubAllGlobals()
})

describe('the answer door', () => {
  it('leaves short plain questions to the rules and takes harder ones', () => {
    for (const text of ['Маникюр хэд вэ?', 'Ажлын цаг?', 'гель будалт хийлгэе']) expect(needsThought(text)).toBe(false)
    for (const text of [
      'Үнэ нь хэд вэ? Маргааш орж болох уу?',
      'гель маань хоёр хоногийн дараа ховхорчихлоо яагаад тэр вэ',
      'танай үйлчилгээ маш муу байна',
    ])
      expect(needsThought(text)).toBe(true)
  })

  it('stays shut outside production without a stub', async () => {
    const fetcher = vi.fn()
    vi.stubGlobal('fetch', fetcher)
    expect(await askDoor('сайн уу', [])).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('sends the message without phone numbers and returns the text', async () => {
    process.env.SAMPLE_ANSWER_URL = 'http://door.test/answer'
    const fetcher = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () =>
      Response.json({ text: 'Болно.', items: [] }),
    )
    vi.stubGlobal('fetch', fetcher)
    expect(await askDoor('99112233 руу залгах уу', [{ who: 'b', text: 'Сайн байна уу' }])).toBe('Болно.')
    const body = JSON.parse(String(fetcher.mock.calls[0]![1].body))
    expect(body.shop).toBe('salon')
    expect(body.text).not.toContain('99112233')
  })

  it('is silent on an error or an empty answer', async () => {
    process.env.SAMPLE_ANSWER_URL = 'http://door.test/answer'
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ text: null })),
    )
    expect(await askDoor('a', [])).toBeNull()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('down'))),
    )
    expect(await askDoor('a', [])).toBeNull()
  })
})
