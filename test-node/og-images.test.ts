import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { cardContent, cardSvg, generateOgImages } from '../scripts/og-images'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { NEGOCIO } from '../src/shared/config/negocio'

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

describe('tarjeta de la portada (002 CA6)', () => {
  it.each([true, false])('se dibuja con y sin datos de prueba (%s): 1200×630 y ≤ 300 kB', async (withDemo) => {
    const out = join(tmp, `portada-${withDemo}`)
    await generateOgImages({ outDir: out, withDemo })
    const file = join(out, 'portada.png')
    expect(pngSize(file)).toEqual({ width: 1200, height: 630 })
    expect(statSync(file).size).toBeLessThanOrEqual(MAX_BYTES)
  }, 180_000)

  it('dice el nombre y la frase del negocio, y no repite la del catálogo', () => {
    const c = cardContent('portada')
    expect(c.brand).toBe(NEGOCIO.nombre)
    expect(`${c.context}.`).toBe(NEGOCIO.descripcion)
    expect(c.title).toBe('La pieza que le queda a tu moto, con precio claro.')
    expect(c.title).not.toBe(cardContent('catalogo').title)
  })

  // system.md → Zona segura: marca y título dentro del cuadrado central (x de 285 a 915).
  it('72 px a los lados en las tres variantes: el contenido va de x = 293 a 907', async () => {
    const product = catalogoDemo.products.find((p) => p.slug === 'balatas-delanteras-ft150')
    if (!product) throw new Error('sin producto')
    for (const card of ['portada', 'catalogo', product] as const) {
      const svg = await cardSvg(card)
      const rows = [...svg.matchAll(/<mask\b[^>]*\sx="(\d+)"[^>]*\swidth="(\d+)"/g)].map((m) => [Number(m[1]), Number(m[2])])
      expect(rows.filter(([x, w]) => x === 293 && w === 614).length, JSON.stringify(rows)).toBeGreaterThanOrEqual(3)
    }
  }, 60_000)
})
