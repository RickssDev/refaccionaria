import { describe, expect, it } from 'vitest'
import { formatMxn, MAX_CENTS, parseMxn, priceValue } from '../src/shared/domain/money'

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

describe('importe escrito → centavos (007 CA7, TM10)', () => {
  it.each([
    ['185', 18500],
    ['185.5', 18550],
    ['185.50', 18550],
    ['1,234.50', 123450],
    ['12,345,678', null],
    ['999,999.99', MAX_CENTS],
    ['$185', 18500],
    [' $ 1,234.5 ', 123450],
    ['0', 0],
    ['0.01', 1],
    ['0.29', 29],
    ['007', 700],
    ['8.2', 820],
  ])('%j → %s', (text, cents) => {
    const parsed = parseMxn(text)
    expect(parsed).toEqual(cents === null ? { ok: false, reason: 'maximo' } : { ok: true, cents })
    if (parsed.ok) expect(Number.isSafeInteger(parsed.cents)).toBe(true)
  })

  it.each([
    ['', 'vacio'],
    ['   ', 'vacio'],
    ['$', 'vacio'],
    ['185,50', 'formato'],
    ['1,23.00', 'formato'],
    ['1,2345', 'formato'],
    [',185', 'formato'],
    ['185.', 'formato'],
    ['.50', 'formato'],
    ['1.234.567', 'formato'],
    ['1e5', 'formato'],
    ['0x10', 'formato'],
    ['ciento', 'formato'],
    ['185 pesos', 'formato'],
    ['NaN', 'formato'],
    ['185.555', 'decimales'],
    ['1.234,50', 'formato'],
    ['-5', 'negativo'],
    ['$-5.00', 'negativo'],
    ['1000000', 'maximo'],
    ['99999999999999999999', 'maximo'],
  ])('%j se rechaza: %s', (text, reason) => {
    expect(parseMxn(text)).toEqual({ ok: false, reason })
  })

  it('lo que la app escribe en el campo se lee igual', () => {
    for (const cents of [1, 29, 100, 18550, 123450, 11101, MAX_CENTS]) {
      expect(parseMxn(priceValue(cents))).toEqual({ ok: true, cents })
      expect(parseMxn(formatMxn(cents))).toEqual({ ok: true, cents })
    }
  })
})
