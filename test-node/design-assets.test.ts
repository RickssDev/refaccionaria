import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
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
    for (const svg of [await cardSvg(product), await cardSvg('catalogo'), await cardSvg('portada')]) {
      const used = colors(svg)
      expect(used.length).toBeGreaterThan(0)
      for (const c of used) expect(TOKENS, c).toContain(c)
    }
  }, 60_000)
})

// Spec 002: la portada escribe SVG en JSX y anima; ninguno sale del sistema (P21, CA1).
describe('dibujos escritos en JSX (P21)', () => {
  const files = readdirSync(join(ROOT, 'src/server/pages'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'))

  it('ninguno lleva un color literal', () => {
    let drawings = 0
    for (const f of files) {
      for (const [svg] of read(relative(ROOT, join(ROOT, 'src/server/pages', f))).matchAll(/<svg\b[\s\S]*?<\/svg>/g)) {
        drawings += 1
        expect(svg, f).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i)
        for (const c of colors(svg)) expect(c, f).toMatch(/^var\(--color-[\w-]+\)$/)
      }
    }
    expect(drawings).toBeGreaterThan(0)
  })

  it('el color de tema es el fondo del sistema', () => {
    const bg = read('public/styles/tokens.css').match(/--color-bg:\s*(#[0-9a-fA-F]{6})/)?.[1]
    expect(read('src/server/pages/layout.tsx')).toContain(`const THEME_COLOR = '${bg}'`)
  })
})

describe('movimiento de la portada (P21, CA1)', () => {
  const css = () => read('public/styles/portada.css').replace(/\/\*[\s\S]*?\*\//g, '')
  /** Contenido de cada bloque que empieza por `head`, con sus llaves emparejadas. */
  const blocks = (text: string, head: RegExp): string[] => {
    const out: string[] = []
    for (const m of text.matchAll(new RegExp(head.source, 'g'))) {
      const start = text.indexOf('{', m.index)
      let depth = 0
      let end = start
      for (; end < text.length; end++) {
        if (text[end] === '{') depth += 1
        if (text[end] === '}' && --depth === 0) break
      }
      out.push(text.slice(start + 1, end))
    }
    return out
  }

  it('solo anima transform, opacity y clip-path', () => {
    const frames = blocks(css(), /@keyframes [\w-]+/)
    expect(frames.length).toBeGreaterThanOrEqual(3)
    for (const f of frames) for (const [, prop] of f.matchAll(/([\w-]+)\s*:/g)) expect(['transform', 'opacity']).toContain(prop)
    const transitions = [...css().matchAll(/transition(?:-property)?\s*:\s*([^;]+);/g)].map((m) => m[1] ?? '')
    expect(transitions.length).toBeGreaterThan(0)
    for (const t of transitions) {
      for (const part of t.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '()').split(',')) expect(part.trim(), t).toMatch(/^(transform|opacity|clip-path|none)\b/)
    }
  })

  it('ninguna duración ni espera literal', () => {
    expect(css()).not.toMatch(/(?<![\w-])\d*\.?\d+m?s\b/)
  })

  it('las animaciones y transiciones solo existen sin movimiento reducido', () => {
    const allowed = blocks(css(), /@media \(prefers-reduced-motion: no-preference\)/)
    expect(allowed.length).toBeGreaterThan(0)
    const outside = allowed.reduce((rest, b) => rest.replace(b, ''), css())
    expect(outside).not.toMatch(/\b(animation|transition)[\w-]*\s*:|@keyframes/)
  })

  it('lo que oculta o mueve contenido depende de la marca que pone el script', () => {
    for (const [, sel = '', body = ''] of css().matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (/\bopacity\s*:\s*0\s*;|clip-path\s*:|var\(--(p|x|s)\b/.test(body) && !/^\s*(from|to|\d+%)/.test(sel)) expect(sel).toMatch(/\.js\b/)
    }
  })
})

describe('recursos de acceso y paneles (004)', () => {
  it('acceso.css no anima nada y solo pinta con tokens', () => {
    const css = read('public/styles/acceso.css').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css.length).toBeGreaterThan(1000)
    expect(css).not.toMatch(/@keyframes|\banimation|\btransition/)
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch)a?\(/i)
  })

  it('acceso.js no inserta HTML ni guarda nada en el navegador', () => {
    const js = read('public/js/acceso.js')
    expect(js.length).toBeGreaterThan(300)
    expect(js).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\b|localStorage|sessionStorage|document\.cookie/)
  })
})
