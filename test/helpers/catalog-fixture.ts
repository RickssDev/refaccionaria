import { env } from 'cloudflare:test'
import { createApp } from '../../src/server/app'
import type { Bindings } from '../../src/server/env'
import { searchKey } from '../../src/shared/domain/normalize'
import { catalogoDemo } from '../../scripts/seed/catalogo-demo'
import { NEGOCIO, type Negocio } from '../../src/shared/config/negocio'
import { BASE, testEnv } from './test-env'

// Datos de prueba del catálogo (spec 003) cargados en la D1 de las pruebas, más tres productos
// que los datos de prueba no traen: uno inactivo, uno con marcado en el nombre y uno real (no de prueba).

const NOW = '2026-12-15T00:00:00.000Z'

/** Productos extra del fixture. */
export const EXTRA = {
  inactive: { id: '019b2000-0000-7000-8000-00000000f001', slug: 'pieza-retirada', name: 'Pieza retirada', part: 'INACT-1', costCents: 77777 },
  xss: { id: '019b2000-0000-7000-8000-00000000f002', slug: 'pieza-marcado', name: 'Balata </script><script>alert(1)</script>', part: 'XSS-1' },
  real: { id: '019b2000-0000-7000-8000-00000000f003', slug: 'pieza-real', name: 'Balata de la tienda', part: 'REAL-1' },
} as const

/** Número de WhatsApp de la configuración y el enlace que deben llevar las páginas. */
export const WHATSAPP_NUMBER = NEGOCIO.whatsapp
export const waLink = (message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
export const WA_GENERIC = 'Hola, busco una refacción para mi moto'

/** Otro negocio válido, sin ningún dato en común con la configuración: lo que se vea de aquí salió de ella (002 CA5). */
export const OTRO_NEGOCIO = {
  whatsapp: '526640001122',
  telefono: { texto: '664 000 1133', internacional: '+526640001133' },
  direccion: { calle: 'Avenida Ejemplo 45', colonia: 'Las Lomas', ciudad: 'Tijuana', estado: 'Baja California', cp: '22000' },
  horario: [{ dias: ['Tuesday', 'Wednesday'], texto: 'Martes a miércoles', abre: '07:30', cierra: '12:15' }],
  promesas: [
    { titulo: 'Primera promesa distinta', detalle: 'Detalle distinto de la primera promesa.' },
    { titulo: 'Segunda promesa distinta', detalle: 'Detalle distinto de la segunda promesa.' },
    { titulo: 'Tercera promesa distinta', detalle: 'Detalle distinto de la tercera promesa.' },
  ],
} satisfies Partial<Negocio>

export const SITE = 'https://refaccionaria.example'

function productRow(p: {
  id: string
  slug: string
  name: string
  part: string
  category: string
  price: number
  cost?: number | null
  universal?: boolean
  active?: boolean
  demo?: boolean
  image?: string | null
  imageAlt?: string | null
  partBrand?: string | null
  description?: string | null
}) {
  return env.DB.prepare(
    `INSERT INTO products (id, slug, name, name_key, part_number, part_key, part_brand, category_id, price_cents,
       cost_cents, description, image_path, image_alt, is_universal, active, is_demo, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT id FROM categories WHERE slug = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    p.id,
    p.slug,
    p.name,
    searchKey(p.name),
    p.part,
    searchKey(p.part),
    p.partBrand ?? null,
    p.category,
    p.price,
    p.cost ?? null,
    p.description ?? null,
    p.image ?? null,
    p.imageAlt ?? null,
    p.universal ? 1 : 0,
    p.active === false ? 0 : 1,
    p.demo === false ? 0 : 1,
    NOW,
    NOW,
  )
}

let movementSeq = 0
function movement(productId: string, kind: string, quantity: number, demo = true, createdAt = NOW) {
  movementSeq += 1
  const id = `019b2000-0000-7000-8000-${String(movementSeq).padStart(12, '0')}`
  return env.DB.prepare(
    'INSERT INTO inventory_movements (id, product_id, kind, quantity, reason, is_demo, created_at) VALUES (?, ?, ?, ?, NULL, ?, ?)',
  ).bind(id, productId, kind, quantity, demo ? 1 : 0, createdAt)
}

/** Carga los datos de prueba y los productos extra en la D1 de este archivo de pruebas. */
export async function loadCatalogFixture(): Promise<void> {
  const d = catalogoDemo
  const stmts: D1PreparedStatement[] = []
  for (const c of d.categories) {
    stmts.push(
      env.DB.prepare('INSERT INTO categories (id, slug, name, title, drawing, sort) VALUES (?, ?, ?, ?, ?, ?)').bind(
        c.id,
        c.slug,
        c.name,
        c.title,
        c.drawing,
        c.sort,
      ),
    )
  }
  for (const b of d.brands) {
    stmts.push(env.DB.prepare('INSERT INTO moto_brands (id, slug, name) VALUES (?, ?, ?)').bind(b.id, b.slug, b.name))
    for (const m of b.models) {
      stmts.push(
        env.DB.prepare(
          'INSERT INTO moto_models (id, brand_id, slug, name, year_from, year_to) VALUES (?, ?, ?, ?, ?, ?)',
        ).bind(m.id, b.id, m.slug, m.name, m.yearFrom, m.yearTo),
      )
    }
  }
  for (const p of d.products) {
    stmts.push(
      productRow({
        id: p.id,
        slug: p.slug,
        name: p.name,
        part: p.partNumber,
        category: p.category,
        price: p.priceCents,
        cost: p.costCents,
        universal: p.universal,
        active: p.active,
        image: p.image,
        imageAlt: p.imageAlt,
        partBrand: p.partBrand,
        description: p.description,
      }),
    )
    for (const c of p.compat) {
      const [brandSlug, modelSlug] = c.model.split('/')
      stmts.push(
        env.DB.prepare(
          `INSERT INTO product_compat (product_id, model_id, year_from, year_to)
           VALUES (?, (SELECT m.id FROM moto_models m JOIN moto_brands b ON b.id = m.brand_id WHERE b.slug = ? AND m.slug = ?), ?, ?)`,
        ).bind(p.id, brandSlug, modelSlug, c.yearFrom, c.yearTo),
      )
    }
    for (const m of p.movements) stmts.push(movement(p.id, m.kind, m.quantity))
  }

  stmts.push(
    productRow({ ...EXTRA.inactive, category: 'balatas', price: 50000, cost: EXTRA.inactive.costCents, active: false }),
    movement(EXTRA.inactive.id, 'entrada', 9),
    productRow({ ...EXTRA.xss, category: 'balatas', price: 10000 }),
    movement(EXTRA.xss.id, 'entrada', 1),
    // Con compatibilidad, como toda pieza no universal del catálogo (añadido en T043).
    env.DB.prepare(
      `INSERT INTO product_compat (product_id, model_id, year_from, year_to)
       VALUES (?, (SELECT m.id FROM moto_models m JOIN moto_brands b ON b.id = m.brand_id WHERE b.slug = 'italika' AND m.slug = 'ft125'), 2018, 2023)`,
    ).bind(EXTRA.xss.id),
    productRow({ ...EXTRA.real, category: 'balatas', price: 21000, demo: false, partBrand: 'Genérica', description: 'Balata de la tienda para pruebas de producción.' }),
    movement(EXTRA.real.id, 'entrada', 2, false),
    env.DB.prepare(
      `INSERT INTO product_compat (product_id, model_id, year_from, year_to)
       VALUES (?, (SELECT m.id FROM moto_models m JOIN moto_brands b ON b.id = m.brand_id WHERE b.slug = 'italika' AND m.slug = 'ft150'), 2019, 2024)`,
    ).bind(EXTRA.real.id),
  )
  await env.DB.batch(stmts)
}

/**
 * Piezas para probar el orden de la búsqueda "bd ft150" (/review R7): sus nombres ordenan antes que
 * "Balatas delanteras", así que el orden alfabético no basta para dejar la exacta primero. Una tiene el
 * texto como prefijo del nº de parte (BD-FT1500) y la otra, que ordena antes por nombre, lo contiene
 * sin ser prefijo (XBD-FT150): solo el orden por prefijo pone BD-FT1500 delante.
 */
export const SEARCH_ORDER = {
  prefix: { id: '019b2000-0000-7000-8000-00000000f004', slug: 'aab-prefijo', name: 'Aab pieza de prefijo', part: 'BD-FT1500' },
  contains: { id: '019b2000-0000-7000-8000-00000000f005', slug: 'aaa-contiene', name: 'Aaa pieza que contiene', part: 'XBD-FT150' },
} as const

/** Añade las piezas de `SEARCH_ORDER`, disponibles y universales. Solo para las pruebas de orden. */
export async function addSearchOrderFixture(): Promise<void> {
  await env.DB.batch(
    Object.values(SEARCH_ORDER).flatMap((p) => [productRow({ ...p, category: 'balatas', price: 10000, universal: true }), movement(p.id, 'entrada', 3)]),
  )
}

/** Pieza con dos rangos de años del mismo modelo, el más viejo primero (/review 002 R1). */
export const TWO_RANGES = { id: '019b2000-0000-7000-8000-00000000f007', slug: 'manubrio-dos-rangos', name: 'Manubrio de dos rangos', part: 'MAN-FT150' } as const

/** Añade la pieza de `TWO_RANGES`. Aparte del resto: cambiaría los conteos del catálogo. */
export async function addTwoRangesFixture(): Promise<void> {
  const compat = (from: number, to: number) =>
    env.DB.prepare(
      `INSERT INTO product_compat (product_id, model_id, year_from, year_to)
       VALUES (?, (SELECT m.id FROM moto_models m JOIN moto_brands b ON b.id = m.brand_id WHERE b.slug = 'italika' AND m.slug = 'ft150'), ?, ?)`,
    ).bind(TWO_RANGES.id, from, to)
  await env.DB.batch([productRow({ ...TWO_RANGES, category: 'cables', price: 10000 }), movement(TWO_RANGES.id, 'entrada', 3), compat(2015, 2017), compat(2019, 2024)])
}

export type Sale = { slug: string; units: number; kind?: 'venta' | 'cancelacion' | 'devolucion'; daysAgo?: number }

/**
 * Registra ventas (o su cancelación o devolución) con fecha relativa a `now`, para "Lo que más se pide"
 * (spec 002, CA4). Cada venta va con una entrada igual: la existencia no cambia.
 */
export async function addSales(sales: Sale[], now: Date = new Date()): Promise<void> {
  const stmts: D1PreparedStatement[] = []
  for (const { slug, units, kind = 'venta', daysAgo = 1 } of sales) {
    const row = await env.DB.prepare('SELECT id FROM products WHERE slug = ?').bind(slug).first<{ id: string }>()
    if (row === null) throw new Error(`no hay producto ${slug}`)
    const at = new Date(now.getTime() - daysAgo * 86_400_000).toISOString()
    if (kind === 'venta') stmts.push(movement(row.id, 'entrada', units, true, at), movement(row.id, 'venta', -units, true, at))
    else stmts.push(movement(row.id, kind, units, true, at))
  }
  await env.DB.batch(stmts)
}

/** Pieza con marcado en el nombre, el nº de parte y el modelo de su compatibilidad (spec 002, CA8). */
export const MARKUP = {
  id: '019b2000-0000-7000-8000-00000000f006',
  slug: 'pieza-marcado-total',
  name: 'Balero </script><script>alert(1)</script>',
  part: '"><img src=x onerror=alert(2)>',
  model: '<b onclick=alert(3)>Moto</b>',
} as const

/** Añade la pieza de `MARKUP`, real y disponible. Aparte del resto: cambiaría los conteos del catálogo. */
export async function addMarkupFixture(): Promise<void> {
  const modelId = '019b2000-0000-7000-8000-00000000f106'
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO moto_models (id, brand_id, slug, name, year_from, year_to) VALUES (?, (SELECT id FROM moto_brands WHERE slug = 'italika'), 'moto-marcado', ?, 2018, 2023)",
    ).bind(modelId, MARKUP.model),
    productRow({ ...MARKUP, category: 'baleros', price: 12300, demo: false }),
    movement(MARKUP.id, 'entrada', 5, false),
    env.DB.prepare('INSERT INTO product_compat (product_id, model_id, year_from, year_to) VALUES (?, ?, 2018, 2023)').bind(MARKUP.id, modelId),
  ])
}

/** Marca todos los productos como reales (no de prueba), para probar producción con muchos productos. */
export async function markAllReal(): Promise<void> {
  await env.DB.prepare('UPDATE products SET is_demo = 0').run()
}

/** Respuesta de la app y su HTML. */
export async function get(path: string, vars: Partial<Bindings> = {}) {
  const res = await createApp().request(`${BASE}${path}`, { redirect: 'manual' }, testEnv(vars))
  return { res, html: await res.text() }
}

/** Producción con URL del sitio configurada. */
export const PROD: Partial<Bindings> = { ENVIRONMENT: 'production', SITE_URL: SITE }

/** Texto visible aproximado: sin etiquetas, con entidades decodificadas y espacios colapsados. */
export function text(html: string): string {
  return decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

export function decode(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&amp;/g, '&')
}

/** Etiquetas de apertura `<tag …>` del HTML. */
export function tags(html: string, tag: string): string[] {
  return html.match(new RegExp(`<${tag}\\b[^>]*>`, 'gi')) ?? []
}

/** Valor decodificado de un atributo de una etiqueta de apertura, o `null`. */
export function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))
  return m?.[1] === undefined ? null : decode(m[1])
}

/** Bloques `<li class="renglon…">…</li>` del listado, en orden. */
/** Tarjetas de pieza de un listado (006): cada `<li>` es un solo enlace. */
export function tarjetas(html: string): string[] {
  return html.match(/<li><a class="tarjeta[^"]*"[\s\S]*?<\/li>/g) ?? []
}

/** Renglones de la portada, hasta que se rediseñe (T040). */
export function renglones(html: string): string[] {
  return html.match(/<li class="renglon[^"]*"[\s\S]*?<\/li>/g) ?? []
}

/** Opciones `value` de un `<select name="…">`. */
export function options(html: string, name: string): string[] {
  const select = html.match(new RegExp(`<select[^>]*name="${name}"[^>]*>([\\s\\S]*?)</select>`))?.[1] ?? ''
  return tags(select, 'option')
    .map((o) => attr(o, 'value') ?? '')
    .filter((v) => v !== '')
}

/** Contenido de `<meta name|property="…" content="…">`. */
export function meta(html: string, key: string): string | null {
  const tag = tags(html, 'meta').find((t) => attr(t, 'name') === key || attr(t, 'property') === key)
  return tag ? attr(tag, 'content') : null
}

export function canonical(html: string): string | null {
  const tag = tags(html, 'link').find((t) => attr(t, 'rel') === 'canonical')
  return tag ? attr(tag, 'href') : null
}

export function title(html: string): string | null {
  const m = html.match(/<title>([\s\S]*?)<\/title>/)
  return m?.[1] === undefined ? null : decode(m[1])
}

export function h1s(html: string): string[] {
  return (html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) ?? []).map(text)
}

/** Productos de los datos de prueba por slug. */
export function demoProduct(slug: string) {
  const p = catalogoDemo.products.find((x) => x.slug === slug)
  if (!p) throw new Error(`no hay producto de prueba ${slug}`)
  return p
}

/** Cantidad disponible de un producto de prueba (suma de sus movimientos). */
export function demoStock(slug: string): number {
  return demoProduct(slug).movements.reduce((n, m) => n + m.quantity, 0)
}
