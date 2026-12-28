import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cardSvg } from '../scripts/og-images'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { ROOT, read } from './helpers'

// P21: los dibujos servidos como <img> y la tarjeta al compartir solo usan colores de tokens.css.

const TOKENS = new Set([...read('public/styles/tokens.css').matchAll(/--(?:color-[\w-]+|sol-\d):\s*(#[0-9a-fA-F]{6})/g)].map((m) => (m[1] ?? '').toUpperCase()))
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

/** Lo que un SVG servido no puede llevar: solo trazos y rellenos (006 CA9). */
function notStrokes(svg: string): string[] {
  const body = svg.replace(/<!--[\s\S]*?-->/g, '')
  const tags = [...body.matchAll(/<([a-z][\w:-]*)/gi)].map((m) => m[1] ?? '').filter((t) => !/^(svg|g|path|circle|ellipse|rect|polygon|polyline|line)$/.test(t))
  const attrs = [...body.matchAll(/\s(on\w+|style|(?:xlink:)?href)\s*=/gi)].map((m) => m[1] ?? '')
  return [...tags, ...attrs, ...(/url\(|<!DOCTYPE|<!ENTITY/i.test(body) ? ['url() o entidad'] : [])]
}

function svgFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.svg')).map((f) => join(ROOT, dir, f))
}

describe('colores de los recursos dibujados (P21, CA6, CA8)', () => {
  it('los tokens de color se leen, con las franjas y los tonos de las piezas', () => {
    expect(TOKENS.size).toBeGreaterThanOrEqual(20)
    for (const c of ['#F5DA83', '#F6AE4D', '#E96A47', '#D43F3B', '#8F8983', '#EFECE8', '#5B4A41']) expect(TOKENS).toContain(c)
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
      expect(notStrokes(svg), file).toEqual([])
      const used = colors(svg)
      expect(used.length, file).toBeGreaterThan(0)
      for (const c of used) expect(TOKENS, `${file}: ${c}`).toContain(c)
    }
  })

  it('la tarjeta al compartir usa solo colores del sistema', async () => {
    const product = catalogoDemo.products.find((p) => p.slug === 'balatas-delanteras-ft150')
    if (!product) throw new Error('sin producto')
    for (const svg of [await cardSvg(product), await cardSvg('general')]) {
      const used = colors(svg)
      expect(used.length).toBeGreaterThan(0)
      for (const c of used) expect(TOKENS, c).toContain(c)
    }
  }, 60_000)
})

// Spec 006 (CA10): fotos de muestra, siluetas y logotipos, con su licencia anotada.
describe('fotos, siluetas y logotipos (006 CA9, CA10)', () => {
  const LICENCIAS = 'docs/specs/006-rediseno-visual/design/img/LICENCIAS.md'
  const TIPOS = ['aceites', 'balatas', 'baleros', 'bujias', 'cables', 'filtros', 'llantas', 'transmision']
  const MARCAS = ['bajaj', 'honda', 'italika', 'suzuki', 'vento', 'yamaha']
  const files = (dir: string) => (existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)).sort() : [])
  /** Rutas de `public/img/` que hay en el sitio, sin los dibujos propios. */
  const served = () =>
    readdirSync(join(ROOT, 'public/img'), { recursive: true, encoding: 'utf8' })
      .map((f) => `/img/${f.replaceAll('\\', '/')}`)
      .filter((f) => /\.\w+$/.test(f) && !/^\/img\/(productos|categorias)\//.test(f))
  /** Hasta T049, la portada anterior conserva sus dos fotos, anotadas en la spec 002. */
  const RETIRO = served().filter((f) => f.startsWith('/img/portada/'))

  it('hay una foto por tipo de pieza, las dos siluetas y los seis logotipos', () => {
    expect(files('public/img/tipos')).toEqual(TIPOS.map((t) => `${t}.webp`))
    expect(catalogoDemo.categories.map((c) => c.slug).sort()).toEqual(TIPOS)
    expect(files('public/img/cielo')).toEqual(['cerro.webp', 'salto.webp'])
    expect(files('public/img/marcas')).toEqual(MARCAS.map((m) => `${m}.svg`))
    expect(catalogoDemo.brands.map((b) => b.slug).sort()).toEqual(MARCAS)
  })

  it('cada archivo tiene su fila en LICENCIAS.md, con fuente y licencia, y cada fila su archivo', () => {
    const rows = [...read(LICENCIAS).matchAll(/^\|(.*)\|$/gm)].map((m) => m[1] ?? '').filter((r) => r.includes('`/img/'))
    const listed = rows.flatMap((r) => [...r.matchAll(/`(\/img\/[\w/.-]+)`/g)].map((m) => m[1] ?? ''))
    expect(listed.length).toBeGreaterThan(0)
    expect([...listed].sort()).toEqual(served().filter((f) => !RETIRO.includes(f)).sort())
    for (const r of rows) {
      expect(r, r).toMatch(/\]\(https:\/\//)
      expect(r, r).toMatch(/Pexels License|Unsplash License|dominio público|CC BY-SA 4\.0|sin licencia publicada/)
    }
    const old = read('docs/specs/002-portada-tienda/design/img/LICENCIAS.md')
    for (const f of RETIRO) expect(old, f).toContain(`\`${f.split('/').pop()}\``)
  })

  it('ninguna foto lleva datos de la cámara ni de quien la editó', () => {
    const photos = served().filter((f) => f.endsWith('.webp'))
    expect(photos.length).toBeGreaterThanOrEqual(10)
    for (const f of photos) {
      const b = readFileSync(join(ROOT, 'public', f))
      expect(b.subarray(8, 12).toString('ascii'), f).toBe('WEBP')
      // Bloques del contenedor RIFF: `EXIF` y `XMP ` son los de metadatos.
      const chunks: string[] = []
      for (let i = 12; i + 8 <= b.length; ) {
        chunks.push(b.subarray(i, i + 4).toString('ascii'))
        const size = b.readUInt32LE(i + 4)
        i += 8 + size + (size % 2)
      }
      expect(chunks.length, f).toBeGreaterThan(0)
      expect(chunks, f).not.toContain('EXIF')
      expect(chunks, f).not.toContain('XMP ')
    }
  })

  it('los logotipos son solo trazos, y el único recurso con colores ajenos al sistema', () => {
    const logos = svgFiles('public/img/marcas')
    expect(logos.length).toBe(MARCAS.length)
    for (const f of logos) expect(notStrokes(readFileSync(f, 'utf8')), f).toEqual([])
    expect(logos.flatMap((f) => colors(readFileSync(f, 'utf8'))).some((c) => !TOKENS.has(c))).toBe(true)
    // Cualquier otro SVG de public/ usa solo colores del sistema.
    const others = readdirSync(join(ROOT, 'public'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.svg') && !/img[\\/]marcas[\\/]/.test(f))
    expect(others.length).toBeGreaterThan(0)
    for (const f of others) for (const c of colors(read(`public/${f}`))) expect(TOKENS, `${f}: ${c}`).toContain(c)
  })

  it('el logotipo de Italika lleva dentro su autor, su origen y su licencia', () => {
    const credit = files('public/img/marcas').includes('italika.svg') ? (read('public/img/marcas/italika.svg').match(/<!--([\s\S]*?)-->/)?.[1] ?? '') : ''
    expect(credit).toContain('ManuelContreras1996')
    expect(credit).toContain('commons.wikimedia.org/wiki/File:Logo_de_Italika.svg')
    expect(credit).toContain('CC BY-SA 4.0')
    expect(credit).toContain('creativecommons.org/licenses/by-sa/4.0')
  })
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

  it('el color de tema es el de la barra (006 CA9)', () => {
    const bar = read('public/styles/tokens.css').match(/--color-bar:\s*(#[0-9a-fA-F]{6})/)?.[1]
    expect(bar).toBe('#141211')
    expect(read('src/server/pages/layout.tsx')).toContain(`const THEME_COLOR = '${bar}'`)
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
