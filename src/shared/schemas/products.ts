import { z } from 'zod'
import { MAX_CENTS, type ParsedMxn, formatMxn, parseMxn } from '../domain/money'
import { searchKey } from '../domain/normalize'
import { motoSlug } from '../domain/slug'
import { CatalogSlug, Compat } from './catalog'

// Contrato de "Productos" en el panel (spec 007, P19). Los nombres de campo son los del formulario; lo que no está aquí
// se descarta (TM6). Cada mensaje dice qué hacer y va junto a su campo (CA7).

const characters = (v: string) => [...v].length
/** Saltos de línea de una sola forma, sin caracteres de control ni espacios a los lados. */
const clean = (v: string) =>
  v
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex -- son justo los que se quitan
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')
    .trim()

const typed = z.string().default('').transform(clean)
const limited = (max: number) => typed.refine((v) => characters(v) <= max, `Usa hasta ${max.toLocaleString('en-US')} caracteres.`)
const optional = (max: number) => limited(max).transform((v) => (v === '' ? null : v))
/** Texto obligatorio por el que se busca: con algo más que signos. */
const required = (max: number, missing: string) =>
  typed.superRefine((v, ctx) => {
    const message =
      v === '' ? missing : characters(v) > max ? `Usa hasta ${max} caracteres.` : searchKey(v).match(/[\p{L}\p{N}]/u) === null ? 'Escribe al menos una letra o un número.' : null
    if (message !== null) ctx.addIssue({ code: 'custom', message })
  })

const AMOUNT: Record<Exclude<ParsedMxn, { ok: true }>['reason'], string> = {
  vacio: 'Escribe el precio de venta.',
  formato: 'Escribe el importe con punto para los centavos, por ejemplo 1,234.50.',
  decimales: 'Usa hasta dos decimales.',
  negativo: 'El precio debe ser mayor a cero.',
  maximo: `El máximo es ${formatMxn(MAX_CENTS)}.`,
}
const Price = z
  .string()
  .default('')
  .transform((v, ctx) => {
    const parsed = parseMxn(v)
    if (parsed.ok && parsed.cents > 0) return parsed.cents
    ctx.addIssue({ code: 'custom', message: parsed.ok ? AMOUNT.negativo : AMOUNT[parsed.reason] })
    return z.NEVER
  })
const Cost = z
  .string()
  .default('')
  .transform((v, ctx) => {
    const parsed = parseMxn(v)
    if (parsed.ok) return parsed.cents
    if (parsed.reason === 'vacio') return null
    ctx.addIssue({ code: 'custom', message: parsed.reason === 'negativo' ? 'El costo no puede ser negativo.' : AMOUNT[parsed.reason] })
    return z.NEVER
  })

const YEAR_MIN = 1950
/** Tope de los años ya guardados: el mismo del buscador de la tienda. */
const YEAR_MAX = 2100
const FOUR_DIGITS = 'Escribe el año con cuatro cifras.'
const YearText = typed.refine((v) => /^\d{4}$/.test(v), FOUR_DIGITS).transform(Number)

/** Moto de una pieza: modelo y rango de años. */
export type PieceMoto = { modelId: string; from: number; to: number }
export const MAX_MOTOS = 60
export const serializeMotos = (motos: readonly PieceMoto[]): string => motos.map((m) => `${m.modelId}:${m.from}-${m.to}`).join(',')

/** Motos ya elegidas, que el formulario lleva en un campo oculto: `modelo:desde-hasta,…`. */
export const ChosenMotos = z
  .string()
  .default('')
  .transform((v, ctx): PieceMoto[] => {
    const motos = v === '' ? [] : v.split(',').map((part) => /^([0-9a-f-]{36}):(\d{4})-(\d{4})$/.exec(part))
    const list = motos.flatMap((m) => {
      const [modelId = '', from, to] = [m?.[1], Number(m?.[2]), Number(m?.[3])]
      return z.uuid().safeParse(modelId).success && from >= YEAR_MIN && from <= to && to <= YEAR_MAX ? [{ modelId, from, to }] : []
    })
    if (list.length === motos.length && list.length <= MAX_MOTOS) return list
    ctx.addIssue({ code: 'custom', message: motos.length > MAX_MOTOS ? `Elige hasta ${MAX_MOTOS} motos.` : 'No entendimos la lista de motos. Vuelve a elegirlas.' })
    return z.NEVER
  })

/** Alta y edición de una pieza (CA4, CA5, CA7, CA8). */
export const ProductForm = z.object({
  nombre: required(120, 'Escribe el nombre de la pieza.'),
  parte: required(60, 'Escribe el nº de parte.'),
  tipo: z.string('Elige el tipo de pieza.').regex(/^[a-z0-9-]{1,80}$/, 'Elige el tipo de pieza.'),
  precio: Price,
  costo: Cost,
  marca: optional(60),
  descripcion: optional(1000),
  universal: z
    .enum(['0', '1'])
    .default('0')
    .transform((v) => v === '1'),
  elegidas: ChosenMotos,
})
export type ProductForm = z.output<typeof ProductForm>

/** Moto de la lista por agregar; sin años son todos los del modelo. */
const OptionalYear = typed.refine((v) => v === '' || /^\d{4}$/.test(v), FOUR_DIGITS).transform((v) => (v === '' ? null : Number(v)))
export const MotoPick = z.object({ moto: z.uuid('Elige la moto.'), desde: OptionalYear, hasta: OptionalYear })
export type MotoPick = z.output<typeof MotoPick>

/** Moto que no está en la lista (CA9): años de 1950 al próximo, para que el buscador de la tienda siga siendo usable (TM13). */
export function newMotoForm(currentYear: number) {
  const max = currentYear + 1
  const name = (length: number, missing: string) =>
    typed.superRefine((v, ctx) => {
      const message =
        v === '' ? missing : characters(v) > length ? `Usa hasta ${length} caracteres.` : motoSlug(v) === '' ? 'Escribe al menos una letra de la A a la Z o un número.' : null
      if (message !== null) ctx.addIssue({ code: 'custom', message })
    })
  const year = YearText.refine((y) => Number.isNaN(y) || (y >= YEAR_MIN && y <= max), `Usa un año entre ${YEAR_MIN} y ${max}.`)
  return z
    .object({ marca_nueva: name(40, 'Escribe la marca.'), modelo_nuevo: name(60, 'Escribe el modelo.'), desde_nueva: year, hasta_nueva: year })
    // Con un año mal escrito llega el texto: ese error ya va en su campo.
    .refine((m) => typeof m.desde_nueva !== 'number' || typeof m.hasta_nueva !== 'number' || m.desde_nueva <= m.hasta_nueva, { path: ['hasta_nueva'], message: 'El último año no puede ser antes del primero.' })
}
export type NewMotoForm = z.output<ReturnType<typeof newMotoForm>>

/** Versión de la pieza que se estaba editando (CA11). */
export const Version = z
  .string()
  .regex(/^[1-9]\d{0,8}$/)
  .transform(Number)
export const PriceForm = z.object({ precio: Price, version: Version })
export const StateForm = z.object({ activa: z.enum(['0', '1']).transform((v) => v === '1'), version: Version })
/** Identificador de la pieza nueva: con él, un alta enviada dos veces crea una sola (CA11). */
export const NewProductId = z.uuid()

/** Botón que se usó en el formulario. */
export type FormAction = { kind: 'guardar' | 'agregar' | 'agregar-nueva' } | { kind: 'quitar'; index: number }
export const FormAction = z
  .string()
  .default('guardar')
  .transform((v, ctx): FormAction => {
    if (v === 'guardar' || v === 'agregar' || v === 'agregar-nueva') return { kind: v }
    const index = /^quitar:(\d{1,2})$/.exec(v)?.[1]
    if (index !== undefined) return { kind: 'quitar', index: Number(index) }
    ctx.addIssue({ code: 'custom', message: 'Acción desconocida' })
    return z.NEVER
  })

/** Filtros de la lista (CA2). Lo que no vale se ignora. */
export const ProductQuery = z.object({
  q: z
    .string()
    .transform((v) => v.trim().slice(0, 100).trim())
    .catch(''),
  tipo: CatalogSlug.optional().catch(undefined),
  pagina: z
    .string()
    .regex(/^[1-9]\d{0,5}$/)
    .transform(Number)
    .catch(1),
  ver: z.literal('ocultas').optional().catch(undefined),
  /** Pieza cuyo precio se está cambiando. */
  precio: CatalogSlug.optional().catch(undefined),
})
export type ProductQuery = z.output<typeof ProductQuery>

/** Aviso de un solo uso, en una cookie: es entrada externa (TM14). */
const NoticeName = z.string().min(1).max(240)
const Cents = z.number().int().min(0).max(MAX_CENTS)
export const PieceNotice = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('precio'), name: NoticeName, before: Cents, after: Cents }),
  z.object({ kind: z.enum(['alta', 'guardada', 'igual', 'repetida', 'oculta', 'visible']), name: NoticeName }),
])
export type PieceNotice = z.output<typeof PieceNotice>

const Flag = z.union([z.literal(0), z.literal(1)]).transform((v) => v === 1)

/** Pieza en la lista del panel. Lleva costo y existencia: nunca sale en la tienda (TM3). */
export const PanelProduct = z.object({
  id: z.string(),
  slug: CatalogSlug,
  name: z.string(),
  partNumber: z.string(),
  priceCents: z.number().int(),
  costCents: z.number().int().nullable(),
  stock: z.number().int(),
  active: Flag,
  version: z.number().int(),
  image: z.string().nullable(),
  drawing: z.string(),
})
export type PanelProduct = z.output<typeof PanelProduct>

/** Moto de una pieza con su nombre y los años del modelo, para decir "Todos sus años". */
export const PanelMoto = Compat.extend({ modelId: z.string(), modelFrom: z.number().int(), modelTo: z.number().int() })
export type PanelMoto = z.output<typeof PanelMoto>

/** Todos los datos de una pieza. */
export const PanelDetail = PanelProduct.extend({
  partBrand: z.string().nullable(),
  description: z.string().nullable(),
  universal: Flag,
  categorySlug: CatalogSlug,
  categoryName: z.string(),
}).transform((p) => ({ ...p, motos: [] as PanelMoto[] }))
export type PanelDetail = z.output<typeof PanelDetail>
