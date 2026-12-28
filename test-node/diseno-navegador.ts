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

/** Controles de `raiz` que no se pueden tocar en su centro, porque algo les quedó encima. */
export const tapados = (tab: Tab, raiz: string) =>
  tab.evaluate<string[]>(`[...document.querySelectorAll(${JSON.stringify(raiz)})].flatMap((r) => [...r.querySelectorAll('a, button, summary, select, input:not([type="hidden"])')]).filter((el) => el.checkVisibility() && !el.matches('.saltar')).filter((el) => {
    el.scrollIntoView({ block: 'center' })
    const b = el.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
    return !(top && (el.contains(top) || top.contains(el)))
  }).map((el) => (el.innerText || el.name || el.className).slice(0, 30))`)

/** Colores forzados oscuros, como el alto contraste de Windows. */
export const coloresForzados = (tab: Tab) =>
  tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'dark' }] })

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

    // /review R1: el menú abierto empuja la página; nunca tapa lo que tiene el foco (WCAG 2.4.11).
    it.each([320, 390, 899])('con el menú abierto, todo lo que recibe el foco se ve entero a %i px', async (width) => {
      await withTab({ width }, async (tab) => {
        await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true })
        await tab.goto(`${origen()}/catalogo`)
        await tab.evaluate(`document.querySelector('header summary').focus()`)
        await tecla(tab, 'Enter', 13)
        const vistos: string[] = []
        const conObstaculo: string[] = []
        // Los 11 enlaces del menú, marca, buscador, Buscar, WhatsApp, y Mi cuenta.
        for (let i = 0; i < 16; i++) {
          await tecla(tab, 'Tab', 9)
          const { name, partes } = await tab.evaluate<{ name: string; partes: number }>(`(() => {
            const el = document.activeElement, b = el.getBoundingClientRect()
            const partes = [[0.1, 0.5], [0.5, 0.5], [0.9, 0.5], [0.5, 0.1], [0.5, 0.9]].filter(([x, y]) => { const t = document.elementFromPoint(b.left + b.width * x, b.top + b.height * y); return t && (el.contains(t) || t.contains(el)) }).length
            return { name: el.getAttribute('name') || el.getAttribute('aria-label') || el.innerText.trim().replace(/\\s+/g, ' '), partes }
          })()`)
          vistos.push(name)
          if (partes < 5) conObstaculo.push(name)
        }
        expect(vistos).toEqual(expect.arrayContaining(['Llantas', 'Dónde estamos', 'q', 'Buscar', 'WhatsApp', 'Mi cuenta']))
        expect(conObstaculo).toEqual([])
        // El buscador no se mueve de su lugar: sigue justo bajo la marca.
        expect(await tab.evaluate(`document.querySelector('.busca').getBoundingClientRect().bottom <= document.querySelector('.menu-lista').getBoundingClientRect().top`)).toBe(true)
        expect(await tab.evaluate(`document.querySelector('header details').open`)).toBe(true)
        expect(await desborde(tab, width)).toBeLessThanOrEqual(0)
      })
    }, 60_000)

    it('con colores forzados se distingue el tipo de pieza actual (CA1)', async () => {
      await withTab({ width: 1440 }, async (tab) => {
        await tab.goto(`${origen()}/catalogo/llantas`)
        await coloresForzados(tab)
        const bordes = await tab.evaluate<string[]>(`['.tipos-nav a[aria-current]', '.tipos-nav a:not([aria-current])'].map((s) => getComputedStyle(document.querySelector(s)).borderBottomColor)`)
        expect(bordes[0]).not.toBe(bordes[1])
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

    it.each([320, 390, 900, 1440])('todo lo que se toca arriba y en el pie mide 44 px a %i px (P20)', async (width) => {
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
        // Con la moto elegida sale además "Ver «…» para todas las motos".
        for (const moto of ['', '&marca=italika&modelo=ft150&anio=2020']) {
          await tab.goto(`${origen()}/buscar?q=${q}${moto}`)
          expect(await tab.evaluate(`document.querySelector('header input[name="q"]').value`)).toBe(q)
          expect(await tab.evaluate(`document.querySelectorAll('.tu-moto .enlace').length`)).toBe(moto === '' ? 0 : 1)
          expect(await desborde(tab, width), moto).toBeLessThanOrEqual(0)
          expect(await tapados(tab, 'header, main'), moto).toEqual([])
        }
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

/** Páginas del catálogo, con y sin estado de error (se sirven con copia en `base`). */
const LISTADOS = ['/catalogo', '/buscar?q=balatas']
export const LARGO = 'Refaccióninterminable'.repeat(12).slice(0, 250)

type Peso = { total: number; js: number; cls: number }

/** Bytes de la primera visita, de JavaScript, y cuánto brinca la página al cargar. */
async function pesar(tab: Tab, url: string, recorrer = false): Promise<Peso> {
  await tab.send('Network.enable', {})
  await tab.send('Network.setCacheDisabled', { cacheDisabled: true })
  await tab.goto(url)
  return tab.evaluate<Peso>(`(async () => {
    await document.fonts.ready
    if (${recorrer}) for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((ok) => setTimeout(ok, 60)) }
    await new Promise((ok) => setTimeout(ok, 300))
    const all = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
      .filter((e) => !/\\/@vite\\/|\\/@react|node_modules/.test(e.name))
    const cls = await new Promise((ok) => {
      let total = 0
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) total += e.value }).observe({ type: 'layout-shift', buffered: true })
      setTimeout(() => ok(total), 100)
    })
    const size = (list) => list.reduce((n, e) => n + (e.encodedBodySize || 0), 0)
    return { total: size(all), js: size(all.filter((e) => /\\.js(\\?|$)/.test(e.name))), cls }
  })()`)
}

export function catalogo({ withTab, origen, base }: Navegador & { base: () => string }): void {
  describe('catálogo, resultados y ficha en el navegador (006 CA5, CA6, CA13)', () => {
    it.each([
      [1440, 3],
      [900, 2],
      [390, 2],
      [320, 1],
    ])('a %i px hay %i tarjetas por fila', async (width, porFila) => {
      await withTab({ width }, async (tab) => {
        for (const path of LISTADOS) {
          await tab.goto(`${origen()}${path}`)
          const tops = await tab.evaluate<number[]>(`[...document.querySelectorAll('.piezas > li')].map((li) => Math.round(li.getBoundingClientRect().top + scrollY))`)
          expect(tops.length, path).toBeGreaterThan(3)
          expect(tops.filter((t) => t === tops[0]).length, path).toBe(porFila)
        }
      })
    }, 60_000)

    it('la primera fila del catálogo se ve completa, con su precio, a 1440 × 900 (CA5)', async () => {
      await withTab({ width: 1440, height: 900 }, async (tab) => {
        await tab.goto(`${origen()}/catalogo`)
        const partes = Object.fromEntries([1, 2, 3].flatMap((n) => [[`nombre ${n}`, `.piezas > li:nth-child(${n}) h2`], [`precio ${n}`, `.piezas > li:nth-child(${n}) .precio`]]))
        expect(await noSeVen(tab, partes)).toEqual([])
      })
    }, 60_000)

    it.each([
      [390, 844],
      [1440, 900],
    ])('la ficha dice lo que importa sin desplazarse a %i × %i (CA6)', async (width, height) => {
      await withTab({ width, height }, async (tab) => {
        for (const slug of ['balatas-delanteras-ft150', 'kit-arrastre-ft150']) {
          await tab.goto(`${origen()}/producto/${slug}`)
          const partes = { nombre: 'h1', imagen: '.ficha-img img', precio: '.compra .precio', disponibilidad: '.compra .estado', WhatsApp: '.compra a[href^="https://wa.me/"]' }
          expect(await noSeVen(tab, partes), slug).toEqual([])
        }
      })
    }, 60_000)

    it.each([
      [390, true],
      [390, false],
      [900, true],
      [900, false],
      [1440, true],
      [1440, false],
    ])('a %i px "Tu moto" y los tipos se alcanzan con el teclado (JavaScript: %s)', async (width, js) => {
      await withTab({ width }, async (tab) => {
        await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true })
        await tab.send('Emulation.setScriptExecutionDisabled', { value: !js })
        await tab.goto(`${origen()}/catalogo`)
        const visto = () => tab.evaluate<string>(`(() => { const el = document.activeElement; return el.checkVisibility({ contentVisibilityAuto: true }) && el.getBoundingClientRect().height > 0 ? (el.closest('details.filtro') ? el.id || el.textContent.trim().replace(/\\s+/g, ' ') : '') : 'no se ve' })()`)
        const orden: string[] = []
        for (let i = 0; i < 45 && !orden.includes('Cables 4'); i++) {
          await tecla(tab, 'Tab', 9)
          const nombre = await visto()
          if (nombre === '') continue
          orden.push(nombre)
          if (nombre.startsWith('Filtrar')) await tecla(tab, 'Enter', 13)
        }
        const panel = ['marca', 'modelo', 'anio', 'Ver piezas']
        expect(orden.slice(0, width < 900 ? 5 : 4)).toEqual(width < 900 ? ['Filtrar por moto o tipo de pieza', ...panel] : panel)
        expect(orden.at(-1)).toBe('Cables 4')
      })
    }, 60_000)

    // /review R14: de nada sirve decir qué elegir primero si sale cortado.
    it.each([320, 390, 900, 1200])('en "Elige tu moto" y "Tu moto", lo que dice cada lista cabe entero a %i px', async (width) => {
      await withTab({ width }, async (tab) => {
        for (const path of ['/', '/catalogo']) {
          await tab.goto(`${origen()}${path}`)
          const cortados = await tab.evaluate<string[]>(`(() => {
            for (const d of document.querySelectorAll('details.filtro')) d.open = true
            const lapiz = document.createElement('canvas').getContext('2d')
            const all = [...document.querySelectorAll('.moto select')].map((s) => { const c = getComputedStyle(s); lapiz.font = c.font; return [s.options[0].text, lapiz.measureText(s.options[0].text).width, s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)] })
            return all.length === 3 ? all.filter(([, texto, cabe]) => texto > cabe).map(([t]) => t) : ['no están las tres listas']
          })()`)
          expect(cortados, path).toEqual([])
        }
      })
    }, 60_000)

    it('con el filtro abierto a 390 px no hay violaciones, y axe detecta una etiqueta que falta', async () => {
      await withTab({ width: 390 }, async (tab) => {
        await tab.goto(`${origen()}/catalogo`)
        await tocar(tab, '.filtro > summary')
        expect(await tab.evaluate(`document.querySelector('#marca').checkVisibility()`)).toBe(true)
        expect(await tab.axe()).toEqual([])
        await tab.evaluate(`document.querySelector('label[for="marca"]').remove()`)
        expect((await tab.axe()).map((v) => v.id)).toContain('select-name')
      })
    }, 60_000)

    it.each([320, 390, 900])('todo lo que se toca mide 44 px a %i px (P20)', async (width) => {
      await withTab({ width }, async (tab) => {
        for (const path of ['/catalogo?marca=italika&modelo=ft150&anio=2020', '/buscar?q=balatas&marca=italika', '/buscar?q=valero', '/producto/balatas-delanteras-ft150', '/no-existe']) {
          await tab.goto(`${origen()}${path}`)
          await tab.evaluate(`document.querySelector('.filtro')?.setAttribute('open', '')`)
          const { total, chicos } = await toque(tab, 'main')
          expect(total, path).toBeGreaterThan(1)
          expect(chicos, path).toEqual([])
        }
      })
    }, 60_000)

    // 003/T057: un modelo largo se recorta con puntos y no empuja el año fuera del panel.
    it.each([320, 390, 900, 1440])('un modelo largo no saca nada del panel "Tu moto" a %i px', async (width) => {
      await withTab({ width }, async (tab) => {
        await tab.goto(`${origen()}/catalogo?marca=italika&modelo=ft150`)
        const r = await tab.evaluate<{ fuera: string[]; anio: number; alto: number }>(`(() => {
          const modelo = document.querySelector('#modelo')
          modelo.selectedOptions[0].textContent = ${JSON.stringify(LARGO)}
          const p = document.querySelector('.panel-moto').getBoundingClientRect()
          const fuera = [...document.querySelectorAll('.panel-moto select, .panel-moto button')].filter((el) => { const b = el.getBoundingClientRect(); return b.left < p.left || b.right > p.right }).map((el) => el.id)
          return { fuera, anio: document.querySelector('#anio').getBoundingClientRect().width, alto: modelo.getBoundingClientRect().height }
        })()`)
        expect(r.fuera).toEqual([])
        expect(r.anio).toBeGreaterThan(90)
        expect(r.alto).toBeLessThan(60)
      })
    }, 60_000)

    it.each([320, 390, 1440])('un nombre, una moto y un título de 250 letras no sacan nada de la pantalla a %i px (CA13)', async (width) => {
      await withTab({ width }, async (tab) => {
        const paginas: [string, string[]][] = [
          ['/catalogo?marca=italika&modelo=ft150&anio=2020', ['h1', '.tu-moto p', '.tarjeta h2', '.tarjeta .parte', '.tarjeta .queda', '.tarjeta .precio']],
          ['/producto/balatas-delanteras-ft150', ['h1', '.migas li:last-child span', '.ficha-cabeza .mono', '.compra .queda b', '.motos li', '.datos dd', '.detalle p']],
        ]
        for (const [path, partes] of paginas) {
          await tab.goto(`${origen()}${path}`)
          const faltan = await tab.evaluate<string[]>(`${JSON.stringify(partes)}.filter((s) => { const el = document.querySelector(s); if (el) el.textContent = ${JSON.stringify(LARGO)}; return !el })`)
          expect(faltan, path).toEqual([])
          expect(await desborde(tab, width), path).toBeLessThanOrEqual(0)
          // Dentro de una tarjeta lo que sobra se cortaría sin ensanchar la página: tampoco debe pasar.
          expect(await tab.evaluate(`[...document.querySelectorAll('.tarjeta')].filter((t) => t.scrollWidth > t.clientWidth).length`), path).toBe(0)
        }
        for (const path of ['/__404', '/__503']) {
          await tab.goto(`${base()}${path}`)
          await tab.evaluate(`document.querySelector('h1').textContent = ${JSON.stringify(LARGO)}`)
          expect(await desborde(tab, width), path).toBeLessThanOrEqual(0)
        }
      })
    }, 60_000)

    it('la primera visita pesa hasta 450 KB, con 100 KB de JavaScript y sin brincos (P22)', async () => {
      await withTab({ width: 390 }, async (tab) => {
        for (const path of ['/catalogo', '/buscar?q=balatas', '/producto/balatas-delanteras-ft150']) {
          const p = await pesar(tab, `${origen()}${path}`)
          expect(p.total, path).toBeGreaterThan(20 * 1024)
          expect(p.total, path).toBeLessThanOrEqual(450 * 1024)
          expect(p.js, path).toBeLessThanOrEqual(100 * 1024)
          expect(p.cls, path).toBeLessThanOrEqual(0.1)
        }
      })
    }, 60_000)
  })
}

export function portada({ withTab, origen, base }: Navegador & { base: () => string }): void {
  /** La portada con datos y con la base caída. */
  const paginas = (): [string, string][] => [
    ['/', `${origen()}/`],
    ['/__sin-base', `${base()}/__sin-base`],
  ]

  describe('portada rediseñada en el navegador (006 CA3, CA4, CA13)', () => {
    it.each([
      [390, 844, ['marca']],
      [1440, 900, ['marca', 'modelo', 'anio', 'botón']],
    ] as const)('a %i × %i se ve qué es, el buscador y "Elige tu moto" sin desplazarse (CA3)', async (width, height, campos) => {
      const todos = { marca: '#marca', modelo: '#modelo', anio: '#anio', botón: '#elige form button' }
      await withTab({ width, height }, async (tab) => {
        for (const [path, url] of paginas()) {
          await tab.goto(url)
          const partes = { negocio: 'header .marca', titular: 'h1', buscador: 'header input[name="q"]', 'Elige tu moto': '#elige h2', ...Object.fromEntries(campos.map((c) => [c, todos[c]])) }
          expect(await noSeVen(tab, partes), path).toEqual([])
        }
      })
    }, 60_000)

    // /review R2: los logotipos no cambian de color, así que conservan su fondo blanco.
    it('con colores forzados, cada logotipo de marca conserva su fondo blanco', async () => {
      await withTab({ width: 1440 }, async (tab) => {
        await tab.goto(`${origen()}/`)
        await coloresForzados(tab)
        const fondos = await tab.evaluate<string[]>(`[...document.querySelectorAll('.marcas img')].map((i) => getComputedStyle(i).backgroundColor)`)
        expect(fondos.length).toBeGreaterThan(3)
        expect(new Set(fondos)).toEqual(new Set(['rgb(255, 255, 255)']))
      })
    }, 60_000)

    it('mide cinco pantallas o menos a 1440 px y "Lo que más se pide" trae sus tarjetas, tres por fila', async () => {
      await withTab({ width: 1440, height: 900 }, async (tab) => {
        await tab.goto(`${origen()}/`)
        expect(await tab.evaluate<number>('document.documentElement.scrollHeight')).toBeLessThanOrEqual(4500)
        const tops = await tab.evaluate<number[]>(`[...document.querySelectorAll('.piezas > li')].map((li) => Math.round(li.getBoundingClientRect().top + scrollY))`)
        expect(tops).toHaveLength(6)
        expect(tops.filter((t) => t === tops[0])).toHaveLength(3)
      })
    }, 60_000)

    it.each([320, 390, 900, 1440])('nada se sale de la pantalla ni mide menos de 44 px a %i px, también con un nombre de 250 letras (CA13)', async (width) => {
      await withTab({ width }, async (tab) => {
        for (const [path, url] of paginas()) {
          await tab.goto(url)
          expect(await desborde(tab, width), path).toBeLessThanOrEqual(0)
          const { total, chicos } = await toque(tab, 'main')
          expect(total, path).toBeGreaterThan(10)
          expect(chicos, path).toEqual([])
          const partes = ['h1', '.promesas b', '.tipos b', '#taller dd', ...(path === '/' ? ['.tarjeta h3', '.tarjeta .queda'] : [])]
          const faltan = await tab.evaluate<string[]>(`${JSON.stringify(partes)}.filter((s) => { const el = document.querySelector(s); if (el) el.textContent = ${JSON.stringify(LARGO)}; return !el })`)
          expect(faltan, path).toEqual([])
          expect(await desborde(tab, width), path).toBeLessThanOrEqual(0)
          expect(await tab.evaluate(`[...document.querySelectorAll('.tarjeta, .tipo')].filter((t) => t.scrollWidth > t.clientWidth).length`), path).toBe(0)
        }
      })
    }, 60_000)

    it.each([390, 1440])('recorrida entera pesa hasta 600 KB, con 100 KB de JavaScript y sin brincos, a %i px (P22)', async (width) => {
      await withTab({ width }, async (tab) => {
        const p = await pesar(tab, `${origen()}/`, true)
        expect(p.total).toBeGreaterThan(150 * 1024)
        expect(p.total).toBeLessThanOrEqual(600 * 1024)
        expect(p.js).toBeLessThanOrEqual(100 * 1024)
        expect(p.cls).toBeLessThanOrEqual(0.1)
      })
    }, 60_000)
  })
}
