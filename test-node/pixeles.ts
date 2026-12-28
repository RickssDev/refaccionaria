import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Resvg, initWasm } from '@resvg/resvg-wasm'

let ready: Promise<void> | null = null

export type Pixeles = { width: number; height: number; pixel: (x: number, y: number) => string; count: (color: string, box: { x: number; y: number; w: number; h: number }) => number }

/** Colores de un PNG, `#RRGGBB` o `transparente`; lo decodifica el mismo dibujante que lo hizo. */
export async function pixeles(png: Buffer): Promise<Pixeles> {
  // El script que dibuja pudo preparar ya el módulo en esta misma prueba; dos veces no se puede.
  ready ??= initWasm(readFileSync(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm'))).catch((e: unknown) => {
    if (!String(e).includes('Already initialized')) throw e
  })
  await ready
  const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)]
  const uri = `data:image/png;base64,${png.toString('base64')}`
  const data = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><image href="${uri}" width="${width}" height="${height}"/></svg>`).render().pixels
  const pixel = (x: number, y: number) => {
    const i = (y * width + x) * 4
    return (data[i + 3] ?? 0) < 255 ? 'transparente' : `#${[0, 1, 2].map((n) => (data[i + n] ?? 0).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
  }
  const count = (color: string, { x, y, w, h }: { x: number; y: number; w: number; h: number }) => {
    let n = 0
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (pixel(i, j) === color) n += 1
    return n
  }
  return { width, height, pixel, count }
}
