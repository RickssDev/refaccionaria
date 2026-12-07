import { expect, it } from 'vitest'

// Fixture: una prueba que falla a propósito para comprobar que la suite devuelve error.
it('falla a propósito', () => {
  expect(1 + 1).toBe(3)
})
