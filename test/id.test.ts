import { describe, expect, it } from 'vitest'
import { uuidv7 } from '../src/shared/domain/id'

// Identificadores UUID v7 (docs/architecture.md → Datos; plan 004).
describe('uuidv7', () => {
  const at = new Date('2026-12-23T18:00:00.000Z')

  it('lleva versión 7, variante y la hora en los primeros 48 bits', () => {
    const id = uuidv7(at)
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(parseInt(id.replaceAll('-', '').slice(0, 12), 16)).toBe(at.getTime())
  })

  it('no se repite en el mismo instante y ordena por fecha', () => {
    expect(new Set(Array.from({ length: 1000 }, () => uuidv7(at))).size).toBe(1000)
    expect(uuidv7(at) < uuidv7(new Date(at.getTime() + 1))).toBe(true)
  })
})
