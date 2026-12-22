import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  findBrand,
  findCategory,
  findModel,
  findProduct,
  listCatalog,
  searchCatalog,
} from '../src/server/catalog/repository'
import { searchKey } from '../src/shared/domain/normalize'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { EXTRA, SEARCH_ORDER, addSearchOrderFixture, demoProduct, demoStock, loadCatalogFixture } from './helpers/catalog-fixture'

beforeAll(loadCatalogFixture)

const demo = { includeDemo: true }
const activeDemo = catalogoDemo.products.filter((p) => p.active)
/** Activos visibles fuera de producción: los de prueba, el del marcado y el real. */
const VISIBLE = activeDemo.length + 2

async function allPages(opts: Omit<Parameters<typeof listCatalog>[1], 'page'>) {
  const first = await listCatalog(env.DB, { ...opts, page: 1 })
  const items = [...first.items]
  for (let page = 2; page <= first.pageCount; page++) items.push(...(await listCatalog(env.DB, { ...opts, page })).items)
  return { first, items }
}

describe('listado del catálogo (CA1, TM3)', () => {
  it('páginas de 24 con el total y la cantidad de páginas', async () => {
    const r = await listCatalog(env.DB, { page: 1, ...demo })
    expect(r.items).toHaveLength(24)
    expect(r.total).toBe(VISIBLE)
    expect(r.pageCount).toBe(Math.ceil(VISIBLE / 24))
    const last = await listCatalog(env.DB, { page: r.pageCount, ...demo })
    expect(last.items).toHaveLength(VISIBLE - 24 * (r.pageCount - 1))
  })

  it('primero los disponibles y al final los agotados; dentro de cada grupo, por nombre', async () => {
    const { items } = await allPages(demo)
    const firstOut = items.findIndex((p) => !p.available)
    expect(firstOut).toBeGreaterThan(0)
    expect(items.slice(firstOut).every((p) => !p.available)).toBe(true)
    for (const group of [items.slice(0, firstOut), items.slice(firstOut)]) {
      const keys = group.map((p) => searchKey(p.name))
      expect(keys).toEqual([...keys].sort())
    }
  })

  it('la disponibilidad sale de la suma de movimientos', async () => {
    const { items } = await allPages(demo)
    for (const slug of ['kit-arrastre-ft150', 'balatas-delanteras-ft150']) {
      expect(items.find((p) => p.slug === slug)?.available, slug).toBe(demoStock(slug) > 0)
    }
  })

  it('solo activos: el producto inactivo no aparece', async () => {
    const { items } = await allPages(demo)
    expect(items.some((p) => p.slug === EXTRA.inactive.slug)).toBe(false)
  })

  it('ningún renglón trae costo ni cantidad', async () => {
    const { items } = await allPages(demo)
    for (const item of items) {
      const keys = Object.keys(item).join(' ')
      expect(keys).not.toMatch(/cost|quantity|stock|existencia/i)
    }
    expect(JSON.stringify(items)).not.toContain(String(demoProduct('balatas-delanteras-ft150').costCents))
  })

  it('cada renglón trae nombre, nº de parte, precio, imagen o dibujo de categoría y compatibilidad', async () => {
    const { items } = await allPages(demo)
    const bd = items.find((p) => p.slug === 'balatas-delanteras-ft150')
    expect(bd).toMatchObject({ name: 'Balatas delanteras', partNumber: 'BD-FT150', priceCents: 18500, universal: false })
    expect(bd?.compat[0]).toEqual({ brand: 'Italika', model: 'FT150', yearFrom: 2019, yearTo: 2024 })
    const llanta = items.find((p) => p.slug === 'llanta-trasera-130-70-17')
    expect(llanta).toMatchObject({ universal: true, image: null, priceCents: 123450 })
    expect(llanta?.categoryDrawing).toBe('llantas')
  })

  it('por categoría, solo los de esa categoría', async () => {
    const cat = await findCategory(env.DB, 'llantas')
    expect(cat).toMatchObject({ slug: 'llantas', title: 'Llantas para moto' })
    const { items } = await allPages({ ...demo, categoryId: cat?.id ?? '' })
    expect(items.length).toBeGreaterThan(0)
    const slugs = catalogoDemo.products.filter((p) => p.category === 'llantas' && p.active).map((p) => p.slug)
    expect(items.map((p) => p.slug).sort()).toEqual(slugs.sort())
  })

  it('por marca, solo los registrados para algún modelo de la marca', async () => {
    const brand = await findBrand(env.DB, 'honda')
    expect(brand).toMatchObject({ slug: 'honda', name: 'Honda' })
    const { items } = await allPages({ ...demo, brandId: brand?.id ?? '' })
    expect(items.length).toBeGreaterThan(0)
    for (const p of items) expect(p.compat.some((c) => c.brand === 'Honda'), p.slug).toBe(true)
    expect(items.some((p) => p.slug === 'filtro-aire-cgl125')).toBe(true)
  })

  it('categoría, marca o modelo inexistentes → null', async () => {
    expect(await findCategory(env.DB, 'no-existe')).toBeNull()
    expect(await findBrand(env.DB, 'no-existe')).toBeNull()
    const italika = await findBrand(env.DB, 'italika')
    expect(await findModel(env.DB, italika?.id ?? '', 'no-existe')).toBeNull()
    expect(await findModel(env.DB, italika?.id ?? '', 'cgl-125-tool')).toBeNull()
  })
})

describe('filtro por moto (CA2)', () => {
  async function forMoto(brand: string, model: string, year: number) {
    const b = await findBrand(env.DB, brand)
    const m = await findModel(env.DB, b?.id ?? '', model)
    if (!m) throw new Error(`sin modelo ${brand}/${model}`)
    return allPages({ ...demo, moto: { modelId: m.id, year } })
  }

  it('solo los compatibles con esa moto en ese año, más los universales', async () => {
    const { items } = await forMoto('italika', 'ft150', 2020)
    const slugs = items.map((p) => p.slug)
    expect(slugs).toContain('balatas-delanteras-ft150')
    expect(slugs).toContain('llanta-trasera-130-70-17')
    expect(slugs).not.toContain('filtro-aire-cgl125')
    for (const p of items) {
      const fits = p.universal || p.compat.some((c) => c.brand === 'Italika' && c.model === 'FT150' && c.yearFrom <= 2020 && 2020 <= c.yearTo)
      expect(fits, p.slug).toBe(true)
    }
  })

  it('un año fuera del rango registrado deja fuera la pieza', async () => {
    const { items } = await forMoto('italika', 'ft150', 2016)
    expect(items.map((p) => p.slug)).not.toContain('balatas-delanteras-ft150')
  })

  it('una moto sin piezas registradas no trae compatibles propias', async () => {
    const { items } = await forMoto('bajaj', 'pulsar-ns200', 2020)
    expect(items.filter((p) => !p.universal)).toHaveLength(0)
  })
})

describe('búsqueda (CA3, TM1)', () => {
  const search = (q: string, page = 1) => searchCatalog(env.DB, { q, page, ...demo })

  it('"bd ft150" encuentra BD-FT150 primero y después KBDT-FT150', async () => {
    const { items } = await search('bd ft150')
    expect(items[0]?.partNumber).toBe('BD-FT150')
    expect(items.map((p) => p.partNumber)).toContain('KBDT-FT150')
  })

  it('sin importar mayúsculas, acentos, guiones ni espacios', async () => {
    for (const q of ['BD-FT150', 'bdft150', 'Bd Ft-150']) expect((await search(q)).items[0]?.partNumber, q).toBe('BD-FT150')
    expect((await search('balero')).items.map((p) => p.name)).toContain('Baleró de rueda 6204-2RS')
    expect((await search('BALERÓ')).items.map((p) => p.name)).toContain('Baleró de rueda 6204-2RS')
  })

  it('los comodines se buscan como texto, no traen todo el catálogo', async () => {
    for (const q of ['%', '_', '\\', "' OR 1=1 --", '%%%']) {
      const r = await search(q)
      expect(r.total, q).toBe(0)
    }
  })

  it('no encuentra inactivos', async () => {
    expect((await search('pieza retirada')).total).toBe(0)
    expect((await search('INACT-1')).total).toBe(0)
  })

  it('pagina los resultados de a 24', async () => {
    const r = await search('a')
    expect(r.items.length).toBeLessThanOrEqual(24)
    expect(r.pageCount).toBe(Math.ceil(r.total / 24))
  })
})

describe('ficha (CA5, TM3)', () => {
  it('trae el detalle con sus motos, sin costo ni cantidad', async () => {
    const p = await findProduct(env.DB, 'balatas-delanteras-ft150', demo)
    expect(p).toMatchObject({
      name: 'Balatas delanteras',
      partNumber: 'BD-FT150',
      partBrand: demoProduct('balatas-delanteras-ft150').partBrand,
      priceCents: 18500,
      available: true,
      category: { slug: 'balatas', name: 'Balatas' },
    })
    expect(p?.description).toBeTruthy()
    expect(p?.compat).toContainEqual({ brand: 'Italika', model: 'FT150', yearFrom: 2019, yearTo: 2024 })
    expect(Object.keys(p ?? {}).join(' ')).not.toMatch(/cost|quantity|stock/i)
  })

  it('inexistente o inactivo → null', async () => {
    expect(await findProduct(env.DB, 'no-existe', demo)).toBeNull()
    expect(await findProduct(env.DB, EXTRA.inactive.slug, demo)).toBeNull()
  })
})

describe('producción excluye los datos de prueba (CA10, TM6)', () => {
  const prod = { includeDemo: false }

  it('listado, búsqueda y ficha solo ven productos reales', async () => {
    const r = await listCatalog(env.DB, { page: 1, ...prod })
    expect(r.items.map((p) => p.slug)).toEqual([EXTRA.real.slug])
    expect((await searchCatalog(env.DB, { q: 'balata', page: 1, ...prod })).items.map((p) => p.slug)).toEqual([EXTRA.real.slug])
    expect(await findProduct(env.DB, 'balatas-delanteras-ft150', prod)).toBeNull()
    expect(await findProduct(env.DB, EXTRA.real.slug, prod)).not.toBeNull()
  })
})

// /review R7: va al final porque añade piezas que cambiarían los conteos de las demás pruebas.
describe('orden de la búsqueda: exacta, prefijo y el resto (CA3)', () => {
  beforeAll(addSearchOrderFixture)

  it('"bd ft150": BD-FT150, después BD-FT1500 y después XBD-FT150, aunque sus nombres ordenen antes', async () => {
    const parts = (await searchCatalog(env.DB, { q: 'bd ft150', page: 1, ...demo })).items.map((p) => p.partNumber)
    expect(parts[0]).toBe('BD-FT150')
    expect(parts[1]).toBe(SEARCH_ORDER.prefix.part)
    expect(parts.indexOf(SEARCH_ORDER.contains.part)).toBeGreaterThan(1)
  })
})

describe('búsqueda por texto y moto (002 CA3, TM2)', () => {
  it('cruza el texto con la compatibilidad o los universales', async () => {
    const brand = await findBrand(env.DB, 'italika')
    const model = await findModel(env.DB, brand?.id ?? '', 'ft150')
    if (model === null) throw new Error('sin modelo')
    const search = async (q: string, moto?: { modelId: string; year: number }) =>
      (await searchCatalog(env.DB, { ...demo, q, page: 1, ...(moto && { moto }) })).items.map((p) => p.slug)
    const all = await search('balero')
    const mine = await search('balero', { modelId: model.id, year: 2020 })
    expect(all).toContain('balero-rueda-trasera-boxer')
    expect(mine).not.toContain('balero-rueda-trasera-boxer')
    expect(mine).toEqual(all.filter((s) => { const p = demoProduct(s); return p.universal || p.compat.some((c) => c.model === 'italika/ft150' && c.yearFrom <= 2020 && 2020 <= c.yearTo) }))
    expect(mine.length).toBeGreaterThan(1)
    const r = await searchCatalog(env.DB, { ...demo, q: 'balatas', page: 1, moto: { modelId: model.id, year: 2020 } })
    expect(r.total).toBe(r.items.length)
    expect(await search('balatas', { modelId: model.id, year: 2016 })).toEqual([])
  })
})
