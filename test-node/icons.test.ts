import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from './helpers'

// Íconos del sitio (spec 002, CA7; system.md → Íconos): dibujados del SVG y guardados en el repositorio.

const TOKENS = new Set([...read('public/styles/tokens.css').matchAll(/--color-[\w-]+:\s*(#[0-9a-fA-F]{6})/g)].map((m) => (m[1] ?? '').toUpperCase()))
const file = (name: string) => join(ROOT, 'public', name)
const bytes = (name: string) => readFileSync(file(name))

function pngSize(b: Buffer) {
  expect(b.subarray(1, 4).toString('ascii')).toBe('PNG')
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}

describe('íconos del sitio (CA7)', () => {
  it('el SVG usa solo colores del sistema y trazos, sin texto ni recursos ajenos', () => {
    const svg = read('public/favicon.svg')
    expect(svg).not.toMatch(/<text\b|<script\b|<image\b|href=/i)
    const used = [...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]+)"/g)].map((m) => (m[1] ?? '').toUpperCase())
    expect(used.length).toBeGreaterThanOrEqual(2)
    for (const c of used) expect(TOKENS, c).toContain(c)
  })

  it.each([['favicon-32.png', 32], ['apple-touch-icon.png', 180]] as const)('%s mide %i px', (name, size) => {
    expect(pngSize(bytes(name))).toEqual({ width: size, height: size })
  })

  it('favicon.ico contiene el PNG de 32 px', () => {
    const ico = bytes('favicon.ico')
    // Cabecera: reservado 0, tipo 1 (ícono), una imagen.
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)]).toEqual([0, 1, 1])
    expect([ico.readUInt8(6), ico.readUInt8(7)]).toEqual([32, 32])
    const [size, offset] = [ico.readUInt32LE(14), ico.readUInt32LE(18)]
    expect(ico.length).toBe(offset + size)
    expect(ico.subarray(offset).equals(bytes('favicon-32.png'))).toBe(true)
  })

  it('los archivos guardados son los que dibuja el script', async () => {
    expect(existsSync(join(ROOT, 'scripts/icons.ts'))).toBe(true)
    // Por URL: así el archivo de prueba carga aunque el script no exista.
    const { drawIcons } = (await import(new URL('../scripts/icons.ts', import.meta.url).href)) as { drawIcons: () => Promise<Record<string, Uint8Array>> }
    const drawn = await drawIcons()
    expect(Object.keys(drawn).sort()).toEqual(['apple-touch-icon.png', 'favicon-32.png', 'favicon.ico'])
    for (const [name, data] of Object.entries(drawn)) expect(Buffer.from(data).equals(bytes(name)), name).toBe(true)
  })
})
