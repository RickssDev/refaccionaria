import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { cardContent, cardPng, generateOgImages } from '../scripts/og-images'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { NEGOCIO } from '../src/shared/config/negocio'
import { pixeles } from './pixeles'

const tmp = mkdtempSync(join(tmpdir(), 'og-003-'))
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

/** Ancho y alto de un PNG (cabecera IHDR). */
function pngSize(file: string): { width: number; height: number } {
  const b = readFileSync(file)
  expect(b.subarray(1, 4).toString('ascii')).toBe('PNG')
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}

const MAX_BYTES = 300 * 1024

describe('imágenes al compartir (CA8)', () => {
  // /analyze A11: se dibujan desde scripts/seed/catalogo-demo.ts, sin base de datos.
  it('con datos de prueba: la general y una por producto activo, de 1200×630 y ≤ 300 kB', async () => {
    const out = join(tmp, 'con-demo')
    await generateOgImages({ outDir: out, withDemo: true })
    const general = join(out, 'catalogo.png')
    expect(pngSize(general)).toEqual({ width: 1200, height: 630 })
    expect(statSync(general).size).toBeLessThanOrEqual(MAX_BYTES)
    const active = catalogoDemo.products.filter((p) => p.active)
    const files = readdirSync(join(out, 'productos')).sort()
    expect(files).toEqual(active.map((p) => `${p.slug}.png`).sort())
    for (const f of files) {
      const file = join(out, 'productos', f)
      expect(pngSize(file), f).toEqual({ width: 1200, height: 630 })
      expect(statSync(file).size, f).toBeLessThanOrEqual(MAX_BYTES)
    }
  }, 180_000)

  // /analyze A12: la build de producción no lleva tarjetas de productos de prueba.
  it('sin datos de prueba (producción): solo la general, y borra tarjetas de prueba que hubieran quedado', async () => {
    const out = join(tmp, 'sin-demo')
    mkdirSync(join(out, 'productos'), { recursive: true })
    writeFileSync(join(out, 'productos', 'balatas-delanteras-ft150.png'), 'viejo')
    await generateOgImages({ outDir: out, withDemo: false })
    expect(pngSize(join(out, 'catalogo.png'))).toEqual({ width: 1200, height: 630 })
    expect(existsSync(join(out, 'productos'))).toBe(false)
  }, 60_000)
})

const producto = (slug: string) => {
  const p = catalogoDemo.products.find((x) => x.slug === slug)
  if (!p) throw new Error(`sin producto ${slug}`)
  return p
}
const draw = async (card: Parameters<typeof cardPng>[0]) => pixeles(Buffer.from(await cardPng(card)))
const [NEGRO, GRIS, AMARILLO] = ['#141211', '#F5F3F1', '#F5DA83']

describe('tarjeta general (002 CA6, 006 CA9)', () => {
  it.each([true, false])('se dibuja con y sin datos de prueba (%s): 1200×630, ≤ 300 kB y la misma en la portada y el catálogo', async (withDemo) => {
    const out = join(tmp, `portada-${withDemo}`)
    await generateOgImages({ outDir: out, withDemo })
    const file = join(out, 'portada.png')
    expect(pngSize(file)).toEqual({ width: 1200, height: 630 })
    expect(statSync(file).size).toBeLessThanOrEqual(MAX_BYTES)
    expect(readFileSync(file).equals(readFileSync(join(out, 'catalogo.png')))).toBe(true)
  }, 180_000)

  it('dice lo mismo que el título de la portada, con el nombre y el lema del negocio', () => {
    expect(cardContent('general')).toEqual({ title: 'Refacciones para tu moto y cuatrimoto', brand: NEGOCIO.nombre, lema: NEGOCIO.lema })
  })

  it('lleva las cuatro franjas, la moto y el pie negro, con 72 px libres alrededor del título', async () => {
    const { pixel, count } = await draw('general')
    expect([pixel(4, 4), pixel(4, 300), pixel(4, 440), pixel(4, 626)]).toEqual(['#F5DA83', '#F6AE4D', '#E96A47', NEGRO])
    // Título: hay letra en su zona y nada negro en los 72 px de arriba y de la izquierda.
    expect(count(NEGRO, { x: 72, y: 72, w: 680, h: 300 })).toBeGreaterThan(20_000)
    expect(count(NEGRO, { x: 0, y: 0, w: 752, h: 72 })).toBe(0)
    expect(count(NEGRO, { x: 0, y: 0, w: 72, h: 400 })).toBe(0)
    // Moto a la derecha: lo que no es cielo. En los 72 px del borde, solo cielo.
    const cielo = (box: { x: number; y: number; w: number; h: number }) => count('#F5DA83', box) + count('#F6AE4D', box)
    expect(364 * 360 - cielo({ x: 752, y: 44, w: 364, h: 360 })).toBeGreaterThan(30_000)
    expect(cielo({ x: 1128, y: 0, w: 72, h: 400 })).toBe(72 * 400)
  }, 60_000)
})

describe('tarjeta de una pieza (003 CA8, 006 CA9)', () => {
  const largo = [...catalogoDemo.products].sort((a, b) => b.name.length - a.name.length)[0]

  it('dice nombre, nº de parte, moto y precio, con el dibujo de la pieza', () => {
    const c = cardContent(producto('balatas-delanteras-ft150'))
    expect(c).toEqual({
      title: 'Balatas delanteras',
      brand: NEGOCIO.nombre,
      lema: NEGOCIO.lema,
      partNumber: 'BD-FT150',
      queda: 'Le queda a Italika FT150 2019–2024',
      universal: false,
      price: '$185.00',
      drawing: '/img/productos/balatas-disco.svg',
    })
  })

  it('una pieza sin imagen propia lleva el dibujo de su categoría', () => {
    const sin = catalogoDemo.products.find((p) => p.image === null)
    if (!sin) throw new Error('los datos de prueba ya no tienen piezas sin imagen')
    const drawing = catalogoDemo.categories.find((c) => c.slug === sin.category)?.drawing
    expect(cardContent(sin)).toMatchObject({ drawing: `/img/categorias/${drawing}.svg` })
  })

  it('la moto va sobre amarillo; en una pieza universal, sobre gris', async () => {
    const zona = { x: 508, y: 72, w: 620, h: 400 }
    const una = await draw(producto('balatas-delanteras-ft150'))
    expect(una.count(AMARILLO, zona)).toBeGreaterThan(8_000)
    expect(una.count(GRIS, zona)).toBe(0)
    const universal = catalogoDemo.products.find((p) => p.universal)
    if (!universal) throw new Error('sin pieza universal')
    expect(cardContent(universal)).toMatchObject({ queda: 'Universal: revisa la medida', universal: true })
    const otra = await draw(universal)
    expect(otra.count(AMARILLO, zona)).toBe(0)
    expect(otra.count(GRIS, zona)).toBeGreaterThan(8_000)
  }, 60_000)

  it('el nombre más largo cabe: nada pasa de los 72 px de la derecha ni toca las franjas', async () => {
    expect(largo?.name.length).toBeGreaterThan(32)
    for (const p of [largo, producto('balatas-delanteras-ft150')]) {
      if (!p) throw new Error('sin producto')
      const { pixel, count } = await draw(p)
      expect(count('#FFFFFF', { x: 1128, y: 0, w: 72, h: 500 }), p.slug).toBe(72 * 500)
      expect(count('#FFFFFF', { x: 460, y: 0, w: 740, h: 48 }), p.slug).toBe(740 * 48)
      expect(count('#FFFFFF', { x: 460, y: 460, w: 740, h: 40 }), p.slug).toBe(740 * 40)
      expect(count(NEGRO, { x: 508, y: 48, w: 620, h: 412 }), p.slug).toBeGreaterThan(8_000)
      // Dibujo sobre gris, a la izquierda, con aire alrededor.
      expect(count(GRIS, { x: 0, y: 0, w: 460, h: 60 }), p.slug).toBe(460 * 60)
      expect(count(GRIS, { x: 60, y: 90, w: 340, h: 340 }), p.slug).toBeLessThan(340 * 340 - 10_000)
      // Franjas y pie.
      expect([pixel(4, 502), pixel(4, 508), pixel(4, 514), pixel(4, 521), pixel(4, 626)], p.slug).toEqual(['#F5DA83', '#F6AE4D', '#E96A47', '#D43F3B', NEGRO])
      expect(count(NEGRO, { x: 0, y: 524, w: 72, h: 106 }), p.slug).toBe(72 * 106)
      expect(count(NEGRO, { x: 1128, y: 524, w: 72, h: 106 }), p.slug).toBe(72 * 106)
    }
  }, 60_000)
})
