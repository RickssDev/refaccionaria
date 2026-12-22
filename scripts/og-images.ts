// Imágenes al compartir (specs 002 CA6 y 003 CA8; system.md → Tarjeta para compartir): la de la
// portada, la del catálogo y, con datos de prueba, una por producto activo. Se dibujan con satori y resvg desde
// scripts/seed/catalogo-demo.ts, sin base de datos (/analyze A11), con los colores de tokens.css y
// las fuentes del sitio. Sin datos de prueba (producción) quedan solo las dos generales (/analyze A12).
// Uso: node scripts/og-images.ts [--demo]   (en `pnpm build`, con CLOUDFLARE_ENV=staging también)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resvg, initWasm } from '@resvg/resvg-wasm'
import satori from 'satori'
import { NEGOCIO } from '../src/shared/config/negocio.ts'
import { formatMxn } from '../src/shared/domain/money.ts'
import { type DemoProduct, catalogoDemo } from './seed/catalogo-demo.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WIDTH = 1200
const HEIGHT = 630

/** Colores de `tokens.css` por nombre (`bg`, `surface`, `text`…): la tarjeta no inventa ninguno (P21). */
function tokenColors(): Record<string, string> {
  const css = readFileSync(join(ROOT, 'public/styles/tokens.css'), 'utf8')
  return Object.fromEntries([...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1] ?? '', m[2] ?? '']))
}

const font = (file: string) => readFileSync(join(ROOT, 'public/fonts', file))

function fonts() {
  return [
    { name: 'Next', data: font('atkinson-hyperlegible-next-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
    { name: 'Next', data: font('atkinson-hyperlegible-next-latin-700-normal.woff'), weight: 700 as const, style: 'normal' as const },
    { name: 'Mono', data: font('atkinson-hyperlegible-mono-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
    { name: 'Mono', data: font('atkinson-hyperlegible-mono-latin-600-normal.woff'), weight: 600 as const, style: 'normal' as const },
  ]
}

type Node = { type: string; props: Record<string, unknown> & { style?: Record<string, unknown>; children?: unknown } }
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } })

/** Compatibilidad del sello con nombres de marca y modelo: "Le queda a Italika FT150 2019–2024". */
function selloOf(p: DemoProduct): string {
  if (p.universal) return 'Universal: revisa la medida'
  const first = p.compat[0]
  if (first === undefined) return ''
  const [brandSlug, modelSlug] = first.model.split('/')
  const brand = catalogoDemo.brands.find((b) => b.slug === brandSlug)
  const model = brand?.models.find((m) => m.slug === modelSlug)
  const years = first.yearFrom === first.yearTo ? `${first.yearFrom}` : `${first.yearFrom}–${first.yearTo}`
  return `Le queda a ${brand?.name ?? ''} ${model?.name ?? ''} ${years}`
}

/** Tarjeta: la de la portada, la general del catálogo o la de un producto. */
export type Card = 'portada' | 'catalogo' | DemoProduct

/** Textos de una tarjeta. */
export function cardContent(card: Card): { brand: string; title: string; context: string } {
  const brand = NEGOCIO.nombre
  if (card === 'portada') return { brand, title: 'La pieza que le queda a tu moto, con precio claro.', context: NEGOCIO.descripcion.replace(/\.$/, '') }
  if (card === 'catalogo') return { brand, title: 'Catálogo de refacciones para moto', context: 'Busca por tu moto, por tipo de pieza o por nº de parte' }
  return { brand, title: card.name, context: `Nº de parte ${card.partNumber}` }
}

/** SVG de una tarjeta. */
export async function cardSvg(card: Card): Promise<string> {
  const c = tokenColors()
  const product = typeof card === 'string' ? null : card
  const { brand, title, context } = cardContent(card)
  const marca = h('div', { display: 'flex', alignItems: 'center', gap: 16 }, [
    h(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 48,
        height: 48,
        border: `3px solid ${c.primary}`,
        borderRadius: 2,
        color: c.primary,
        fontFamily: 'Mono',
        fontWeight: 600,
        fontSize: 28,
        transform: 'rotate(-4deg)',
      },
      'R',
    ),
    h('div', { fontFamily: 'Next', fontWeight: 700, fontSize: 30, color: c.text }, brand),
  ])
  const body: Node[] = [
    marca,
    h('div', { display: 'flex', marginTop: 28, fontFamily: 'Next', fontWeight: 700, fontSize: 50, lineHeight: 1.1, color: c.text }, title),
    h(
      'div',
      { display: 'flex', marginTop: 14, fontFamily: product === null ? 'Next' : 'Mono', fontSize: 26, color: c['text-muted'] },
      context,
    ),
  ]
  if (product !== null) {
    const sello = selloOf(product)
    body.push(
      h(
        'div',
        {
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          marginTop: 30,
          paddingTop: 22,
          borderTop: `2px solid ${c.text}`,
        },
        [
          h(
            'div',
            {
              display: 'flex',
              padding: '2px 12px',
              border: `2px ${product.universal ? 'dashed' : 'solid'} ${c.primary}`,
              borderRadius: 2,
              color: c.primary,
              fontFamily: 'Next',
              fontSize: 20,
            },
            sello,
          ),
          h('div', { display: 'flex', fontFamily: 'Mono', fontWeight: 600, fontSize: 44, color: c.text }, formatMxn(product.priceCents)),
        ],
      ),
    )
  }
  // Remate dentado de la hoja: semicírculos del color del lienzo sobre el borde inferior.
  const dientes = h(
    'div',
    { display: 'flex', justifyContent: 'space-between', position: 'absolute', left: 4, right: 4, bottom: -7, height: 14 },
    Array.from({ length: 32 }, () => h('div', { width: 14, height: 14, borderRadius: 7, backgroundColor: c.bg })),
  )
  const hoja = h(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      // 760 px con bordes y relleno: el contenido queda en el cuadrado central (x de 293 a 907).
      boxSizing: 'border-box',
      width: 760,
      padding: '40px 72px 56px',
      backgroundColor: c.surface,
      border: `1px solid ${c.border}`,
      borderBottom: 'none',
    },
    [...body, dientes],
  )
  const tree = h(
    'div',
    { display: 'flex', alignItems: 'center', justifyContent: 'center', width: WIDTH, height: HEIGHT, backgroundColor: c.bg },
    hoja,
  )
  return satori(tree as never, { width: WIDTH, height: HEIGHT, fonts: fonts() })
}

let wasmReady: Promise<void> | null = null
function ensureWasm(): Promise<void> {
  wasmReady ??= initWasm(readFileSync(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm')))
  return wasmReady
}

async function png(svg: string): Promise<Uint8Array> {
  await ensureWasm()
  return new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng()
}

/** Escribe `portada.png`, `catalogo.png` y, con datos de prueba, `productos/<slug>.png`; sin ellos borra `productos/`. */
export async function generateOgImages({ outDir, withDemo }: { outDir: string; withDemo: boolean }): Promise<void> {
  mkdirSync(outDir, { recursive: true })
  for (const card of ['portada', 'catalogo'] as const) writeFileSync(join(outDir, `${card}.png`), await png(await cardSvg(card)))
  const dir = join(outDir, 'productos')
  rmSync(dir, { recursive: true, force: true })
  if (!withDemo) return
  mkdirSync(dir, { recursive: true })
  for (const p of catalogoDemo.products.filter((x) => x.active)) {
    writeFileSync(join(dir, `${p.slug}.png`), await png(await cardSvg(p)))
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const withDemo = process.argv.includes('--demo') || process.env.CLOUDFLARE_ENV === 'staging'
  await generateOgImages({ outDir: join(ROOT, 'public/og'), withDemo })
  console.log(`og-images: imágenes al compartir en public/og (${withDemo ? 'con' : 'sin'} datos de prueba).`)
}
