// Íconos del sitio (specs 002 CA7 y 006 CA9; system.md → Íconos): del SVG al PNG de 32 px, al de la pantalla de
// inicio de iOS y al `.ico` que piden los navegadores por costumbre. Se guardan en el repositorio y
// `test-node/icons.test.ts` comprueba que salen de aquí.
// Uso: node scripts/icons.ts   (solo al cambiar public/favicon.svg)
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Resvg, initWasm } from '@resvg/resvg-wasm'

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../public')

let ready: Promise<void> | null = null
async function png(svg: string, width: number): Promise<Buffer> {
  ready ??= initWasm(readFileSync(createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm')))
  await ready
  return Buffer.from(new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng())
}

/** El dibujo sin esquinas redondeadas: iOS las redondea solo, y las transparentes saldrían en negro. */
function fullBleed(svg: string): string {
  const square = svg.replace(/(<rect width="64" height="64") rx="[\d.]+"/, '$1')
  if (square === svg) throw new Error('favicon.svg: falta el recorte de 64×64 con esquinas redondeadas')
  return square
}

/** Contenedor `.ico` con un solo PNG de 32 px dentro. */
function ico(image: Buffer): Buffer {
  const header = Buffer.alloc(22)
  header.writeUInt16LE(1, 2) // tipo: ícono
  header.writeUInt16LE(1, 4) // una imagen
  header.writeUInt8(32, 6)
  header.writeUInt8(32, 7)
  header.writeUInt16LE(1, 10) // planos
  header.writeUInt16LE(32, 12) // bits por píxel
  header.writeUInt32LE(image.length, 14)
  header.writeUInt32LE(header.length, 18)
  return Buffer.concat([header, image])
}

/** Dibuja los tres archivos desde `public/favicon.svg`. */
export async function drawIcons(): Promise<Record<string, Buffer>> {
  const svg = readFileSync(join(PUBLIC, 'favicon.svg'), 'utf8')
  const small = await png(svg, 32)
  return { 'favicon-32.png': small, 'favicon.ico': ico(small), 'apple-touch-icon.png': await png(fullBleed(svg), 180) }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [name, data] of Object.entries(await drawIcons())) {
    writeFileSync(join(PUBLIC, name), data)
    console.log(`icons: public/${name} (${data.length} bytes)`)
  }
}
