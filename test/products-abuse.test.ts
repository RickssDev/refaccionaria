import { env } from 'cloudflare:test'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { EXTRA, MARKUP, addMarkupFixture, h1s, loadCatalogFixture, text } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, auditOf, filas, interruptedDb, pieceOf, productsSite } from './helpers/products'

// Spec 007, CA12 y CA13 (TM1, TM2, TM4, TM5, TM12): lo que no debe poderse.

let site: ProductsSite
const lines: string[] = []
beforeAll(async () => {
  await loadCatalogFixture()
  await addMarkupFixture()
  await addPiece({ slug: 'cien-por-ciento', name: 'Limpiador 100% puro', part: 'L_1' })
  site = await productsSite()
})
afterEach(() => {
  vi.restoreAllMocks()
  lines.length = 0
})
const listen = () => vi.spyOn(console, 'log').mockImplementation((l: unknown) => void lines.push(String(l)))
const denied = () => lines.map((l) => JSON.parse(l) as { message: string; level: string; context?: unknown }).filter((l) => l.message === 'access.denied').map(({ level, context }) => ({ level, context }))

describe('un empleado no ve las ocultas ni abre un precio (TM2)', () => {
  it.each([
    ['/productos?ver=ocultas', '/productos'],
    ['/productos?precio=balatas-delanteras-ft150', '/productos'],
    [`/productos/${EXTRA.inactive.slug}`, '/productos/:slug'],
  ])('%s → 403 y queda en los registros', async (path, route) => {
    listen()
    const { res, html } = await site.page(path, 'empleado')
    expect(res.status).toBe(403)
    expect(h1s(html)).toEqual(['Esta página es solo para admin'])
    expect(html).not.toContain(EXTRA.inactive.name)
    expect(denied()).toEqual([{ level: 'warn', context: { route, reason: 'role' } }])
  })
  it('la lista no las cuenta ni las encuentra', async () => {
    const { html } = await site.page('/productos?q=pieza+retirada', 'empleado')
    expect(filas(html)).toHaveLength(0)
  })
  it.each(['cliente', null] as const)('%s no ve nada del panel', async (role) => {
    for (const path of ['/productos', '/productos/balatas-delanteras-ft150']) {
      const { res, html } = await site.page(path, role)
      expect(res.status).toBe(role === null ? 302 : 403)
      expect(text(html)).not.toMatch(/costo|\d piezas/i)
    }
  })
})

describe('texto literal (CA13; TM4, TM5)', () => {
  it.each(["' OR 1=1 --", '%', '_', '\\', "'; DROP TABLE products; --", '%%%%', '" onfocus="alert(1)'])('buscar %s no es una orden ni un comodín', async (q) => {
    const { res, html } = await site.page(`/productos?q=${encodeURIComponent(q)}`)
    expect(res.status).toBe(200)
    expect(filas(html).length).toBeLessThanOrEqual(1)
    // Un atributo de verdad, no el texto que va dentro de `value`.
    expect(html).not.toMatch(/<input(?:\s[\w-]+(?:="[^"]*")?)*\s+onfocus=/)
  })
  it('un comodín solo encuentra ese signo', async () => {
    expect(filas((await site.page('/productos?q=100%25')).html).map((f) => f.href)).toEqual(['/productos/cien-por-ciento'])
    expect(filas((await site.page('/productos?q=l_1')).html).map((f) => f.href)).toEqual(['/productos/cien-por-ciento'])
  })
  it('el marcado de una pieza o de la búsqueda se escribe, no se ejecuta', async () => {
    const pages = [
      await site.page(`/productos?q=${encodeURIComponent('<script>alert(1)</script>')}`),
      await site.page('/productos?q=xss'),
      await site.page(`/productos/${EXTRA.xss.slug}`),
      await site.page(`/productos/${MARKUP.slug}`),
      await site.page('/productos?ver=ocultas&q=%3Cimg+src=x+onerror=alert(1)%3E'),
    ]
    for (const { res, html } of pages) {
      expect(res.status).toBe(200)
      expect(html).not.toMatch(/<script>alert|<img[^>]*onerror|<\/title><script/i)
    }
    expect(h1s(pages[2]?.html ?? '')).toEqual([EXTRA.xss.name])
  })
})

it('los registros no llevan lo buscado, nombres ni costos (TM12)', async () => {
  listen()
  await site.page('/productos?q=busqueda-secreta')
  await site.page('/productos/balatas-delanteras-ft150')
  await site.page('/productos?ver=ocultas&q=busqueda-secreta', 'empleado')
  expect(lines.length).toBeGreaterThan(3)
  expect(lines.join('\n')).not.toMatch(/secreta|Balatas delanteras|111\.00|11100/)
})

describe('cambiar sin permiso (CA12; TM1, TM7)', () => {
  const OPS = [['precio', { precio: '1', version: '1' }], ['estado', { activa: '0', version: '1' }]] as const
  const SLUG = 'pieza-protegida'
  let id: string
  beforeAll(async () => {
    id = await addPiece({ slug: SLUG, price: 5000 })
  })
  const intacta = async () => {
    expect(await pieceOf(SLUG)).toMatchObject({ price_cents: 5000, active: 1, version: 1 })
    expect(await auditOf(id)).toEqual([])
  }

  it.each(OPS)('%s: empleado, cliente, sin sesión y otro sitio', async (op, fields) => {
    listen()
    const path = `/productos/${SLUG}/${op}`
    expect((await site.send(path, fields, 'empleado')).res.status).toBe(403)
    expect((await site.send(path, fields, 'cliente')).res.status).toBe(403)
    expect((await site.send(path, fields, null)).res.status).toBe(401)
    expect((await site.post(path, fields, { cookie: site.cookies.admin, origin: 'other' })).status).toBe(403)
    const route = `/productos/:slug/${op}`
    expect(denied().map((d) => d.context)).toEqual(['role', 'role', 'no_login', 'origin'].map((reason) => ({ route, reason })))
    await intacta()
  })

  // Pasó el control de la ruta, pero al guardar ya no es quien era: lo comprueba la transacción.
  it.each([
    ['perdió el rol', "UPDATE users SET role = 'empleado' WHERE id = ?"],
    ['se desactivó', 'UPDATE users SET active = 0 WHERE id = ?'],
    ['cerró su sesión', 'DELETE FROM sessions WHERE user_id = ?'],
  ])('a medio camino %s: no cambia nada', async (_, sql) => {
    for (const [op, fields] of OPS) {
      const otro = await productsSite({ bindings: { DB: interruptedDb(() => env.DB.prepare(sql).bind(otroId).run()) } })
      const otroId = otro.users.admin.id
      const { res } = await otro.send(`/productos/${SLUG}/${op}`, fields)
      expect([303, 409]).toContain(res.status)
      if (res.status === 303) expect(res.headers.get('Location')).toBe('/login')
    }
    await intacta()
  })
})
