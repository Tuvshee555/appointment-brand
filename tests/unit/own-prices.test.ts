import { describe, expect, it } from 'vitest'
import { parseOwnPrices } from '@/lib/own-prices'

describe("a visitor's tried prices", () => {
  it('keeps only whole prices inside the sample range', () => {
    expect(parseOwnPrices('{"a":300,"b":49,"c":501,"d":"100","e":99.5}')).toEqual({ a: 300 })
  })
  it('ignores anything broken', () => {
    for (const raw of [null, '', '{', '[1]', '"x"']) expect(parseOwnPrices(raw)).toEqual({})
  })
})
