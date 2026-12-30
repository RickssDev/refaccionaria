import { describe, expect, it } from 'vitest'
import { CatalogSlug } from '../src/shared/schemas/catalog'
import { freeSlug, motoSlug, productSlug } from '../src/shared/domain/slug'

// Spec 007, CA4 y CA9: la dirección sale del nombre.
describe('dirección de una pieza', () => {
  it.each([
    ['Balatas delanteras', 'balatas-delanteras'],
    ['  Bujía NGK — CR7HSA  ', 'bujia-ngk-cr7hsa'],
    ['Aceite 4T 20W-50, 1 L', 'aceite-4t-20w-50-1-l'],
    ['Piñón & corona "428"', 'pinon-corona-428'],
    ['<script>alert(1)</script>', 'script-alert-1-script'],
    ['../../admin', 'admin'],
  ])('%j → %s', (name, slug) => {
    expect(productSlug(name, 'BD-1')).toBe(slug)
  })

  it('sin letras latinas usa el nº de parte y, si tampoco sirve, un nombre fijo', () => {
    expect(productSlug('ブレーキ', 'BD-FT150')).toBe('bd-ft150')
    expect(productSlug('ブレーキ', 'ブ')).toBe('pieza')
  })

  it('`nueva` es la página de agregar: ninguna pieza la recibe', () => {
    expect(productSlug('Nueva', 'BD-1')).toBe('pieza-nueva')
    expect(productSlug('¡NUEVA!', 'BD-1')).toBe('pieza-nueva')
  })

  it('no pasa de 80 caracteres y corta entre palabras', () => {
    const slug = productSlug('Balatas '.repeat(15), 'BD-1')
    expect(slug.length).toBeLessThanOrEqual(80)
    expect(slug).toMatch(/^(balatas-)+balatas$/)
    expect(productSlug('b'.repeat(120), 'BD-1')).toBe('b'.repeat(80))
  })

  it('si está ocupada sigue la primera libre, también con el nombre al límite', () => {
    expect(freeSlug('balatas', [])).toBe('balatas')
    expect(freeSlug('balatas', ['balatas'])).toBe('balatas-2')
    expect(freeSlug('balatas', ['balatas', 'balatas-2', 'balatas-4'])).toBe('balatas-3')
    const long = 'b'.repeat(80)
    const next = freeSlug(long, [long])
    expect(next).toBe(`${'b'.repeat(78)}-2`)
    expect(CatalogSlug.safeParse(next).success).toBe(true)
  })
})

describe('clave de una marca o modelo de moto', () => {
  it('el mismo nombre con otros espacios, guiones, acentos, signos o mayúsculas da lo mismo', () => {
    for (const same of ['FT150', 'FT 150', 'ft-150', ' Ft.150 ', 'FT+150']) expect(motoSlug(same)).toBe('ft150')
    expect(motoSlug('Líbero')).toBe(motoSlug('LIBERO'))
    expect(motoSlug('ybr-125')).toBe(motoSlug('YBR125'))
  })
  it('sin letras de la A a la Z ni números queda vacía', () => {
    expect(motoSlug('本田')).toBe('')
  })
})
