import { describe, expect, it } from 'vitest'
import { read } from './helpers'

// Spec 005, CA10 (P21): los programas de correo no leen variables CSS, así que los correos llevan los
// valores en línea; aquí se exige que cada uno sea el de un token del sistema.

const css = read('public/styles/tokens.css')
const declared = [...css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => ({ name: m[1] ?? '', value: (m[2] ?? '').trim() }))
const values = new Set(declared.map((t) => t.value.toUpperCase()))
const leadings = new Set(declared.filter((t) => t.name.startsWith('--leading-')).map((t) => t.value))
const body = declared.find((t) => t.name === '--font-sans')?.value.split(',')[0] ?? ''

async function mails(): Promise<string[]> {
  const t = await import('../src/server/mail/templates')
  const base = { to: 'a@ejemplo.test', name: 'Daniel', url: 'https://ejemplo.test/x?t=abc' }
  const at = new Date('2026-12-29T00:42:00.000Z')
  return [
    t.correoRecuperar(base).html,
    t.correoConfirmar(base).html,
    ...(['clave', 'temporal', 'google'] as const).map((cambio) => t.correoAviso({ ...base, cambio, at, googleDesconectado: true }).html),
  ]
}
const stylesOf = (html: string) => [...html.matchAll(/\sstyle="([^"]*)"/g)].map((m) => (m[1] ?? '').replaceAll('&#39;', "'"))

describe('estilos de los correos (P21)', () => {
  it('cada color, letra, medida e interlineado es el valor de un token', async () => {
    expect(values.size).toBeGreaterThan(50)
    for (const html of await mails()) {
      const styles = stylesOf(html)
      expect(styles.length).toBeGreaterThan(10)
      for (const s of styles) {
        for (const [color] of s.matchAll(/#[0-9a-f]{3,8}\b/gi)) expect(values, `${color} en "${s}"`).toContain(color.toUpperCase())
        for (const [size] of s.matchAll(/(?<![\w.])\d+(?:\.\d+)?px/g)) expect(values, `${size} en "${s}"`).toContain(size.toUpperCase())
        for (const m of s.matchAll(/px\/([\d.]+)/g)) expect(leadings, `interlineado ${m[1] ?? ''}`).toContain(m[1])
        for (const m of s.matchAll(/font:[^;]*?[\d.]+ ('[^;]+)/g)) expect(m[1]).toBe(`${body},Verdana,Arial,sans-serif`)
        expect(s, 'color con nombre o en otra notación').not.toMatch(/\b(?:rgb|hsl)a?\(|(?:color|background):\s*(?!#)[a-z]/i)
      }
    }
  })
})
