import { expect, it, vi } from 'vitest'

// Spec 004, CA15 (TM14): los scripts abren solo la base local, diga lo que diga la configuración.

const proxy = vi.hoisted(() => ({ env: { DB: {} }, dispose: vi.fn(async () => undefined) }))
const getPlatformProxy = vi.hoisted(() => vi.fn<(options: object) => Promise<typeof proxy>>(async () => proxy))
vi.mock('wrangler', () => ({ getPlatformProxy }))

it.each([[undefined], ['una-carpeta']])('sin conexiones remotas (carpeta: %s)', async (persistTo) => {
  const { withLocalDb } = await import('../scripts/local-db')
  expect(await withLocalDb(persistTo, async () => 'hecho')).toBe('hecho')
  expect(getPlatformProxy.mock.lastCall?.[0]).toMatchObject({ remoteBindings: false })
  expect(proxy.dispose).toHaveBeenCalled()
})
