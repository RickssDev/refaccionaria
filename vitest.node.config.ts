import { defineConfig } from 'vitest/config'

// Pruebas de configuración y herramientas (lint, build, dependencias, CI), en Node.
// Las que levantan el servidor local (con migraciones, datos de prueba e imágenes) van en
// grupos propios, una después de otra: en paralelo se pisan la D1 local y `public/og` (spec 003, T049).
const DEV = ['test-node/dev-server.test.ts', 'test-node/lighthouse.test.ts', 'test-node/account-pages.test.ts', 'test-node/product-pages.test.ts']
const base = { environment: 'node' as const, passWithNoTests: true, testTimeout: 60_000 }

export default defineConfig({
  test: {
    projects: [
      { test: { ...base, name: 'node', include: ['test-node/**/*.test.ts'], exclude: ['test-node/fixtures/**', 'node_modules/**', ...DEV] } },
      { test: { ...base, name: 'node-dev', include: [DEV[0] ?? ''], sequence: { groupOrder: 1 } } },
      { test: { ...base, name: 'node-lighthouse', include: [DEV[1] ?? ''], sequence: { groupOrder: 2 } } },
      { test: { ...base, name: 'node-cuentas', include: [DEV[2] ?? ''], sequence: { groupOrder: 3 } } },
      { test: { ...base, name: 'node-productos', include: [DEV[3] ?? ''], sequence: { groupOrder: 4 } } },
    ],
  },
})
