import { beforeAll, describe, expect, it } from 'vitest'
import { attr, loadCatalogFixture, tags, text } from './helpers/catalog-fixture'
import { cookieOf } from './helpers/auth'
import { type ProductsSite, addPiece, auditOf, filas, hrefs, main, pieceOf, productsSite } from './helpers/products'

// Spec 007, CA6 y CA7: cambiar un precio desde la lista.

let site: ProductsSite
let n = 0
let slug: string
beforeAll(async () => {
  await loadCatalogFixture()
  site = await productsSite()
})
/** Pieza nueva de $185.00 que costó $111.00. */
const nueva = async () => {
  slug = `precio-${++n}`
  return addPiece({ slug, name: `Pieza de precio ${n}`, price: 18_500, cost: 11_100 })
}
const guardar = (precio: string, extra: Record<string, string> = {}) => site.send(`/productos/${slug}/precio`, { precio, version: '1', ...extra })
const campo = (html: string, name: string) => tags(main(html), 'input').filter((i) => attr(i, 'name') === name).at(-1) ?? ''
const NOTICE = '__Host-aviso'
/** Página a la que lleva la respuesta, con su aviso. */
async function seguir(res: Response) {
  expect(res.status).toBe(303)
  const to = res.headers.get('Location') ?? ''
  const notice = cookieOf(res, NOTICE)
  const page = await site.get(to, { cookie: [site.cookies.admin, notice].filter(Boolean).join('; ') })
  return { to, page, html: await page.text() }
}

it('cada pieza lleva a cambiar su precio, con los filtros de la lista', async () => {
  await nueva()
  const { html } = await site.page('/productos?q=pieza+de+precio')
  expect(hrefs(html)).toContain(`/productos?q=pieza+de+precio&precio=${slug}#${slug}`)
  expect(text(html)).toContain(`Cambiar precio de Pieza de precio ${n}`)
})

it('se abre en su lugar, con el precio actual a la vista y en el campo', async () => {
  await nueva()
  const { html } = await site.page(`/productos?q=pieza+de+precio&precio=${slug}`)
  const abierta = filas(html).find((f) => f.html.includes('<form'))
  expect(abierta?.href).toBe(`/productos/${slug}`)
  expect(abierta?.text).toContain('$185.00')
  expect(attr(campo(html, 'precio'), 'value')).toBe('185.00')
  expect(campo(html, 'precio')).toMatch(/\sautofocus/)
  expect(attr(campo(html, 'version'), 'value')).toBe('1')
  expect(main(html)).toMatch(/href="\/productos\?q=pieza\+de\+precio(#[a-z0-9-]+)?"[^>]*>Cancelar</)
  expect((html.match(/class="precio-form"/g) ?? []).length).toBe(1)
})

it('una pieza que no está en esa página se muestra igual; una que no existe se ignora', async () => {
  await nueva()
  expect(filas((await site.page(`/productos?q=bujia&precio=${slug}`)).html)[0]?.href).toBe(`/productos/${slug}`)
  const { res, html } = await site.page('/productos?precio=no-existe')
  expect(res.status).toBe(200)
  expect(html).not.toContain('precio-form')
})

it('guarda, vuelve a la lista con sus filtros y dice antes y ahora una sola vez', async () => {
  await nueva()
  const { res } = await guardar('1,299.5', { q: 'pieza', tipo: 'balatas', pagina: '1', ver: '' })
  const { to, html } = await seguir(res)
  expect(to).toBe('/productos?q=pieza&tipo=balatas')
  expect(text(main(html))).toContain(`Precio guardado. Pieza de precio ${n}: antes $185.00, ahora $1,299.50.`)
  expect(await pieceOf(slug)).toMatchObject({ price_cents: 129_950, cost_cents: 11_100, version: 2 })
  expect(text(main((await site.page(to)).html))).not.toContain('Precio guardado')
})

it('el aviso se gasta al verlo', async () => {
  await nueva()
  const { page } = await seguir((await guardar('200')).res)
  expect(page.headers.getSetCookie().join()).toMatch(/__Host-aviso=;[^,]*Max-Age=0/)
})

it('el mismo precio no escribe nada', async () => {
  const id = await nueva()
  const { html } = await seguir((await guardar('185')).res)
  expect(text(main(html))).toContain('No cambió nada')
  expect((await pieceOf(slug))?.version).toBe(1)
  expect(await auditOf(id)).toEqual([])
})

describe('por debajo del costo (CA6)', () => {
  it('avisa sin guardar, y guarda a la segunda', async () => {
    await nueva()
    const primera = await guardar('100', { q: 'pieza' })
    expect(primera.res.status).toBe(200)
    expect(text(main(primera.html))).toContain('Queda por debajo del costo, $111.00.')
    expect(text(main(primera.html))).toContain('Guardar de todos modos')
    expect((await pieceOf(slug))?.price_cents).toBe(18_500)
    const input = campo(primera.html, 'precio')
    expect(attr(input, 'value')).toBe('100')
    const aviso = attr(input, 'aria-describedby') ?? ''
    expect(primera.html).toMatch(new RegExp(`<p class="ojo" id="${aviso}" role="alert"`))
    const vistos = attr(campo(primera.html, 'vistos'), 'value') ?? ''
    // Otro importe bajo avisa de nuevo.
    expect((await guardar('99', { vistos })).res.status).toBe(200)
    expect((await guardar('100', { vistos })).res.status).toBe(303)
    expect((await pieceOf(slug))?.price_cents).toBe(10_000)
  })
  it('igual al costo, o sin costo, no avisa', async () => {
    await nueva()
    expect((await guardar('111')).res.status).toBe(303)
    slug = 'precio-sin-costo'
    await addPiece({ slug, price: 5000 })
    expect((await guardar('0.01')).res.status).toBe(303)
  })
})

describe('importes que no valen (CA7)', () => {
  it.each([
    ['', 'Escribe el precio de venta.'],
    ['0', 'El precio debe ser mayor a cero.'],
    ['-5', 'El precio debe ser mayor a cero.'],
    ['1.555', 'Usa hasta dos decimales.'],
    ['185,50', 'por ejemplo 1,234.50'],
    ['1000000', 'El máximo es $999,999.99.'],
    ['"><b>x', 'por ejemplo 1,234.50'],
  ])('%j conserva lo escrito y dice qué hacer', async (precio, error) => {
    await nueva()
    const { res, html } = await guardar(precio)
    expect(res.status).toBe(422)
    const input = campo(html, 'precio')
    expect(attr(input, 'value') ?? '').toBe(precio)
    expect(attr(input, 'aria-invalid')).toBe('true')
    expect(attr(input, 'aria-describedby')).toBe('precio-error')
    expect(text(main(html))).toContain(error)
    expect((await pieceOf(slug))?.price_cents).toBe(18_500)
  })
  it('una versión que no es número tampoco guarda', async () => {
    await nueva()
    expect((await guardar('200', { version: 'x' })).res.status).toBe(422)
    expect((await guardar('200', { version: '' })).res.status).toBe(422)
    expect((await pieceOf(slug))?.version).toBe(1)
  })
  it('una pieza que no existe → 404', async () => {
    slug = 'no-existe'
    expect((await guardar('200')).res.status).toBe(404)
  })
})

describe('el aviso no se fabrica (TM14)', () => {
  const con = async (value: string, path = '/productos') => {
    const res = await site.get(path, { cookie: `${site.cookies.admin}; ${NOTICE}=${encodeURIComponent(value)}` })
    expect(res.status).toBe(200)
    return text(main(await res.text()))
  }
  it('ni con la dirección ni con una cookie alterada', async () => {
    expect(text(main((await site.page('/productos?aviso=precio&de=x')).html))).not.toContain('Precio guardado')
    for (const bad of ['{"kind":"precio","name":"x","before":-1,"after":5}', '{"kind":"precio","name":"x","before":"1","after":5}', '{"kind":"precio"', 'precio', '[]', '{"kind":"otro","name":"x"}']) {
      expect(await con(bad), bad).not.toMatch(/guardado|antes/)
    }
  })
  it('el nombre se escribe, no se ejecuta', async () => {
    expect(await con('{"kind":"precio","name":"<img src=x onerror=alert(1)>","before":100,"after":200}')).toContain('<img src=x onerror=alert(1)>: antes $1.00, ahora $2.00')
  })
})
