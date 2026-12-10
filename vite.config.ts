import { resolve } from 'node:path'
import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const here = import.meta.dirname

export default defineConfig({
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
      persistState: { path: resolve(here, '.wrangler/state') },
    }),
  ],
})
