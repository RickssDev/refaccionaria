// Fixture: código correcto según las reglas del proyecto.
declare const db: { prepare(sql: string): { bind(...values: unknown[]): unknown } }

export function porId(id: string): unknown {
  return db.prepare('SELECT * FROM productos WHERE id = ?').bind(id)
}

export const totalCentavos: number = 10_000
