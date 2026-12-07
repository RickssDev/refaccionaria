// Fixture: SQL armado con texto (P10). No es código del proyecto.
declare const db: { prepare(sql: string): unknown; exec(sql: string): unknown }
declare const id: string

db.prepare(`SELECT * FROM productos WHERE id = ${id}`)
db.exec('DELETE FROM productos WHERE id = ' + id)
const query = `SELECT * FROM clientes WHERE email = '${id}'`
db.prepare(query)
db.prepare('SELECT * FROM productos WHERE id = ?')
