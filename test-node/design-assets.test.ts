import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cardSvg } from '../scripts/og-images'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { ROOT, read } from './helpers'

// P21: los dibujos servidos como <img> y la tarjeta al compartir solo usan colores de tokens.css.

const TOKENS = new Set([...read('public/styles/tokens.css').matchAll(/--color-[\w-]+:\s*(#[0-9a-fA-F]{6})/g)].map((m) => (m[1] ?? '').toUpperCase()))
const KEYWORDS = new Set(['none', 'currentcolor', 'transparent', 'inherit'])

/**
 * Colores pintados de un SVG: atributos fill/stroke/color/stop-color y estilos en línea, normalizados
 * a #RRGGBB. Las máscaras (`<mask>`) no pintan: satori dibuja bordes y recortes con máscaras en
 * blanco y negro de luminancia, que no son colores de la imagen (nota de T051).
 */
function colors(input: string): string[] {
  const svg = input.replace(/<mask\b[\s\S]*?<\/mask>/g, '')
  const values = [
    ...[...svg.matchAll(/\b(?:fill|stroke|color|stop-color)\s*=\s*"([^"]+)"/gi)].map((m) => m[1] ?? ''),
    ...[...svg.matchAll(/\b(?:fill|stroke|color|stop-color|background(?:-color)?)\s*:\s*([^;"]+)/gi)].map((m) => m[1] ?? ''),
  ]
  return values
    .map((v) => v.trim())
    .filter((v) => !KEYWORDS.has(v.toLowerCase()) && !v.startsWith('url('))
    .map(normalize)
}

function normalize(value: string): string {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1]
  if (hex) return `#${(hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex).toUpperCase()}`
  const rgb = value.match(/^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/i)
  if (rgb) return `#${rgb.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase()}`
  return value
}

function svgFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.svg')).map((f) => join(ROOT, dir, f))
}

describe('colores de los recursos dibujados (P21, CA6, CA8)', () => {
  it('los tokens de color se leen', () => {
    expect(TOKENS.size).toBeGreaterThanOrEqual(10)
  })

  it('hay un dibujo por categoría de los datos de prueba', () => {
    const files = svgFiles('public/img/categorias').map((f) => f.split(/[\\/]/).pop())
    for (const c of catalogoDemo.categories) expect(files, c.drawing).toContain(`${c.drawing}.svg`)
  })

  it('cada dibujo de categoría y de producto usa solo colores del sistema y es accesible sin texto', () => {
    const files = [...svgFiles('public/img/categorias'), ...svgFiles('public/img/productos')]
    expect(files.length).toBeGreaterThan(catalogoDemo.categories.length)
    for (const file of files) {
      const svg = readFileSync(file, 'utf8')
      expect(svg, file).toMatch(/<svg\b[^>]*\brole="img"/)
      expect(svg, file).not.toMatch(/<text\b|<script\b|<image\b|href="http/i)
      const used = colors(svg)
      expect(used.length, file).toBeGreaterThan(0)
      for (const c of used) expect(TOKENS, `${file}: ${c}`).toContain(c)
    }
  })

  it('la tarjeta al compartir usa solo colores del sistema', async () => {
    const product = catalogoDemo.products.find((p) => p.slug === 'balatas-delanteras-ft150')
    if (!product) throw new Error('sin producto')
    for (const svg of [await cardSvg(product), await cardSvg(null)]) {
      const used = colors(svg)
      expect(used.length).toBeGreaterThan(0)
      for (const c of used) expect(TOKENS, c).toContain(c)
    }
  }, 60_000)
})
