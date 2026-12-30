import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { withLocalDb } from '../scripts/local-db'
import { ACCOUNTS, PASSWORD } from '../scripts/seed-accounts'
import { type Tab, openTab } from './browser'
import { desborde, tapados, toque } from './diseno-navegador'
import { ROOT, removeDir } from './helpers'

// "Productos" en el navegador (spec 007; CA1, CA4, CA6, CA10, P20): lo que solo se ve con la página dibujada, con
// teclado o sin JavaScript. Usa la base local con piezas propias, que borra al empezar y al terminar.

const { Launcher, launch } = await import('chrome-launcher')
const inCi = process.env.GITHUB_ACTIONS === 'true'
const chromePath = (() => {
  try {
    return Launcher.getInstallations()[0]
  } catch {
    return undefined
  }
})()
if (!chromePath && !inCi) console.warn('product-pages: no hay Chrome instalado; la prueba se salta')

const DEBUG_PORT = 9343
const [ADMIN, EMPLEADO] = ACCOUNTS.map((a) => a.email) as [string, string]
const PIEZA = { id: '019b7900-0000-7000-8000-000000000001', slug: 'aaa-prueba-de-navegador', name: 'AAA Prueba de navegador', part: 'PRUEBA-NAV-1' }
/** Piezas de esta prueba: solo las suyas llevan este nº de parte. */
const PROPIAS = "SELECT id FROM products WHERE part_key LIKE 'pruebanav%'"

const node = (...args: string[]) => {
  const run = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 60_000 })
  if (run.status !== 0) throw new Error(`${args.join(' ')}: ${run.stderr}`)
}
const freePort = () =>
  new Promise<number>((ok) => {
    const server = createServer().listen(0, () => {
      const address = server.address()
      server.close(() => ok(address !== null && typeof address === 'object' ? address.port : 0))
    })
  })
const limpiar = () =>
  withLocalDb(undefined, async (db) => {
    await db.batch([db.prepare(`DELETE FROM product_compat WHERE product_id IN (${PROPIAS})`), db.prepare(`DELETE FROM products WHERE id IN (${PROPIAS})`)])
  })

describe.skipIf(!chromePath && !inCi)('productos en el navegador (007)', () => {
  let dev: ChildProcess | undefined
  let chrome: Awaited<ReturnType<typeof launch>> | undefined
  let base = ''
  let seeded = false
  const cookies: Record<string, object[]> = {}
  const userDataDir = mkdtempSync(join(tmpdir(), 'productos-007-'))

  beforeAll(async () => {
    expect(chromePath, 'GitHub Actions debe tener Chrome').toBeTruthy()
    node('node_modules/wrangler/bin/wrangler.js', 'd1', 'migrations', 'apply', 'DB', '--local')
    node('scripts/seed-catalog.ts')
    node('scripts/seed-accounts.ts')
    seeded = true
    await limpiar()
    await withLocalDb(undefined, async (db) => {
      const at = new Date().toISOString()
      await db
        .prepare(
          `INSERT INTO products (id, slug, name, name_key, part_number, part_key, category_id, price_cents, cost_cents, is_demo, created_at, updated_at)
           SELECT ?, ?, ?, 'aaapruebadenavegador', ?, 'pruebanav1', id, 18500, 11100, 1, ?, ? FROM categories WHERE slug = 'balatas'`,
        )
        .bind(PIEZA.id, PIEZA.slug, PIEZA.name, PIEZA.part, at, at)
        .run()
      await db.prepare('INSERT INTO product_compat (product_id, model_id, year_from, year_to) SELECT ?, id, year_from, year_to FROM moto_models ORDER BY id LIMIT 2').bind(PIEZA.id).run()
    })
    const port = await freePort()
    dev = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'dev', '--port', String(port), '--strictPort'], {
      cwd: ROOT,
      detached: process.platform !== 'win32',
      env: { ...process.env, CI: 'true', BROWSER: 'none' },
      stdio: 'ignore',
    })
    base = `http://localhost:${port}`
    const deadline = Date.now() + 90_000
    while (!(await fetch(`${base}/login`).then((r) => r.ok, () => false))) {
      if (Date.now() > deadline) throw new Error('el servidor local no respondió')
      await new Promise((r) => setTimeout(r, 500))
    }
    chrome = await launch({ chromePath, port: DEBUG_PORT, userDataDir, chromeFlags: ['--headless=new', '--no-first-run', '--disable-gpu'] })
    // Una sesión por rol para todas las pruebas: entrar de más dispararía el límite de intentos.
    for (const correo of [ADMIN, EMPLEADO]) {
      const tab = await openTab(DEBUG_PORT, { width: 390 })
      await tab.send('Network.clearBrowserCookies')
      await tab.goto(`${base}/login`)
      await tab.navigate(fill({ correo, clave: PASSWORD }) + `document.querySelector('main form').requestSubmit()`)
      cookies[correo] = ((await tab.send('Network.getCookies')) as { cookies: object[] }).cookies
      await tab.close()
    }
  }, 180_000)

  afterAll(async () => {
    await chrome?.kill()
    if (dev?.pid !== undefined) {
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(dev.pid), '/T', '/F'], { stdio: 'ignore' })
      else process.kill(-dev.pid, 'SIGTERM')
    }
    if (seeded) {
      await limpiar()
      node('scripts/seed-accounts.ts')
    }
    await removeDir(userDataDir)
  }, 90_000)

  let tab: Tab
  /** Abre una pestaña con la sesión de un rol. */
  async function visit(width: number, run: () => Promise<void>, { correo = ADMIN, js = true } = {}) {
    tab = await openTab(DEBUG_PORT, { width })
    try {
      await tab.send('Network.clearBrowserCookies')
      await tab.send('Network.setCookies', { cookies: cookies[correo] })
      await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true })
      if (!js) await tab.send('Emulation.setScriptExecutionDisabled', { value: true })
      await run()
    } finally {
      await tab.close()
    }
  }
  const fill = (values: Record<string, string>) => Object.entries(values).map(([id, v]) => `document.getElementById(${JSON.stringify(id)}).value = ${JSON.stringify(v)};`).join('')
  const click = (sel: string) => `document.querySelector(${JSON.stringify(sel)}).click()`
  const go = (path: string) => tab.goto(`${base}${path}`)
  const main = () => tab.evaluate<string>(`document.querySelector('main').innerText.replace(/\\s+/g, ' ')`)
  const path = () => tab.evaluate<string>('location.pathname')
  const focused = () => tab.evaluate<string>(`document.activeElement.id || document.activeElement.className || document.activeElement.tagName`)
  /** El foco puede llegar un momento después de cargar. */
  async function focusOn(expected: string) {
    for (let i = 0; i < 40 && !(await focused()).includes(expected); i++) await new Promise((r) => setTimeout(r, 50))
    expect(await focused()).toContain(expected)
  }
  const visible = (sel: string) => tab.evaluate<boolean>(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return b.top >= 0 && b.top < innerHeight })()`)
  const EDITAR = `/productos/${PIEZA.slug}/editar`

  const PAGINAS = ['/productos', `/productos?q=prueba&precio=${PIEZA.slug}`, '/productos?q=nada-asi', `/productos/${PIEZA.slug}`, `/productos/${PIEZA.slug}?ocultar=1`, '/productos/nueva', EDITAR]
  describe.each([390, 1440])('a %i px', (width) => {
    it('axe, toque y ancho en cada página', async () => {
      await visit(width, async () => {
        for (const p of [...PAGINAS, 'errores', 'aviso']) {
          if (p === 'errores') {
            await go('/productos/nueva')
            await tab.navigate(click('.pieza-guardar button'))
          } else if (p === 'aviso') {
            await go(EDITAR)
            await tab.navigate(fill({ precio: '1' }) + click('.pieza-guardar button'))
          } else await go(p)
          await tab.evaluate(`document.querySelectorAll('details').forEach((d) => (d.open = true))`)
          expect(await tab.axe(), p).toEqual([])
          expect(await desborde(tab, width), p).toBeLessThanOrEqual(0)
          // El de Enter no se ve ni se toca.
          await tab.evaluate(`document.querySelector('.pieza-form > button[aria-hidden]')?.remove()`)
          expect((await toque(tab, 'main, .panel-nav')).chicos, p).toEqual([])
          expect(await tapados(tab, 'main'), p).toEqual([])
        }
      })
    }, 60_000)
  })

  it.each([320, 390])('los paneles que ya existían siguen cabiendo con el menú nuevo a %i px', async (width) => {
    await visit(width, async () => {
      for (const p of ['/admin', '/admin/personal', '/contrasena', ...PAGINAS]) {
        await go(p)
        expect(await desborde(tab, width), p).toBeLessThanOrEqual(0)
        expect((await toque(tab, '.panel-nav')).chicos, p).toEqual([])
      }
    })
    await visit(width, async () => {
      for (const p of ['/empleado', '/productos', `/productos/${PIEZA.slug}`]) {
        await go(p)
        expect(await desborde(tab, width), p).toBeLessThanOrEqual(0)
        expect((await toque(tab, 'main, .panel-nav')).chicos, p).toEqual([])
      }
    }, { correo: EMPLEADO })
  }, 60_000)

  it('con JavaScript apagado: agregar con una moto, cambiar el precio y ocultar', async () => {
    await visit(390, async () => {
      await go('/productos/nueva')
      await tab.navigate(fill({ nombre: 'AAA Sin guion', parte: 'PRUEBA-NAV-2', precio: '50' }) + `document.getElementById('tipo').selectedIndex = 1; document.getElementById('moto').selectedIndex = 1;` + click('[value="agregar"]'))
      expect(await main()).toMatch(/Agregaste .*Todos sus años/)
      expect(await tab.evaluate('document.getElementById("nombre").value')).toBe('AAA Sin guion')
      await tab.navigate(click('.pieza-guardar button'))
      expect(await path()).toBe('/productos/aaa-sin-guion')
      expect(await main()).toContain('Pieza guardada.')
      await go('/productos?q=PRUEBA-NAV-2&precio=aaa-sin-guion')
      await tab.navigate(fill({ precio: '60' }) + click('.precio-form button'))
      expect(await main()).toContain('AAA Sin guion: antes $50.00, ahora $60.00.')
      await go('/productos/aaa-sin-guion')
      await tab.navigate(click('.pieza-acciones .btn-danger'))
      await tab.navigate(click('.pregunta button'))
      expect(await main()).toContain('Pieza oculta.')
      await tab.navigate(click('.pieza-acciones form button'))
      expect(await main()).toContain('Pieza a la vista.')
    }, { js: false })
  }, 60_000)

  it('Enter en un campo guarda; no quita una moto', async () => {
    await visit(390, async () => {
      await go(EDITAR)
      const event = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }
      await tab.evaluate(`(() => { const m = document.getElementById('marca'); m.value = 'Marca ${Date.now()}'; m.focus() })()`)
      await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', ...event })
      await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
      for (let i = 0; i < 100 && (await path().catch(() => EDITAR)) === EDITAR; i++) await new Promise((r) => setTimeout(r, 50))
      expect(await path()).toBe(`/productos/${PIEZA.slug}`)
      expect(await main()).toContain('Cambios guardados.')
      expect(await tab.evaluate('document.querySelectorAll(".a-motos li").length')).toBe(2)
    })
  }, 60_000)

  describe('el foco va a lo que hay que atender', () => {
    it('al primer error, al campo con aviso y al aviso de guardado', async () => {
      await visit(390, async () => {
        await go('/productos/nueva')
        await tab.navigate(fill({ nombre: 'AAA Foco' }) + click('.pieza-guardar button'))
        await focusOn('parte')
        await go(EDITAR)
        await tab.navigate(fill({ precio: '2' }) + click('.pieza-guardar button'))
        await focusOn('precio')
        expect(await main()).toContain('Queda por debajo del costo')
        await tab.navigate(fill({ precio: '185' }) + click('.pieza-guardar button'))
        await focusOn('aviso-bien')
      })
    }, 60_000)

    it('al precio, al abrirlo desde la lista', async () => {
      await visit(390, async () => {
        await go('/productos?q=prueba-nav-1')
        await tab.navigate(click(`#${PIEZA.slug} .pieza-accion`))
        await focusOn('precio')
        expect(await visible('#precio')).toBe(true)
      })
    }, 60_000)

    it('a lo que cambió en las motos, con la sección a la vista', async () => {
      await visit(390, async () => {
        await go(EDITAR)
        await tab.navigate(click('[value="quitar:1"]'))
        await focusOn('motos-cambio')
        expect(await main()).toContain('Quitaste')
        expect(await visible('#motos-cambio')).toBe(true)
        await tab.navigate(`document.getElementById('moto').selectedIndex = 3;` + click('[value="agregar"]'))
        await focusOn('motos-cambio')
        expect(await visible('#motos-cambio')).toBe(true)
      })
    }, 60_000)
  })

  it('el botón que se usó dice que está enviando', async () => {
    await visit(390, async () => {
      // Se detiene el envío de verdad para ver la página mientras "envía".
      const usar = (sel: string) =>
        tab.evaluate<string[]>(`(async () => {
          document.querySelector('iframe[name="nada"]') || document.body.insertAdjacentHTML('beforeend', '<iframe name="nada" title="nada"></iframe>')
          document.querySelector('.pieza-form').target = 'nada'
          document.querySelector(${JSON.stringify(sel)}).click()
          await new Promise((r) => setTimeout(r, 100))
          return [...document.querySelectorAll('.pieza-form button[aria-disabled]')].map((b) => b.textContent)
        })()`)
      for (const [sel, dice] of [['[value="agregar"]', 'Agregando…'], ['.pieza-guardar button', 'Guardando…'], ['.pieza-form > button', 'Guardando…']] as const) {
        await go('/productos/nueva')
        expect(await usar(sel), sel).toEqual([dice])
      }
    })
  }, 60_000)
})
