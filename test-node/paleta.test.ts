import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { read } from './helpers'

// Spec 006 (CA9): no queda nada del diseño anterior, ni sus nombres en un comentario, ni un token sin uso.
const TEXTO = /\.(ts|tsx|js|mjs|css|html|json|svg|txt|sql|md|webmanifest)$/
const archivos = ['src', 'public', 'scripts'].flatMap((d) =>
  readdirSync(d, { recursive: true, encoding: 'utf8' }).filter((f) => TEXTO.test(f)).map((f) => `${d}/${f.replaceAll('\\', '/')}`),
)
const contenido = new Map(archivos.map((f) => [f, read(f)]))
const plano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const ANTERIOR = ['#F5EFE3', '#FFFDF7', '#1F45A0', 'renglon', 'sello', 'indice-tipos', 'anaquel', 'toldo', 'talon', 'busca-portada', 'homeCategories', 'parseHomeQuery', 'portada.js', 'img/portada', 'retiro.css']
/** Archivos que nombran algo, sin distinguir acentos ni mayúsculas, en su ruta o en su contenido. */
const nombran = (que: string, donde: Map<string, string> = contenido) => [...donde].filter(([f, s]) => plano(`${f}\n${s}`).includes(plano(que))).map(([f]) => f)

const TOKENS = 'public/styles/tokens.css'
const definidos = (css: string) => new Set([...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1] ?? ''))
const usados = (s: string) => [...s.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1] ?? '')

describe('nada del diseño anterior (006 CA9)', () => {
  it('revisa el código, los estilos y los guiones', () => {
    for (const f of ['src/server/pages/layout.tsx', 'public/js/acceso.js', TOKENS, 'scripts/check-deps.mjs']) expect(archivos).toContain(f)
    // Control: el buscador no distingue acentos ni mayúsculas.
    expect(nombran('talon', new Map([['a.tsx', '// El Talón'], ['b.tsx', '// La hoja']]))).toEqual(['a.tsx'])
  })

  it.each(ANTERIOR)('nadie nombra "%s"', (que) => {
    expect(nombran(que)).toEqual([])
  })

  it('el sistema de diseño ya no tiene tokens en retiro', () => {
    expect(read('docs/design/system.md')).not.toMatch(/en retiro/i)
    expect(contenido.get(TOKENS)).not.toMatch(/en retiro/i)
  })
})

describe('cada token se usa y cada token usado existe (006 CA9)', () => {
  const tokens = definidos(contenido.get(TOKENS) ?? '')
  const enUso = new Set([...contenido.values()].flatMap(usados))

  // Un dibujo servido como imagen no puede leer variables: ahí el color del token va escrito.
  const enDibujos = plano([...contenido].filter(([f]) => f.startsWith('public/') && f.endsWith('.svg')).map(([, svg]) => svg).join(''))
  const color = (t: string) => contenido.get(TOKENS)?.match(new RegExp(`${t}: (#[0-9A-F]{6});`))?.[1]
  const pintado = (t: string) => t.startsWith('--color-pieza-') && enDibujos.includes(plano(color(t) ?? 'sin color'))

  it('todo token se usa en algún estilo o guion, o en un dibujo de pieza', () => {
    expect(tokens.size).toBeGreaterThan(100)
    expect([...tokens].filter((t) => !enUso.has(t) && !pintado(t))).toEqual([])
  })

  it('todo token usado existe', () => {
    expect([...enUso].filter((t) => !tokens.has(t))).toEqual([])
  })
})
