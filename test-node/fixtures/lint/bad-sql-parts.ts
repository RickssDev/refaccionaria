// Fixture: SQL armado por partes con un valor de entrada (P10, /review 002 R4).
type Db = { prepare(sql: string): unknown }

export function parts(db: Db, slug: string, opts: { q: string }, where: string[]) {
  const sql = ['SELECT * FROM products', `WHERE slug = '${slug}'`].join(' ')
  const listSql = ['SELECT * FROM products WHERE slug =', slug].join(' ')
  const countSql = `SELECT COUNT(*) FROM products WHERE slug = '${opts.q}'`
  where.push(`name = '${opts.q}'`)
  const query = 'SELECT 1'
  db.prepare(query)
  db.prepare(['SELECT * FROM products', `WHERE slug = '${slug}'`].join(' '))
  const order = { sql: `name = '${opts.q}'` }
  let laterSql = 'SELECT 1'
  laterSql += slug
  const joinedSql = 'SELECT ' + slug
  return [sql, listSql, countSql, order, laterSql, joinedSql]
}
