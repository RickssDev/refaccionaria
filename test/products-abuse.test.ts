import { env } from 'cloudflare:test'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { EXTRA, MARKUP, addMarkupFixture, get, h1s, loadCatalogFixture, text } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, auditOf, compatOf, filas, interruptedDb, modelo, pieceOf, piecePages, productsSite } from './helpers/products'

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

describe('el formulario de la pieza (CA12, CA13)', () => {
  const nueva = { marca_nueva: 'Marca intrusa', modelo_nuevo: 'MI 1', desde_nueva: '2010', hasta_nueva: '2012' }
  const count = async () => env.DB.prepare('SELECT (SELECT COUNT(*) FROM products) AS p, (SELECT COUNT(*) FROM moto_models) AS m, (SELECT COUNT(*) FROM audit_events) AS a').first()

  it('ni empleado, ni cliente, ni sin sesión, ni otro sitio (TM1, TM7)', async () => {
    await addPiece({ slug: 'no-editable', price: 5000 })
    const before = await count()
    const valida = { nombre: 'Intrusa', parte: 'IN-1', tipo: 'balatas', precio: '1', version: '1', clave: '019b7004-0000-7000-8000-000000000001' }
    for (const path of ['/productos/nueva', '/productos/no-editable/editar']) {
      for (const fields of [{ ...valida }, { ...valida, ...nueva, accion: 'agregar-nueva' }]) {
        for (const role of ['empleado', 'cliente'] as const) expect((await site.send(path, fields, role)).res.status).toBe(403)
        expect((await site.send(path, fields, null)).res.status).toBe(401)
        expect((await site.post(path, fields, { cookie: site.cookies.admin, origin: 'other' })).status).toBe(403)
      }
      expect((await site.page(path, 'empleado')).res.status).toBe(403)
    }
    expect(await count()).toEqual(before)
    expect(await pieceOf('no-editable')).toMatchObject({ price_cents: 5000, version: 1 })
  })

  it.each([
    ['perdió el rol', "UPDATE users SET role = 'empleado' WHERE id = ?"],
    ['cerró su sesión', 'DELETE FROM sessions WHERE user_id = ?'],
  ])('a medio camino %s: ni pieza, ni edición, ni moto', async (_, sql) => {
    await addPiece({ slug: `a-medias-${sql.length}`, price: 5000 })
    const before = await count()
    const editar = `/productos/a-medias-${sql.length}/editar`
    for (const [path, accion] of [['/productos/nueva', 'guardar'], ['/productos/nueva', 'agregar-nueva'], [editar, 'guardar']] as const) {
      const otro = await productsSite({ bindings: { DB: interruptedDb(() => env.DB.prepare(sql).bind(id).run()) } })
      const id = otro.users.admin.id
      const form = await piecePages(otro).open(path)
      const { res } = await piecePages(otro).submit({ ...form, nombre: 'A medias', parte: 'AM', tipo: 'balatas', precio: '1', ...(accion === 'guardar' ? {} : nueva) }, path, accion)
      expect([303, 409]).toContain(res.status)
      if (res.status === 303) expect(res.headers.get('Location')).toBe('/login')
    }
    expect(await count()).toEqual(before)
  })

  it('marcado y comillas en cada campo se escriben, no se ejecutan (TM4)', async () => {
    const mal = '"><script>alert(1)</script><img src=x onerror=alert(1)>'
    const pages = piecePages(site)
    const campos = { nombre: `Mal ${mal}`, parte: "M'1\"><b>", marca: `${mal}`.slice(0, 60), descripcion: `</textarea></script>${mal}'); DROP TABLE products; --` }
    const moto = await pages.add({ ...campos, marca_nueva: '<b>Kaw"a', modelo_nuevo: '<script>x</script>', desde_nueva: '2010', hasta_nueva: '2012' }, 'agregar-nueva')
    expect(moto.res.status).toBe(200)
    expect(moto.form).toMatchObject(campos)
    const { res, html: error } = await pages.submit({ ...moto.form, precio: mal })
    expect(res.status).toBe(422)
    const saved = await pages.submit(moto.form)
    const slug = saved.res.headers.get('Location')?.split('/').at(-1) ?? ''
    expect(await pieceOf(slug)).toMatchObject({ name: campos.nombre, part_number: campos.parte, description: campos.descripcion })
    const html = [
      moto.html, error, (await site.page(`/productos/${slug}`)).html, (await site.page(`/productos/${slug}/editar`)).html, (await site.page('/productos?q=mal')).html,
      (await get(`/producto/${slug}`)).html, (await get('/buscar?q=mal')).html, (await get('/catalogo')).html,
    ]
    for (const [i, h] of html.entries()) expect(h, String(i)).not.toMatch(/<script>|<img[^>]*onerror|<b>Kaw|<\/textarea><\/script>/i)
  })

  it('lo que el formulario no ofrece se ignora (TM6)', async () => {
    const extra = { id: 'x', slug: 'direccion-mia', existencia: '99', stock: '99', active: '0', activa: '0', is_demo: '1', image_path: '/x.png', created_at: '1999' }
    await piecePages(site).add({ nombre: 'Con campos de más', parte: 'CM-1', ...extra, version: '50' })
    const row = await pieceOf('con-campos-de-mas')
    expect(row).toMatchObject({ active: 1, is_demo: 0, version: 1, image_path: null })
    await piecePages(site).edit('con-campos-de-mas', { ...extra, clave: '019b7004-0000-7000-8000-000000000009', marca: 'Z' })
    expect(await pieceOf('con-campos-de-mas')).toMatchObject({ id: row?.id, active: 1, is_demo: 0, version: 2, image_path: null })
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM inventory_movements WHERE product_id = ?').bind(row?.id).first<{ n: number }>())?.n).toBe(0)
  })

  it('tamaños: 32 KB aquí, 16 KB en los demás (TM11)', async () => {
    const pages = piecePages(site)
    expect((await pages.add({ descripcion: 'x'.repeat(20_000) })).res.status).toBe(422)
    expect((await pages.add({ descripcion: 'x'.repeat(33_000) })).res.status).toBe(413)
    expect((await site.send('/productos/balatas-delanteras-ft150/precio', { precio: '1', version: '1', x: 'x'.repeat(17_000) })).res.status).toBe(413)
  })

  it('motos y tipos que no existen, o de más, se rechazan (TM5, TM11)', async () => {
    const pages = piecePages(site)
    const ft = await modelo('ft150')
    const no = '019b7004-0000-7000-8000-0000000000ff'
    const before = await count()
    for (const [fields, campo] of [
      [{ elegidas: `${no}:2010-2012` }, 'elegidas'],
      [{ elegidas: `${ft.id}:1951-1952` }, 'elegidas'],
      [{ elegidas: `${ft.id}:2019-2020,${ft.id}:2020-2021` }, 'elegidas'],
      [{ elegidas: "' OR 1=1 --" }, 'elegidas'],
      [{ elegidas: Array.from({ length: 61 }, () => `${ft.id}:2019-2019`).join(',') }, 'elegidas'],
      [{ moto: no }, 'moto'],
      [{ moto: "x' OR 1=1" }, 'moto'],
      [{ tipo: 'no-existe' }, 'tipo'],
      [{ tipo: "balatas' --" }, 'tipo'],
    ] as [Record<string, string>, string][]) {
      const { res, errores } = await pages.add(fields)
      expect([res.status, Object.keys(errores)], JSON.stringify(fields).slice(0, 80)).toEqual([422, [campo]])
    }
    expect((await pages.add({}, 'borrar-todo')).res.status).toBe(422)
    expect((await pages.submit({ nombre: 'Sin clave', parte: 'SC', tipo: 'balatas', precio: '1' })).res.status).toBe(422)
    expect(await count()).toEqual(before)
  })

  it('la moto elegida de un modelo real sí se guarda', async () => {
    const ft = await modelo('ft150')
    await piecePages(site).add({ nombre: 'Control', parte: 'CTRL', elegidas: `${ft.id}:2019-2020` })
    expect(await compatOf((await pieceOf('control'))?.id ?? '')).toEqual(['ft150:2019-2020'])
  })
})
