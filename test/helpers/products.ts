import { env } from 'cloudflare:test'
import { searchKey } from '../../src/shared/domain/normalize'
import { authApp, createUser, type TestRole } from './auth'
import { attr, tags, text } from './catalog-fixture'

// Ayudas de las pruebas de "Productos" (spec 007).

type SiteOptions = Parameters<typeof authApp>[0]

/** App de prueba con una sesión abierta de cada rol. */
export async function productsSite(options: SiteOptions = {}) {
  const site = await authApp(options)
  const users = { admin: await createUser({ role: 'admin' }), empleado: await createUser({ role: 'empleado' }), cliente: await createUser({ role: 'cliente' }) }
  const cookies = { admin: await site.login(users.admin), empleado: await site.login(users.empleado), cliente: await site.login(users.cliente) }
  /** Página vista por un rol; `null`, sin sesión. */
  const page = async (path: string, role: TestRole | null = 'admin') => {
    const res = await site.get(path, { cookie: role === null ? null : cookies[role] })
    return { res, html: await res.text() }
  }
  const post = async (path: string, fields: Record<string, string>, role: TestRole | null = 'admin') => {
    const res = await site.post(path, fields, { cookie: role === null ? null : cookies[role] })
    return { res, html: await res.text() }
  }
  return { ...site, users, cookies, page, send: post }
}
export type ProductsSite = Awaited<ReturnType<typeof productsSite>>

export type NewPiece = {
  slug: string
  name?: string
  part?: string
  price?: number
  cost?: number | null
  category?: string
  brand?: string | null
  description?: string | null
  universal?: boolean
  active?: boolean
  demo?: boolean
  stock?: number
  /** Motos por la dirección de su modelo, con sus años. */
  motos?: { model: string; from: number; to: number }[]
}

let seq = 0
const uuid = (group: string) => `019b7${group}-0000-7000-8000-${String(++seq).padStart(12, '0')}`

/** Guarda una pieza directamente en D1 y devuelve su identificador. */
export async function addPiece(p: NewPiece): Promise<string> {
  const id = uuid('001')
  const [name, part, at] = [p.name ?? `Pieza ${p.slug}`, p.part ?? p.slug.toUpperCase(), '2026-12-15T00:00:00.000Z']
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO products (id, slug, name, name_key, part_number, part_key, part_brand, category_id, price_cents, cost_cents, description, is_universal, active, is_demo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT id FROM categories WHERE slug = ?), ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      id, p.slug, name, searchKey(name), part, searchKey(part), p.brand ?? null, p.category ?? 'balatas', p.price ?? 10_000, p.cost ?? null, p.description ?? null,
      p.universal ? 1 : 0, p.active === false ? 0 : 1, p.demo ? 1 : 0, at, at,
    ),
    ...(p.motos ?? []).map((m) =>
      env.DB.prepare('INSERT INTO product_compat (product_id, model_id, year_from, year_to) VALUES (?, (SELECT id FROM moto_models WHERE slug = ?), ?, ?)').bind(id, m.model, m.from, m.to),
    ),
    ...(p.stock ? [env.DB.prepare("INSERT INTO inventory_movements (id, product_id, kind, quantity, created_at) VALUES (?, ?, 'entrada', ?, ?)").bind(uuid('002'), id, p.stock, at)] : []),
  ])
  return id
}

export type PieceRow = {
  id: string; slug: string; name: string; name_key: string; part_number: string; part_key: string; part_brand: string | null; category_id: string
  price_cents: number; cost_cents: number | null; description: string | null; is_universal: number; active: number; is_demo: number; version: number; updated_at: string
}
export const pieceOf = (slug: string) => env.DB.prepare('SELECT * FROM products WHERE slug = ?').bind(slug).first<PieceRow>()

export type AuditRow = { actor_id: string | null; action: string; resource_type: string; resource_id: string; before_json: string | null; after_json: string | null; request_id: string; created_at: string; result: string }
/** Eventos de auditoría de una pieza o moto, en orden. */
export const auditOf = async (id: string) => (await env.DB.prepare('SELECT * FROM audit_events WHERE resource_id = ? ORDER BY created_at, rowid').bind(id).all<AuditRow>()).results

/** Contenido de la página, sin la barra ni el menú. */
export const main = (html: string) => html.slice(html.indexOf('<main'), html.indexOf('</main>'))
/** Piezas de la lista del panel, en orden. */
export const filas = (html: string) => (html.match(/<li class="pieza[\s\S]*?<\/li>/g) ?? []).map((li) => ({ html: li, text: text(li), href: attr(tags(li, 'a')[0] ?? '', 'href') }))
export const hrefs = (html: string) => tags(html, 'a').map((a) => attr(a, 'href'))

/** Base que corre `action` justo antes de guardar: después de los controles y antes de la transacción. */
export function interruptedDb(action: () => Promise<unknown>): D1Database {
  let saving = false
  return new Proxy(env.DB, {
    get(target, key) {
      if (key === 'prepare') {
        return (sql: string) => {
          if (sql.trimStart().startsWith('INSERT INTO audit_events')) saving = true
          return target.prepare(sql)
        }
      }
      if (key === 'batch') {
        return async (stmts: D1PreparedStatement[]) => {
          if (saving) await action()
          saving = false
          return target.batch(stmts)
        }
      }
      const v: unknown = Reflect.get(target, key)
      return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v
    },
  })
}

/** Corre algo mientras la auditoría no se puede escribir. */
export async function withoutAudit(work: () => Promise<void>): Promise<void> {
  await env.DB.prepare("CREATE TRIGGER audit_falla BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT, 'auditoría caída'); END").run()
  try {
    await work()
  } finally {
    await env.DB.prepare('DROP TRIGGER audit_falla').run()
  }
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }
const unescape = (v: string) => v.replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e] ?? e)

/** Lo que enviaría el navegador con el formulario de la pieza tal como está en la página, sin botón. */
export function formOf(html: string): Record<string, string> {
  const form = /<form class="pieza-form"[\s\S]*?<\/form>/.exec(html)?.[0] ?? ''
  const fields: Record<string, string> = {}
  for (const input of tags(form, 'input')) {
    const name = attr(input, 'name')
    if (name === undefined || name === null || (attr(input, 'type') === 'radio' && !/\schecked/.test(input))) continue
    fields[name] = unescape(attr(input, 'value') ?? '')
  }
  for (const m of form.matchAll(/<textarea[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/textarea>/g)) fields[m[1] ?? ''] = unescape(m[2] ?? '')
  for (const m of form.matchAll(/<select[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)) {
    const chosen = tags(m[2] ?? '', 'option').find((o) => /\sselected/.test(o))
    fields[m[1] ?? ''] = attr(chosen ?? '', 'value') ?? ''
  }
  return fields
}
/** Errores junto a cada campo, por su nombre. */
export const erroresDe = (html: string) =>
  Object.fromEntries([...html.matchAll(/<p class="error" id="([a-z_]+)-error">([\s\S]*?)<\/p>/g)].map((m) => [m[1] ?? '', text(m[2] ?? '')]))
export type ModelRow = { id: string; brand_id: string; slug: string; name: string; year_from: number; year_to: number }
/** Modelo de moto por su dirección. */
export async function modelo(slug: string): Promise<ModelRow> {
  const row = await env.DB.prepare('SELECT * FROM moto_models WHERE slug = ?').bind(slug).first<ModelRow>()
  if (row === null) throw new Error(`no existe el modelo ${slug}`)
  return row
}
export const compatOf = async (productId: string) =>
  (await env.DB.prepare('SELECT m.slug, pc.year_from, pc.year_to FROM product_compat pc JOIN moto_models m ON m.id = pc.model_id WHERE pc.product_id = ? ORDER BY m.slug, pc.year_from').bind(productId).all<{ slug: string; year_from: number; year_to: number }>()).results.map((r) => `${r.slug}:${r.year_from}-${r.year_to}`)

/** Agregar y editar como en el navegador: abre el formulario, cambia campos y usa un botón. */
export function piecePages(site: ProductsSite) {
  const open = async (path = '/productos/nueva') => formOf((await site.page(path)).html)
  const submit = async (fields: Record<string, string>, path = '/productos/nueva', accion = 'guardar') => {
    const { res, html } = await site.send(path, { ...fields, accion })
    return { res, html, form: formOf(html), errores: erroresDe(html), text: text(main(html)) }
  }
  return {
    open,
    submit,
    /** Alta con lo mínimo y lo que se indique. */
    add: async (fields: Record<string, string> = {}, accion = 'guardar') => submit({ ...(await open()), nombre: 'Pieza nueva', parte: 'PN-1', tipo: 'balatas', precio: '100', ...fields }, undefined, accion),
    edit: async (slug: string, fields: Record<string, string> = {}, accion = 'guardar') => submit({ ...(await open(`/productos/${slug}/editar`)), ...fields }, `/productos/${slug}/editar`, accion),
  }
}
