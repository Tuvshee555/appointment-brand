import { describe, expect, it } from 'vitest'
import { everydayQuestion } from '@/server/assistant/engine/everyday'
import { probeOf } from '@/server/assistant/engine/text'

const ask = (s: string, staff = false) => everydayQuestion(probeOf(s), staff)

describe('everyday salon questions', () => {
  it('names the question, in Cyrillic and Latin letters', () => {
    expect(ask('хямдрал байгаа юу')).toBe('discount')
    expect(ask('dansaar shiljuulj boloh uu')).toBe('transfer')
    expect(ask('и-баримт өгөх үү')).toBe('receipt')
    expect(ask('ажилтан авах уу танайд')).toBe('job')
    expect(ask('хүүхдэд хумс будаж өгдөг үү 8 настай')).toBe('children')
    expect(ask('жирэмсэн хүн гель тавиулж болох уу')).toBe('health')
    expect(ask('гель ховхроод байна 3 хоног л болсон, засаж өгөх үү')).toBe('peeled')
    expect(ask('odoo ochij boloh uu')).toBe('walk_in')
    expect(ask('tsagaa tsutsalbal mongoo butsaaj avah uu')).toBe('refund_policy')
    expect(ask('solongo hezee ajillah ve', true)).toBe('staff_days')
  })
  it('leaves bookings and prices alone', () => {
    for (const s of ['гель будалт хэд вэ', 'маргааш 3 цагт сул цаг байна уу', 'хамгийн хямд маникюр аль вэ', 'цагаа цуцлаад өгөөч', 'захиалгаа өөр өдөр болгомоор байна'])
      expect(ask(s), s).toBeNull()
  })
})
