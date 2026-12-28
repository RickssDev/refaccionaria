import type { Context, Hono } from 'hono'
import { CatalogSlug, type MotoModelOption, type MotoOption, type ProductListItem, parseCatalogQuery } from '../../shared/schemas/catalog'
import { NEGOCIO } from '../../shared/config/negocio'
import { formatMxn } from '../../shared/domain/money'
import {
  countForMoto,
  findBrand,
  findCategory,
  findModel,
  findProduct,
  listCatalog,
  listCategories,
  motoOptions,
  type Page,
  searchCatalog,
} from '../catalog/repository'
import type { AppEnv } from '../env'
import { BuscarPage } from '../pages/buscar'
import { CatalogoPage, type Listado } from '../pages/catalogo'
import { FichaPage, productJsonLd } from '../pages/ficha'
import { pageSeo, showsDemo, siteOrigin } from '../pages/layout'
import { unavailablePage } from '../pages/no-disponible'
import { notFoundPage } from '../pages/no-encontrado'
import type { MotoSeleccion } from '../pages/parts/filtro-moto'
import type { Miga } from '../pages/parts/migas'
import { pageHref } from '../pages/parts/paginacion'

// Rutas públicas del catálogo (spec 003). Cada parámetro se valida con los esquemas compartidos
// antes de consultar (TM1, TM7); lo inválido o inexistente responde la 404 propia (CA12).

type Ctx = Context<AppEnv>

const INICIO: Miga = { label: 'Inicio', href: '/' }
const CATALOGO: Miga = { label: 'Catálogo', href: '/catalogo' }
const MIGAS_MOTO: Miga[] = [INICIO, CATALOGO, { label: 'Para tu moto' }]

/** Página fuera de rango → `null` (404). La página 1 siempre existe, aunque esté vacía. */
function listado(page: Page<ProductListItem>, pageNumber: number, hrefFor: (p: number) => string): Listado | null {
  if (pageNumber > 1 && pageNumber > page.pageCount) return null
  return { ...page, page: pageNumber, hrefFor }
}

type MotoElegida = { brand?: MotoOption; model?: MotoModelOption; selected: MotoSeleccion }

/**
 * Moto de la dirección, comprobada contra las que hay; `null` si es imposible (→ 404 propia, CA12):
 * modelo sin marca, año sin modelo, o marca o modelo que no existen. Un modelo de otra marca llega
 * sin JavaScript al cambiar solo la marca (el formulario reenvía los tres campos): se trata como el
 * paso de la marca, sin modelo ni año (/review R6).
 */
function resolveMoto(brands: MotoOption[], { marca, modelo, anio }: MotoSeleccion): MotoElegida | null {
  if ((modelo !== undefined && marca === undefined) || (anio !== undefined && modelo === undefined)) return null
  if (marca === undefined) return { selected: {} }
  const brand = brands.find((b) => b.slug === marca)
  if (brand === undefined) return null
  if (modelo === undefined) return { brand, selected: { marca } }
  if (!brands.some((b) => b.models.some((m) => m.slug === modelo))) return null
  const model = brand.models.find((m) => m.slug === modelo)
  return model === undefined ? { brand, selected: { marca } } : { brand, model, selected: { marca, modelo, anio } }
}

/** `GET /catalogo`: listado completo, pasos del filtro y moto completa (CA1, CA2). */
async function catalogo(c: Ctx): Promise<Response> {
  const parsed = parseCatalogQuery(new URL(c.req.url).searchParams)
  if (!parsed.success) return notFoundPage(c)
  const { pagina } = parsed.data

  const db = c.env.DB
  const vis = { includeDemo: showsDemo(c.env) }
  const [brands, categories] = await Promise.all([motoOptions(db), listCategories(db, vis)])
  const elegida = resolveMoto(brands, parsed.data)
  if (elegida === null) return notFoundPage(c)
  const { brand: brandOption, selected } = elegida
  const { marca, modelo, anio } = selected
  const base = {
    demo: vis.includeDemo,
    brands,
    selected,
    categories,
  }

  if (marca !== undefined && modelo !== undefined && anio !== undefined && brandOption !== undefined) {
    const brand = await findBrand(db, marca)
    const model = brand === null ? null : await findModel(db, brand.id, modelo)
    const modelName = model?.name ?? brands.flatMap((b) => b.models).find((m) => m.slug === modelo)?.name ?? modelo
    const moto = { brand: brandOption.name, model: modelName, year: anio }
    const h1 = `Para tu ${moto.brand} ${moto.model} ${anio}`
    const seo = pageSeo(c.env, c.req.url, {
      title: `Refacciones para ${moto.brand} ${moto.model} ${anio} · Refaccionaria`,
      description: `Refacciones que le quedan a tu ${moto.brand} ${moto.model} ${anio}: balatas, baleros, filtros y más, con precio y disponibilidad.`,
      basePath: '/catalogo',
    })
    const fits = model !== null && anio >= model.yearFrom && anio <= model.yearTo
    const count = fits ? await countForMoto(db, { modelId: model.id, year: anio }, vis) : 0
    // Sin piezas específicas: el aviso y, debajo, los universales (/review R5, decisión del usuario).
    const sinPiezas = model === null || count === 0
    const page = await listCatalog(
      db,
      sinPiezas ? { ...vis, page: pagina, universalOnly: true } : { ...vis, page: pagina, moto: { modelId: model.id, year: anio } },
    )
    // Fuera de rango → 404 propia, también sin piezas específicas (CA12, /review R3).
    const list = listado(page, pagina, (p) => pageHref('/catalogo', { marca, modelo, anio }, p))
    if (list === null) return notFoundPage(c)
    return c.html(<CatalogoPage {...base} migas={MIGAS_MOTO} seo={seo} h1={h1} moto={moto} enRango={fits} sinPiezas={sinPiezas} listado={list} />)
  }

  // Catálogo completo o paso intermedio del filtro: listado completo, `noindex` con parámetros (A13).
  const page = await listCatalog(db, { ...vis, page: pagina })
  const list = listado(page, pagina, (p) => pageHref('/catalogo', { marca, modelo }, p))
  if (list === null) return notFoundPage(c)
  const seo = pageSeo(c.env, c.req.url, {
    title: 'Catálogo de refacciones para moto · Refaccionaria',
    description: 'Refacciones para moto y cuatrimoto con precio y disponibilidad: busca por tu moto, por tipo de pieza o por número de parte.',
    basePath: '/catalogo',
  })
  return c.html(<CatalogoPage {...base} aMedias={marca !== undefined} actual="todo" migas={[INICIO, { label: 'Catálogo' }]} seo={seo} h1="Catálogo de refacciones" listado={list} />)
}

/** Número de página de una categoría o marca; `null` si no es válido. */
function pageParam(c: Ctx): number | null {
  const parsed = parseCatalogQuery(new URL(c.req.url).searchParams)
  return parsed.success ? parsed.data.pagina : null
}

/** `GET /catalogo/:categoria` (CA4). */
async function categoria(c: Ctx): Promise<Response> {
  const slug = CatalogSlug.safeParse(c.req.param('categoria'))
  const pagina = pageParam(c)
  if (!slug.success || pagina === null) return notFoundPage(c)
  const db = c.env.DB
  const vis = { includeDemo: showsDemo(c.env) }
  const category = await findCategory(db, slug.data)
  if (category === null) return notFoundPage(c)
  const [brands, categories, page] = await Promise.all([
    motoOptions(db),
    listCategories(db, vis),
    listCatalog(db, { ...vis, page: pagina, categoryId: category.id }),
  ])
  const path = `/catalogo/${category.slug}`
  const list = listado(page, pagina, (p) => pageHref(path, {}, p))
  if (list === null) return notFoundPage(c)
  const seo = pageSeo(c.env, c.req.url, {
    title: `${category.title} · Refaccionaria`,
    description: `${category.title}: ${category.name.toLowerCase()} con número de parte, precio y las motos en las que entran. Pregunta por WhatsApp antes de comprar.`,
    basePath: path,
  })
  return c.html(
    <CatalogoPage
      seo={seo}
      demo={vis.includeDemo}
      migas={[INICIO, CATALOGO, { label: category.name }]}
      h1={category.title}
      listado={list}
      brands={brands}
      selected={{}}
      actual={{ tipo: category.slug }}
      categories={categories}
    />,
  )
}

/** `GET /catalogo/marca/:marca`: piezas con compatibilidad registrada para esa marca (CA4). */
async function marca(c: Ctx): Promise<Response> {
  const slug = CatalogSlug.safeParse(c.req.param('marca'))
  const pagina = pageParam(c)
  if (!slug.success || pagina === null) return notFoundPage(c)
  const db = c.env.DB
  const vis = { includeDemo: showsDemo(c.env) }
  const brand = await findBrand(db, slug.data)
  if (brand === null) return notFoundPage(c)
  const [brands, categories, page] = await Promise.all([
    motoOptions(db),
    listCategories(db, vis),
    listCatalog(db, { ...vis, page: pagina, brandId: brand.id }),
  ])
  const path = `/catalogo/marca/${brand.slug}`
  const list = listado(page, pagina, (p) => pageHref(path, {}, p))
  if (list === null) return notFoundPage(c)
  const seo = pageSeo(c.env, c.req.url, {
    title: `Refacciones para ${brand.name} · Refaccionaria`,
    description: `Refacciones para motos ${brand.name}: piezas con su número de parte, precio y los modelos y años en los que entran.`,
    basePath: path,
  })
  return c.html(
    <CatalogoPage
      seo={seo}
      demo={vis.includeDemo}
      migas={[INICIO, CATALOGO, { label: brand.name }]}
      h1={`Refacciones para ${brand.name}`}
      listado={list}
      brands={brands}
      selected={{ marca: brand.slug }}
      categories={categories}
    />,
  )
}

/** `GET /producto/:slug`: ficha de un producto activo (CA5); inexistente o inactivo → 404. */
async function producto(c: Ctx): Promise<Response> {
  const slug = CatalogSlug.safeParse(c.req.param('slug'))
  if (!slug.success) return notFoundPage(c)
  const vis = { includeDemo: showsDemo(c.env) }
  const p = await findProduct(c.env.DB, slug.data, vis)
  if (p === null) return notFoundPage(c)
  const path = `/producto/${p.slug}`
  const origin = siteOrigin(c.env, c.req.url)
  // El build solo dibuja las tarjetas de los productos de prueba; los reales usan la del catálogo
  // hasta que el panel dibuje la suya (/review R4, decisión del usuario).
  const imagePath = p.demo ? `/og/productos/${p.slug}.png` : '/og/catalogo.png'
  const fit = p.universal
    ? 'Universal: revisa la medida.'
    : p.compat[0] === undefined
      ? 'Pregunta en qué moto entra.'
      : `Le queda a ${p.compat.map((x) => `${x.brand} ${x.model}`).slice(0, 3).join(', ')}.`
  const seo = pageSeo(c.env, c.req.url, {
    title: `${p.name} ${p.partNumber} · Refaccionaria`,
    description: `${p.name}, nº de parte ${p.partNumber}: ${formatMxn(p.priceCents)}, ${p.available ? 'disponible' : 'agotado'}. ${fit}`,
    basePath: path,
    imagePath,
    imageAlt: p.demo ? `${p.name} (${p.partNumber}) en ${NEGOCIO.nombre}` : undefined,
    type: 'product',
    jsonLd: productJsonLd(p, `${origin}${path}`, `${origin}${imagePath}`, NEGOCIO.nombre),
  })
  return c.html(<FichaPage seo={seo} demo={vis.includeDemo} product={p} />)
}

/** Id del modelo en la base; `null` si ya no está. */
async function motoModelId(db: D1Database, marca: string, modelo: string): Promise<string | null> {
  const brand = await findBrand(db, marca)
  return brand === null ? null : ((await findModel(db, brand.id, modelo))?.id ?? null)
}

/**
 * `GET /buscar` (003 CA3, 006 CA2). Con el campo vacío, al catálogo completo, lleve moto o no; una
 * dirección con moto y sin `q`, al catálogo de esa moto. Con texto y moto, lo que coincide y le queda;
 * con la moto a medias, los resultados del texto y un aviso (002 CA3). La moto se valida antes que el
 * texto y los destinos son fijos: nunca lleva fuera del sitio (006 TM2, TM3).
 */
async function buscar(c: Ctx): Promise<Response> {
  const parsed = parseCatalogQuery(new URL(c.req.url).searchParams)
  if (!parsed.success) return notFoundPage(c)
  const { q = '', pagina } = parsed.data
  const { marca, modelo, anio } = parsed.data
  const conMoto = marca !== undefined || modelo !== undefined || anio !== undefined
  if (q === '' && !conMoto) return c.redirect('/catalogo', 302)

  const db = c.env.DB
  const vis = { includeDemo: showsDemo(c.env) }
  const brands = await motoOptions(db)
  const elegida = resolveMoto(brands, { marca, modelo, anio })
  if (elegida === null) return notFoundPage(c)
  if (q === '') return c.redirect(parsed.data.q === undefined ? pageHref('/catalogo', { marca, modelo, anio }, 1) : '/catalogo', 302)

  const { brand, model } = elegida
  const year = elegida.selected.anio
  const fits = model !== undefined && year !== undefined && year >= model.yearFrom && year <= model.yearTo
  // Un año que el modelo no tiene cuenta como no elegido (002, tabla de /buscar).
  const selected: MotoSeleccion = fits ? elegida.selected : { ...elegida.selected, anio: undefined }
  const modelId = fits && brand !== undefined ? await motoModelId(db, brand.slug, model.slug) : null
  const moto = modelId === null || !fits || brand === undefined ? undefined : { brand: brand.name, model: model.name, year }

  const [categories, page] = await Promise.all([
    listCategories(db, vis),
    searchCatalog(db, { ...vis, q, page: pagina, ...(modelId !== null && year !== undefined && { moto: { modelId, year } }) }),
  ])
  const list = listado(page, pagina, (p) => pageHref('/buscar', { q, ...selected }, p))
  if (list === null) return notFoundPage(c)
  const found = list.total > 0
  const seo = pageSeo(c.env, c.req.url, {
    title: `${found ? 'Resultados para' : 'No encontramos'} «${q}» · Refaccionaria`,
    description: found
      ? `Refacciones para moto que coinciden con «${q}»: número de parte, precio y las motos en las que entran.`
      : `No encontramos refacciones para «${q}». Elige tu moto o pregúntanos por WhatsApp con una foto de la pieza.`,
    basePath: '/catalogo',
    noindex: true,
  })
  return c.html(
    <BuscarPage seo={seo} demo={vis.includeDemo} q={q} listado={list} brands={brands} categories={categories} selected={selected} moto={moto} aMedias={conMoto && moto === undefined} />,
  )
}

/**
 * Si D1 falla, la página de catálogo no disponible (503) y una línea `catalog.unavailable` con la
 * ruta y el tipo de error; nunca el mensaje, la consulta ni el texto buscado (CA13, TM5, P14).
 */
function guarded(route: string, handler: (c: Ctx) => Promise<Response>) {
  return async (c: Ctx): Promise<Response> => {
    try {
      return await handler(c)
    } catch (err) {
      c.get('log').error('catalog.unavailable', { route, error_name: err instanceof Error ? err.name : 'unknown' })
      return unavailablePage(c)
    }
  }
}

/** Registra las rutas del catálogo; cada una está declarada en `public-routes.ts` (P9). */
export function catalogRoutes(app: Hono<AppEnv>): void {
  const routes: [string, (c: Ctx) => Promise<Response>][] = [
    ['/catalogo', catalogo],
    ['/catalogo/marca/:marca', marca],
    ['/catalogo/:categoria', categoria],
    ['/producto/:slug', producto],
    ['/buscar', buscar],
  ]
  for (const [path, handler] of routes) app.get(path, guarded(path, handler))
}
