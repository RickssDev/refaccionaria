import { describe, expect, it } from 'vitest'
import { CatalogSlug, parseCatalogQuery, parseHomeQuery } from '../src/shared/schemas/catalog'

const parse = (qs: string) => parseCatalogQuery(new URLSearchParams(qs))

describe('CatalogQuery: parámetros de consulta del catálogo (CA11, CA12, TM1, TM7)', () => {
  it('sin parámetros: página 1 y nada más', () => {
    const r = parse('')
    expect(r.success).toBe(true)
    expect(r.data).toEqual({ pagina: 1 })
  })

  it('acepta el filtro por moto, la página y el texto', () => {
    const r = parse('marca=italika&modelo=ft150&anio=2020&pagina=2&q=bd%20ft150')
    expect(r.data).toEqual({ marca: 'italika', modelo: 'ft150', anio: 2020, pagina: 2, q: 'bd ft150' })
  })

  it('recorta el texto a 100 caracteres y quita espacios de los extremos', () => {
    expect(parse(`q=${'a'.repeat(150)}`).data?.q).toHaveLength(100)
    expect(parse('q=%20%20balero%20%20').data?.q).toBe('balero')
  })

  // Añadido en T041: el formulario en dos pasos envía `modelo=` y `anio=` vacíos.
  it('los campos vacíos del filtro se ignoran', () => {
    const r = parse('marca=italika&modelo=&anio=')
    expect(r.success).toBe(true)
    expect(r.data).toEqual({ marca: 'italika', pagina: 1 })
    expect(parse('marca=&modelo=&anio=').data).toEqual({ pagina: 1 })
  })

  it('un texto solo con espacios queda vacío (/analyze B8)', () => {
    expect(parse('q=%20%20%20').data?.q).toBe('')
  })

  it('con un parámetro repetido toma el primero', () => {
    expect(parse('pagina=2&pagina=5').data?.pagina).toBe(2)
    expect(parse('q=uno&q=dos').data?.q).toBe('uno')
    expect(parse('marca=italika&marca=honda').data?.marca).toBe('italika')
  })

  it.each(['0', '-1', 'abc', '1.5', '2e3', ''])('página "%s" es inválida', (pagina) => {
    expect(parse(`pagina=${pagina}`).success).toBe(false)
  })

  it.each(['1949', '2101', 'dos mil', '2020.5'])('año "%s" es inválido', (anio) => {
    expect(parse(`anio=${anio}`).success).toBe(false)
  })

  it('acepta años en los límites', () => {
    expect(parse('anio=1950').data?.anio).toBe(1950)
    expect(parse('anio=2100').data?.anio).toBe(2100)
  })

  it('una marca o un modelo con caracteres fuera de un slug son inválidos', () => {
    for (const bad of ["italika'--", 'ital%ika', '<b>', '..', 'A'.repeat(3)]) {
      expect(parse(`marca=${encodeURIComponent(bad)}`).success, bad).toBe(false)
      expect(parse(`modelo=${encodeURIComponent(bad)}`).success, bad).toBe(false)
    }
  })

  it('ignora los parámetros ajenos', () => {
    const r = parse('utm_source=x&orden=precio&pagina=3')
    expect(r.data).toEqual({ pagina: 3 })
  })

  // /analyze A17: `origen` solo acepta `portada`; cualquier otro valor se ignora.
  it('origen solo acepta "portada"', () => {
    expect(parse('origen=portada').data?.origen).toBe('portada')
    for (const bad of ['//evil.com', 'https://evil.com', 'Portada', '']) {
      const r = parse(`origen=${encodeURIComponent(bad)}`)
      expect(r.success, bad).toBe(true)
      expect(r.data?.origen, bad).toBeUndefined()
    }
  })
})

describe('CatalogSlug: parámetros de ruta (CA12, TM1)', () => {
  it.each(['italika', 'ft150', 'balatas-delanteras-ft150', 'a', 'x'.repeat(80)])('acepta "%s"', (slug) => {
    expect(CatalogSlug.safeParse(slug).success).toBe(true)
  })

  it.each(["'", "llantas'", '%', 'a%25', '_', 'a_b', '<', '<script>', '..', '../x', 'Italika', 'x'.repeat(81), '', 'a b', 'ñ'])(
    'rechaza "%s"',
    (slug) => {
      expect(CatalogSlug.safeParse(slug).success).toBe(false)
    },
  )
})

describe('HomeQuery: parámetros de la portada (002 CA3, CA9, TM6)', () => {
  const home = (qs: string) => parseHomeQuery(new URLSearchParams(qs))

  it('solo acepta busqueda=vacia', () => {
    expect(home('busqueda=vacia')).toEqual({ busqueda: 'vacia' })
  })

  it.each(['', 'busqueda=', 'busqueda=VACIA', 'busqueda=<script>', 'busqueda=otra&busqueda=vacia', 'x=1&q=balatas', 'marca=italika'])('ignora "%s" sin error', (qs) => {
    expect(home(qs)).toEqual({})
  })
})
