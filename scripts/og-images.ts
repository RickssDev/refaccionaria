// Imágenes al compartir (specs 002 CA6, 003 CA8 y 006 CA9; system.md → Tarjeta para compartir): la
// general, que usan la portada y el catálogo, y, con datos de prueba, una por producto activo. Se dibujan
// con satori y resvg desde scripts/seed/catalogo-demo.ts, sin base de datos (/analyze A11), con los colores
// de tokens.css, las letras y los dibujos del sitio, y las siluetas de scripts/assets/ (en PNG: satori no
// dibuja WebP). Sin datos de prueba (producción) queda solo la general (/analyze A12).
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

/** Colores de `tokens.css` por nombre (`bg`, `bar`, `sol-1`…): la tarjeta no inventa ninguno (P21). */
function tokenColors(): Record<string, string> {
  const css = readFileSync(join(ROOT, 'public/styles/tokens.css'), 'utf8')
  return Object.fromEntries([...css.matchAll(/--(?:color-([\w-]+)|(sol-\d)):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1] ?? m[2] ?? '', m[3] ?? '']))
}

const font = (file: string) => readFileSync(join(ROOT, 'public/fonts', file))

function fonts() {
  return [
    { name: 'Saira', data: font('saira-latin-800-normal.woff'), weight: 800 as const, style: 'normal' as const },
    { name: 'Next', data: font('atkinson-hyperlegible-next-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
    { name: 'Next', data: font('atkinson-hyperlegible-next-latin-700-normal.woff'), weight: 700 as const, style: 'normal' as const },
    { name: 'Mono', data: font('atkinson-hyperlegible-mono-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
  ]
}

type Node = { type: string; props: Record<string, unknown> & { style?: Record<string, unknown>; children?: unknown } }
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } })

/** Imagen del repositorio, incrustada. */
function img(file: string, style: { width: number; height: number } & Record<string, unknown>): Node {
  const type = file.endsWith('.svg') ? 'svg+xml' : 'png'
  const src = `data:image/${type};base64,${readFileSync(join(ROOT, file)).toString('base64')}`
  return { type: 'img', props: { src, width: style.width, height: style.height, style } }
}

/** Banda a todo lo ancho. */
const band = (color: string | undefined, top: number, height: number, children?: unknown): Node =>
  h('div', { display: 'flex', position: 'absolute', left: 0, top, width: WIDTH, height, backgroundColor: color }, children)

/** Etiqueta con nombres de marca y modelo: "Le queda a Italika FT150 2019–2024". */
function quedaA(p: DemoProduct): string {
  if (p.universal) return 'Universal: revisa la medida'
  const first = p.compat[0]
  if (first === undefined) return ''
  const [brandSlug, modelSlug] = first.model.split('/')
  const brand = catalogoDemo.brands.find((b) => b.slug === brandSlug)
  const model = brand?.models.find((m) => m.slug === modelSlug)
  const years = first.yearFrom === first.yearTo ? `${first.yearFrom}` : `${first.yearFrom}–${first.yearTo}`
  return `Le queda a ${brand?.name ?? ''} ${model?.name ?? ''} ${years}`
}

/** Tarjeta: la general o la de un producto. */
export type Card = 'general' | DemoProduct

type General = { brand: string; lema: string; title: string }
type Pieza = General & { partNumber: string; queda: string; universal: boolean; price: string; drawing: string }

/** Lo que dice una tarjeta. El título de la general es el de la portada. */
export function cardContent(card: 'general'): General
export function cardContent(card: DemoProduct): Pieza
export function cardContent(card: Card): General | Pieza {
  const base = { brand: NEGOCIO.nombre, lema: NEGOCIO.lema }
  if (card === 'general') return { ...base, title: 'Refacciones para tu moto y cuatrimoto' }
  const category = catalogoDemo.categories.find((c) => c.slug === card.category)
  return {
    ...base,
    title: card.name,
    partNumber: card.partNumber,
    queda: quedaA(card),
    universal: card.universal,
    price: formatMxn(card.priceCents),
    drawing: card.image ?? `/img/categorias/${category?.drawing ?? ''}.svg`,
  }
}

/** SVG de una tarjeta. */
export async function cardSvg(card: Card): Promise<string> {
  const c = tokenColors()
  const { brand, lema } = cardContent('general')
  const pie = band(
    c.bar,
    524,
    106,
    h('div', { display: 'flex', alignItems: 'center', width: WIDTH, padding: '0 72px', color: c['on-bar'] }, [
      img('public/favicon.svg', { width: 60, height: 60 }),
      h('div', { display: 'flex', marginLeft: 18, fontFamily: 'Saira', fontWeight: 800, fontSize: 42 }, brand),
      h('div', { display: 'flex', marginLeft: 'auto', fontFamily: 'Next', fontSize: 28, color: c['on-bar-muted'] }, lema),
    ]),
  )
  const body = card === 'general' ? general(c) : pieza(c, cardContent(card))
  const tree = h('div', { display: 'flex', position: 'relative', width: WIDTH, height: HEIGHT, backgroundColor: c.bg }, [...body, pie])
  return satori(tree as never, { width: WIDTH, height: HEIGHT, fonts: fonts() })
}

/** El cielo de la portada: franjas, moto y cerro, con el título a la izquierda. */
function general(c: Record<string, string>): Node[] {
  return [
    band(c['sol-1'], 0, 240),
    band(c['sol-2'], 240, 164),
    band(c['sol-3'], 404, 100),
    band(c['sol-4'], 504, 20),
    img('scripts/assets/salto.png', { position: 'absolute', left: 752, top: 44, width: 364, height: 370 }),
    img('scripts/assets/cerro.png', { position: 'absolute', left: 0, top: 406, width: WIDTH, height: 120 }),
    h(
      'div',
      { display: 'flex', position: 'absolute', left: 72, top: 72, width: 680, fontFamily: 'Saira', fontWeight: 800, fontSize: 84, lineHeight: 1.02, color: c.text },
      cardContent('general').title,
    ),
  ]
}

/** La tarjeta de pieza en grande: dibujo sobre gris a la izquierda y sus datos a la derecha. */
function pieza(c: Record<string, string>, p: Pieza): Node[] {
  const datos: Node[] = [
    h('div', { display: 'flex', fontFamily: 'Saira', fontWeight: 800, fontSize: p.title.length > 32 ? 46 : 58, lineHeight: 1.08 }, p.title),
    h('div', { display: 'flex', marginTop: 14, fontFamily: 'Mono', fontSize: 28, color: c['text-muted'] }, p.partNumber),
  ]
  if (p.queda !== '') {
    datos.push(
      h(
        'div',
        {
          display: 'flex',
          alignSelf: 'flex-start',
          marginTop: 26,
          padding: '10px 18px',
          borderRadius: 6,
          backgroundColor: p.universal ? c['surface-2'] : c['sol-1'],
          fontFamily: 'Next',
          fontWeight: p.universal ? 400 : 700,
          fontSize: 28,
        },
        p.queda,
      ),
    )
  }
  datos.push(h('div', { display: 'flex', marginTop: 30, fontFamily: 'Saira', fontWeight: 800, fontSize: 72, lineHeight: 1 }, p.price))
  return [
    h('div', { display: 'flex', position: 'absolute', left: 0, top: 0, width: 460, height: 500, backgroundColor: c['surface-2'] }, img(`public${p.drawing}`, { width: 340, height: 340, margin: 'auto' })),
    h('div', { display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', left: 508, top: 0, width: 620, height: 500, color: c.text }, datos),
    ...[1, 2, 3, 4].map((n, i) => band(c[`sol-${n}`], 500 + i * 6, 6)),
  ]
}

let wasmReady: Promise<void> | null = null
function ensureWasm(): Promise<void> {
  wasmReady ??= initWasm(readFileSync(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm')))
  return wasmReady
}

/** PNG de una tarjeta. */
export async function cardPng(card: Card): Promise<Uint8Array> {
  const svg = await cardSvg(card)
  await ensureWasm()
  return new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng()
}

/** Escribe la general en `portada.png` y `catalogo.png` y, con datos de prueba, `productos/<slug>.png`; sin ellos borra `productos/`. */
export async function generateOgImages({ outDir, withDemo }: { outDir: string; withDemo: boolean }): Promise<void> {
  mkdirSync(outDir, { recursive: true })
  const general = await cardPng('general')
  for (const name of ['portada', 'catalogo']) writeFileSync(join(outDir, `${name}.png`), general)
  const dir = join(outDir, 'productos')
  rmSync(dir, { recursive: true, force: true })
  if (!withDemo) return
  mkdirSync(dir, { recursive: true })
  for (const p of catalogoDemo.products.filter((x) => x.active)) writeFileSync(join(dir, `${p.slug}.png`), await cardPng(p))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const withDemo = process.argv.includes('--demo') || process.env.CLOUDFLARE_ENV === 'staging'
  await generateOgImages({ outDir: join(ROOT, 'public/og'), withDemo })
  console.log(`og-images: imágenes al compartir en public/og (${withDemo ? 'con' : 'sin'} datos de prueba).`)
}
