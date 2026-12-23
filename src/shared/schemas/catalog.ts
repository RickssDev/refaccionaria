import { z } from 'zod'

// Contrato del catálogo (spec 003, P19). Rutas, repositorio y páginas usan estos esquemas.

/** Slug de categoría, marca, modelo o producto: minúsculas, dígitos y guiones, 1–80 (TM1). */
export const CatalogSlug = z.string().regex(/^[a-z0-9-]{1,80}$/)

const PageNumber = z
  .string()
  .regex(/^[1-9]\d{0,5}$/)
  .transform(Number)

const Year = z
  .string()
  .regex(/^\d{4}$/)
  .transform(Number)
  .pipe(z.number().int().min(1950).max(2100))

/** Parámetros de consulta del catálogo y la búsqueda (CA11, CA12, TM1, TM7). */
export const CatalogQuery = z.object({
  marca: CatalogSlug.optional(),
  modelo: CatalogSlug.optional(),
  anio: Year.optional(),
  pagina: PageNumber.default(1),
  q: z
    .string()
    .transform((s) => s.trim().slice(0, 100).trim())
    .optional(),
  // Solo `portada`; cualquier otro valor se ignora y nunca cambia la redirección (/analyze A17).
  origen: z.literal('portada').optional().catch(undefined),
})
export type CatalogQuery = z.output<typeof CatalogQuery>

const KEYS = ['marca', 'modelo', 'anio', 'pagina', 'q', 'origen'] as const
/** Campos del filtro que el formulario en dos pasos envía vacíos: vacío equivale a no elegido. */
const OPTIONAL_WHEN_EMPTY: readonly string[] = ['marca', 'modelo', 'anio', 'origen']

/** Lee los parámetros conocidos (el primero si se repiten; los ajenos se ignoran) y los valida. */
export function parseCatalogQuery(params: URLSearchParams) {
  const raw: Record<string, string> = {}
  for (const key of KEYS) {
    const value = params.get(key)
    if (value !== null && !(value === '' && OPTIONAL_WHEN_EMPTY.includes(key))) raw[key] = value
  }
  const result = CatalogQuery.safeParse(raw)
  if (!result.success) return result
  const data = Object.fromEntries(Object.entries(result.data).filter(([, v]) => v !== undefined)) as CatalogQuery
  return { ...result, data }
}

/** Parámetros de la portada (spec 002): solo `busqueda=vacia`; lo demás se ignora sin error (CA3, CA9, TM6). */
export const HomeQuery = z.object({ busqueda: z.literal('vacia').optional().catch(undefined) })
export type HomeQuery = z.output<typeof HomeQuery>

/** Lee los parámetros de la portada; nunca falla. */
export function parseHomeQuery(params: URLSearchParams): HomeQuery {
  const { busqueda } = HomeQuery.parse({ busqueda: params.get('busqueda') ?? undefined })
  return busqueda === undefined ? {} : { busqueda }
}

/** Compatibilidad de una pieza con un modelo de moto, con su rango de años. */
export const Compat = z.object({
  brand: z.string(),
  model: z.string(),
  yearFrom: z.number().int(),
  yearTo: z.number().int(),
})
export type Compat = z.infer<typeof Compat>

/** Renglón del listado: sin costo ni existencia, solo `available` (TM3). */
export const ProductListItem = z.object({
  slug: CatalogSlug,
  name: z.string(),
  partNumber: z.string(),
  priceCents: z.number().int().nonnegative(),
  available: z.boolean(),
  universal: z.boolean(),
  image: z.string().nullable(),
  imageAlt: z.string().nullable(),
  categoryName: z.string(),
  categoryDrawing: z.string(),
  compat: z.array(Compat),
})
export type ProductListItem = z.infer<typeof ProductListItem>

/** Ficha: el renglón más la descripción, la marca de la pieza y la categoría. */
export const ProductDetail = ProductListItem.extend({
  description: z.string().nullable(),
  partBrand: z.string().nullable(),
  category: z.object({ slug: CatalogSlug, name: z.string() }),
  /** Producto de prueba: solo esos tienen tarjeta para compartir propia (/review R4). */
  demo: z.boolean(),
})
export type ProductDetail = z.infer<typeof ProductDetail>

/** Modelo de moto con su rango de años, como lo ofrece el filtro. */
export const MotoModelOption = z.object({ slug: CatalogSlug, name: z.string(), yearFrom: z.number().int(), yearTo: z.number().int() })
export type MotoModelOption = z.infer<typeof MotoModelOption>

/** Opción del filtro por moto: marca con sus modelos y rangos de años. */
export const MotoOption = z.object({
  slug: CatalogSlug,
  name: z.string(),
  models: z.array(MotoModelOption),
})
export type MotoOption = z.infer<typeof MotoOption>

// Filas del catálogo que cruzan de D1 a las páginas (P19, /review R13).

/** Categoría con su título de página y su dibujo. */
export const Category = z.object({ id: z.string(), slug: CatalogSlug, name: z.string(), title: z.string(), drawing: z.string() })
export type Category = z.infer<typeof Category>

/** Categoría con la cantidad de productos visibles, para el índice "Por tipo de pieza". */
export const CategoryCount = Category.pick({ slug: true, name: true, title: true }).extend({ count: z.number().int().nonnegative() })
export type CategoryCount = z.infer<typeof CategoryCount>

/** Marca de moto. */
export const Brand = z.object({ id: z.string(), slug: CatalogSlug, name: z.string() })
export type Brand = z.infer<typeof Brand>

/** Modelo de moto con su id: el del filtro más el id de la base. */
export const Model = MotoModelOption.extend({ id: z.string() })
export type Model = z.infer<typeof Model>
