// Fixture: SQL armado por partes solo con fragmentos fijos y marcadores (P10, /review 002 R4).
type Db = { prepare(sql: string): { bind(...v: unknown[]): unknown } }

const COLUMNS = ['p.id', 'p.slug'].join(', ')
const VISIBLE = 'p.active = 1'
const placeholders = (n: number) => Array.from({ length: n }, () => '?').join(', ')

export function good(db: Db, ids: string[], order: { sql: string }) {
  const where = [VISIBLE]
  where.push('p.slug <> ?')
  const whereSql = `WHERE ${where.join(' AND ')}`
  const sql = ['SELECT', COLUMNS, 'FROM products p', whereSql, `AND p.id IN (${placeholders(ids.length)}) AND ${VISIBLE}`, 'ORDER BY', order.sql].join(' ')
  const label = `productos: ${ids.join(', ')}`
  return [db.prepare(sql).bind(label, ...ids), db.prepare(['SELECT', COLUMNS, 'FROM products p'].join(' '))]
}
