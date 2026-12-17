import { describe, expect, it } from 'vitest'
import { formatMxn } from '../src/shared/domain/money'

describe('formato de precio en centavos (CA7, P11)', () => {
  it.each([
    [123450, '$1,234.50'],
    [18500, '$185.00'],
    [0, '$0.00'],
    [1, '$0.01'],
    [5, '$0.05'],
    [100000000, '$1,000,000.00'],
    [99, '$0.99'],
  ])('%i centavos → %s', (cents, text) => {
    expect(formatMxn(cents)).toBe(text)
  })

  it('rechaza valores que no son centavos enteros', () => {
    for (const bad of [12.5, Number.NaN, Number.POSITIVE_INFINITY, -1]) {
      expect(() => formatMxn(bad), String(bad)).toThrow()
    }
  })
})
