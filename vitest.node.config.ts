import { defineConfig } from 'vitest/config'

// Pruebas de configuración y herramientas (lint, build, dependencias, CI), en Node.
export default defineConfig({
  test: {
    include: ['test-node/**/*.test.ts'],
    exclude: ['test-node/fixtures/**', 'node_modules/**'],
    environment: 'node',
    passWithNoTests: true,
    testTimeout: 60_000,
  },
})
