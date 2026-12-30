import { resolve } from 'node:path'
import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const here = import.meta.dirname

export default defineConfig(({ command }) => {
  // Con otro `NODE_ENV` heredado, Vite deja `import.meta.env.DEV` en `true` y la bandeja de correos simulados
  // llegaría a la build (spec 005, TM13).
  if (command === 'build') process.env.NODE_ENV = 'production'
  return {
    // El SPA vive en src/client; los estáticos compartidos (tokens), en public/.
    root: resolve(here, 'src/client'),
    publicDir: resolve(here, 'public'),
    // Sin mapas de código en lo publicado (CA10, TM11).
    build: { outDir: resolve(here, 'dist'), emptyOutDir: true, sourcemap: false },
    plugins: [
      react(),
      cloudflare({
        configPath: resolve(here, 'wrangler.jsonc'),
        // Misma base local que migra `predev` (`.wrangler/state/v3`), no una bajo `src/client` (CA3).
        // Con SIN_BASE=1, una base vacía en memoria: sirve para ver la tienda con la base caída (002 CA10).
        persistState: process.env.SIN_BASE === '1' ? false : { path: resolve(here, '.wrangler/state') },
      }),
    ],
  }
})
