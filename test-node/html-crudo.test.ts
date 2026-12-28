import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ROOT, read } from './helpers'

// Spec 006 (TM1, /review R7): `raw()` inserta HTML sin escapar. Solo se usa donde ya se revisó que el
// texto es fijo o va escapado; uno nuevo en otro lugar, o de más en estos, obliga a revisarlo.
const REVISADOS = { 'pages/layout.tsx': 3, 'pages/parts/iconos.tsx': 1 }

it('el HTML sin escapar solo está en los lugares revisados', () => {
  const usos: Record<string, number> = {}
  for (const f of readdirSync(join(ROOT, 'src/server'), { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f))) {
    const file = f.replaceAll('\\', '/')
    const codigo = read(`src/server/${file}`)
    const n = codigo.match(/\braw\(/g)?.length ?? 0
    if (n > 0) usos[file] = n
    // Con otro nombre se escaparía de la cuenta de arriba.
    expect(codigo, file).not.toMatch(/\braw\s+as\b|dangerouslySetInnerHTML/)
  }
  expect(usos).toEqual(REVISADOS)
})
