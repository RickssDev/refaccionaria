import { describe, expect, it } from 'vitest'
import type { Tab, TabOptions } from './browser'

// Comprobaciones de la tienda rediseñada que solo se ven con la página dibujada (spec 006). Las llama
// `lighthouse.test.ts`, que ya tiene el servidor y el navegador levantados.

export type Navegador = {
  withTab: <T>(options: TabOptions, run: (tab: Tab) => Promise<T>) => Promise<T>
  /** Dirección del servidor local, ya levantado. */
  origen: () => string
}

/** Px que la página se sale del ancho pedido. No usa `innerWidth`: en celular Chrome lo agranda con la página. */
export const desborde = async (tab: Tab, width: number) => (await tab.evaluate<number>('document.documentElement.scrollWidth')) - width

/** Nombres de `partes` (nombre → selector) que no se ven completas en la primera pantalla. */
export const noSeVen = (tab: Tab, partes: Record<string, string>) =>
  tab.evaluate<string[]>(`(() => {
    const inside = (el) => { const b = el?.getBoundingClientRect(); return !!b && b.width > 0 && b.height > 0 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth && el.checkVisibility({ visibilityProperty: true }) }
    return Object.entries(${JSON.stringify(partes)}).filter(([, sel]) => !inside(document.querySelector(sel))).map(([name]) => name)
  })()`)

/** Controles visibles dentro de `raiz` y los que miden menos de 44 px (WCAG y P20). */
export const toque = (tab: Tab, raiz: string) =>
  tab.evaluate<{ total: number; chicos: string[] }>(`(() => {
    const all = [...document.querySelectorAll(${JSON.stringify(raiz)})].flatMap((r) => [...r.querySelectorAll('a, button, summary, select, input:not([type="hidden"])')])
      .filter((el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 0 && !el.matches('.saltar'))
    const small = all.filter((el) => { const b = el.getBoundingClientRect(); return b.width < 43.5 || b.height < 43.5 })
    return { total: all.length, chicos: small.map((el) => (el.textContent.trim() || el.getAttribute('aria-label') || el.id) + ' ' + Math.round(el.getBoundingClientRect().width) + '×' + Math.round(el.getBoundingClientRect().height)) }
  })()`)

async function tecla(tab: Tab, key: string, code: number) {
  const event = { key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) }
  await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', ...event })
  await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
}

/** Toca el centro de un elemento, como un dedo o un ratón: sirve también con JavaScript apagado. */
async function tocar(tab: Tab, selector: string) {
  const { x, y } = await tab.evaluate<{ x: number; y: number }>(`(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } })()`)
  for (const type of ['mousePressed', 'mouseReleased']) await tab.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
}

const SIEMPRE = {
  nombre: 'header .marca',
  buscador: 'header input[name="q"]',
  'botón Buscar': 'header .busca button',
  WhatsApp: 'header a.accion[href^="https://wa.me/"]',
  'Mi cuenta': 'header a.accion[href="/login"]',
}

export function encabezado({ withTab, origen }: Navegador): void {
  describe('encabezado en el navegador (006 CA1, CA13)', () => {
    it.each([
      [390, { ...SIEMPRE, Menú: 'header summary' }, ['.tipos-nav ul', '.datos-barra ul']],
      [900, { ...SIEMPRE, tipos: '.tipos-nav ul', 'todo el catálogo': '.tipos-nav a[href="/catalogo"]' }, ['header summary', '.datos-barra ul']],
      [1440, { ...SIEMPRE, tipos: '.tipos-nav ul', 'todo el catálogo': '.tipos-nav a[href="/catalogo"]', 'horario y dirección': '.datos-barra ul', teléfono: '.datos-barra a[href^="tel:"]' }, ['header summary']],
    ] as const)('a %i px se ve lo que toca, en la portada, el catálogo y "Entrar"', async (width, partes, ocultas) => {
      await withTab({ width }, async (tab) => {
        for (const path of ['/', '/catalogo', '/login']) {
          await tab.goto(`${origen()}${path}`)
          expect(await noSeVen(tab, partes), path).toEqual([])
          expect(await noSeVen(tab, Object.fromEntries(ocultas.map((o) => [o, o]))), path).toEqual([...ocultas])
        }
      })
    }, 60_000)

    it('el menú se abre con el teclado y dice lo que no cabe en la barra', async () => {
      await withTab({ width: 390 }, async (tab) => {
        await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true })
        await tab.goto(`${origen()}/catalogo`)
        const enfocado = () => tab.evaluate<string>('document.activeElement.textContent.trim()')
        await tecla(tab, 'Tab', 9)
        expect(await enfocado()).toBe('Ir al contenido')
        await tecla(tab, 'Tab', 9)
        expect(await enfocado()).toBe('Menú')
        await tecla(tab, 'Enter', 13)
        await tecla(tab, 'Tab', 9)
        expect(await enfocado()).toBe('Llantas')
        const enlaces = await tab.evaluate<string[]>(`[...document.querySelectorAll('header details a')].filter((a) => a.checkVisibility() && a.getBoundingClientRect().height >= 44).map((a) => a.textContent.trim())`)
        expect(enlaces).toEqual(['Llantas', 'Balatas', 'Baleros', 'Aceites', 'Filtros', 'Bujías', 'Transmisión', 'Cables', 'Todo el catálogo', 'Servicios', 'Dónde estamos'])
        expect(await tab.axe()).toEqual([])
      })
    }, 60_000)

    it('el menú también se abre con JavaScript apagado', async () => {
      await withTab({ width: 390 }, async (tab) => {
        await tab.send('Emulation.setScriptExecutionDisabled', { value: true })
        await tab.goto(`${origen()}/`)
        const visible = () => tab.evaluate<boolean>(`document.querySelector('header details a[href="/catalogo/llantas"]').checkVisibility()`)
        expect(await visible()).toBe(false)
        await tocar(tab, 'header summary')
        expect(await visible()).toBe(true)
      })
    }, 60_000)

    it.each([320, 390, 900])('todo lo que se toca arriba y en el pie mide 44 px a %i px (P20)', async (width) => {
      await withTab({ width }, async (tab) => {
        await tab.goto(`${origen()}/catalogo`)
        await tab.evaluate(`document.querySelector('header details').open = true`)
        const { total, chicos } = await toque(tab, 'header, .tipos-nav, footer')
        expect(total).toBeGreaterThan(20)
        expect(chicos).toEqual([])
      })
    }, 60_000)

    it('el foco se ve sobre negro y sobre blanco', async () => {
      await withTab({ width: 390 }, async (tab) => {
        await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true })
        await tab.goto(`${origen()}/catalogo`)
        const vistos: string[] = []
        // Saltar, Menú, marca, buscador, Buscar, WhatsApp, Mi cuenta y la primera miga.
        for (let i = 0; i < 8; i++) {
          await tecla(tab, 'Tab', 9)
          const r = await tab.evaluate<{ name: string; width: number; ratio: number }>(`(() => {
            const el = document.activeElement, s = getComputedStyle(el)
            const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number)
            const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
            // El contorno va separado del control: lo rodea el fondo del contenedor.
            let box = el.parentElement
            while (box !== document.documentElement && /rgba\\(0, 0, 0, 0\\)/.test(getComputedStyle(box).backgroundColor)) box = box.parentElement
            const bg = getComputedStyle(box).backgroundColor, [a, b] = [lum(rgb(s.outlineColor)), lum(/rgba\\(0, 0, 0, 0\\)/.test(bg) ? [255, 255, 255] : rgb(bg))].sort((x, y) => y - x)
            return { name: (el.textContent.trim() || el.getAttribute('aria-label') || el.id).replace(/\\s+/g, ' '), width: s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth), ratio: (a + 0.05) / (b + 0.05) }
          })()`)
          vistos.push(r.name)
          expect(r.width, r.name).toBeGreaterThanOrEqual(2)
          expect(r.ratio, r.name).toBeGreaterThanOrEqual(3)
        }
        expect(new Set(vistos).size).toBe(8)
        expect(vistos).toEqual(expect.arrayContaining(['Menú', 'q', 'Buscar', 'WhatsApp', 'Mi cuenta']))
      })
    }, 60_000)

    it.each([320, 390, 1440])('un texto de 100 letras sin espacios no saca nada de la pantalla a %i px (CA13)', async (width) => {
      await withTab({ width }, async (tab) => {
        const q = 'W'.repeat(100)
        await tab.goto(`${origen()}/buscar?q=${q}`)
        expect(await tab.evaluate(`document.querySelector('header input[name="q"]').value`)).toBe(q)
        expect(await desborde(tab, width)).toBeLessThanOrEqual(0)
      })
    }, 60_000)

    it('a 320 px ninguna página se desborda a lo ancho', async () => {
      await withTab({ width: 320 }, async (tab) => {
        for (const path of ['/', '/catalogo', '/buscar?q=balatas', '/producto/balatas-delanteras-ft150', '/login', '/registro', '/no-existe']) {
          await tab.goto(`${origen()}${path}`)
          expect(await desborde(tab, 320), path).toBeLessThanOrEqual(0)
        }
      })
    }, 60_000)
  })
}
