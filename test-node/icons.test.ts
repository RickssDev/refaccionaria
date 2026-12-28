import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ROOT, read } from './helpers'
import { pixeles } from './pixeles'

// Íconos del sitio (specs 002 CA7 y 006 CA9; system.md → Íconos): dibujados del SVG y guardados en el repositorio.

const FRANJAS = ['#F5DA83', '#F6AE4D', '#E96A47', '#D43F3B']
const NEGRO = '#141211'
const file = (name: string) => join(ROOT, 'public', name)
const bytes = (name: string) => readFileSync(file(name))

function pngSize(b: Buffer) {
  expect(b.subarray(1, 4).toString('ascii')).toBe('PNG')
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}

/** Por URL: así el archivo de prueba carga aunque el script no exista. */
const script = async () => (await import(new URL('../scripts/icons.ts', import.meta.url).href)) as { drawIcons: () => Promise<Record<string, Uint8Array>> }

describe('íconos del sitio (CA7)', () => {
  let drawn: Record<string, Uint8Array>
  beforeAll(async () => {
    drawn = await (await script()).drawIcons()
  })

  it('el SVG es una "R" en trazos sobre las cuatro franjas del sistema, sin texto ni recursos ajenos', () => {
    const svg = read('public/favicon.svg')
    expect(svg).not.toMatch(/<text\b|<script\b|<style\b|<image\b|href=|\son\w+=/i)
    const css = read('public/styles/tokens.css')
    FRANJAS.forEach((c, i) => expect(css).toContain(`--sol-${i + 1}: ${c};`))
    expect(css).toContain(`--color-text: ${NEGRO};`)
    // De arriba abajo: las cuatro franjas y, encima, la letra.
    expect([...svg.matchAll(/(?:fill|stroke)="(#[0-9a-fA-F]+)"/g)].map((m) => (m[1] ?? '').toUpperCase())).toEqual([...FRANJAS, NEGRO])
  })

  it('el de iOS llega hasta el borde: ninguna esquina transparente, con las franjas a los lados', async () => {
    const { pixel } = await pixeles(bytes('apple-touch-icon.png'))
    for (const x of [0, 179]) {
      expect(pixel(x, 0)).toBe(FRANJAS[0])
      expect(pixel(x, 179)).toBe(FRANJAS[3])
      expect(pixel(x, 67)).toBe(FRANJAS[1])
      expect(pixel(x, 112)).toBe(FRANJAS[2])
    }
    expect(pixel(60, 60)).toBe(NEGRO)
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

  it('los archivos guardados son los que dibuja el script', () => {
    expect(Object.keys(drawn).sort()).toEqual(['apple-touch-icon.png', 'favicon-32.png', 'favicon.ico'])
    for (const [name, data] of Object.entries(drawn)) expect(Buffer.from(data).equals(bytes(name)), name).toBe(true)
  })
})
