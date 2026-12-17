import { describe, expect, it } from 'vitest'
import { searchKey } from '../src/shared/domain/normalize'

describe('clave de búsqueda normalizada (CA3)', () => {
  it('ignora mayúsculas, guiones y espacios en el nº de parte', () => {
    const key = searchKey('BD-FT150')
    expect(key).toBe('bdft150')
    expect(searchKey('bd ft150')).toBe(key)
    expect(searchKey('bdft150')).toBe(key)
    expect(searchKey('  Bd - Ft 150  ')).toBe(key)
  })

  it('ignora acentos', () => {
    expect(searchKey('Baleró')).toBe('balero')
    expect(searchKey('balero')).toBe('balero')
    expect(searchKey('BUJÍA Ñandú')).toBe('bujianandu')
  })

  it('quita espacios de todo tipo y guiones de varias clases', () => {
    expect(searchKey('6204\t2RS')).toBe('62042rs')
    expect(searchKey('KBDT–FT150')).toBe('kbdtft150')
  })

  it('el texto vacío o solo con espacios da una clave vacía', () => {
    expect(searchKey('')).toBe('')
    expect(searchKey('   ')).toBe('')
  })
})
