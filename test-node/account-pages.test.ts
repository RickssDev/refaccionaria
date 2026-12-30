import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { withLocalDb } from '../scripts/local-db'
import { ACCOUNTS, PASSWORD, TEMPORARY } from '../scripts/seed-accounts'
import { type Tab, openTab } from './browser'
import { LARGO, coloresForzados, desborde, tapados, toque } from './diseno-navegador'
import { ROOT, removeDir } from './helpers'

// Cuentas y paneles en el navegador (spec 004; CA2, CA4, CA5, P20): lo que solo se ve con la página
// dibujada y con teclado. Usa las cuentas de prueba de la base local y al final las deja como nuevas.

const { Launcher, launch } = await import('chrome-launcher')
const inCi = process.env.GITHUB_ACTIONS === 'true'
const chromePath = (() => {
  try {
    return Launcher.getInstallations()[0]
  } catch {
    return undefined
  }
})()
if (!chromePath && !inCi) console.warn('account-pages: no hay Chrome instalado; la prueba se salta')

const DEBUG_PORT = 9342
const [ADMIN, LUIS, DANIELA, , , JORGE] = ACCOUNTS.map((a) => a.email) as [string, string, string, string, string, string]
const LUIS_ID = ACCOUNTS[1]?.id ?? ''
const ROSA_ID = ACCOUNTS[4]?.id ?? ''
/** Spec 005: cliente con el correo confirmado, y una unión con Google pendiente para Jorge. */
const SOFIA = ACCOUNTS[6]?.email ?? ''
const UNION = 'u'.repeat(43)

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

describe.skipIf(!chromePath && !inCi)('cuentas en el navegador (004)', () => {
  let dev: ChildProcess | undefined
  let chrome: Awaited<ReturnType<typeof launch>> | undefined
  let base = ''
  let seeded = false
  const userDataDir = mkdtempSync(join(tmpdir(), 'cuentas-004-'))

  beforeAll(async () => {
    expect(chromePath, 'GitHub Actions debe tener Chrome').toBeTruthy()
    // Antes de levantar el servidor: dos procesos no escriben a la vez en la base local.
    node('node_modules/wrangler/bin/wrangler.js', 'd1', 'migrations', 'apply', 'DB', '--local')
    node('scripts/seed-accounts.ts')
    seeded = true
    await withLocalDb(undefined, async (db) => {
      const now = Date.now()
      await db
        .prepare("INSERT OR REPLACE INTO account_links (token_hash, kind, user_id, google_sub, created_at, expires_at) VALUES (?, 'google', ?, 'cuenta-de-prueba-union', ?, ?)")
        .bind(createHash('sha256').update(UNION).digest('hex'), ACCOUNTS[5]?.id ?? '', new Date(now).toISOString(), new Date(now + 3_600_000).toISOString())
        .run()
    })
    const port = await freePort()
    dev = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'dev', '--port', String(port), '--strictPort'], {
      cwd: ROOT,
      detached: process.platform !== 'win32',
      // Credenciales inventadas para ver el botón de Google; con `.dev.vars`, valen las de ese archivo.
      env: { ...process.env, CI: 'true', BROWSER: 'none', CLOUDFLARE_INCLUDE_PROCESS_ENV: 'true', GOOGLE_CLIENT_ID: 'ficticio.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'ficticio' },
      stdio: 'ignore',
    })
    base = `http://localhost:${port}`
    const deadline = Date.now() + 90_000
    while (!(await fetch(`${base}/login`).then((r) => r.ok, () => false))) {
      if (Date.now() > deadline) throw new Error('el servidor local no respondió')
      await new Promise((r) => setTimeout(r, 500))
    }
    chrome = await launch({ chromePath, port: DEBUG_PORT, userDataDir, chromeFlags: ['--headless=new', '--no-first-run', '--disable-gpu'] })
  }, 180_000)

  afterAll(async () => {
    await chrome?.kill()
    if (dev?.pid !== undefined) {
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(dev.pid), '/T', '/F'], { stdio: 'ignore' })
      else process.kill(-dev.pid, 'SIGTERM')
    }
    if (seeded) node('scripts/seed-accounts.ts')
    await removeDir(userDataDir)
  }, 90_000)

  /** Pestaña sin sesión del ancho pedido. */
  async function visit<T>(width: number, run: (tab: Tab) => Promise<T>): Promise<T> {
    const tab = await openTab(DEBUG_PORT, { width })
    try {
      await tab.send('Network.clearBrowserCookies')
      await tab.send('Emulation.setFocusEmulationEnabled', { enabled: true })
      return await run(tab)
    } finally {
      await tab.close()
    }
  }
  const fill = (values: Record<string, string>) =>
    Object.entries(values)
      .map(([id, v]) => `document.getElementById(${JSON.stringify(id)}).value = ${JSON.stringify(v)};`)
      .join('')
  const submit = (form: string) => `document.querySelector(${JSON.stringify(form)}).requestSubmit()`
  const path = (tab: Tab) => tab.evaluate<string>('location.pathname')
  async function login(tab: Tab, correo: string, clave = PASSWORD) {
    // Con una sesión abierta, "Entrar" lleva directo al inicio.
    await tab.send('Network.clearBrowserCookies')
    await tab.goto(`${base}/login`)
    await tab.navigate(fill({ correo, clave }) + submit('main form'))
  }
  async function press(tab: Tab, key: string, code: number, extra: object = {}) {
    const event = { key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}), ...extra }
    await tab.send('Input.dispatchKeyEvent', { type: 'keyDown', ...event })
    await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
  }
  const focused = (tab: Tab) => tab.evaluate<string>(`document.activeElement.id || document.activeElement.getAttribute('aria-label') || document.activeElement.innerText.trim().replace(/\\s+/g, ' ')`)
  /** Textos que no se ven completos en la primera pantalla. */
  const missing = (tab: Tab, texts: string[]) =>
    tab.evaluate<string[]>(`(() => {
      const all = [...document.querySelectorAll('body *')].filter((el) => [...el.children].every((c) => c.matches('svg')))
      const seen = (t) => all.some((el) => { const b = el.getBoundingClientRect(); return el.textContent.includes(t) && b.height > 0 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth })
      return ${JSON.stringify(texts)}.filter((t) => !seen(t))
    })()`)

  describe.each([390, 1440])('a %i px', (width) => {
    /** Accesible, sin desborde y siendo la página que se cree. */
    async function check(tab: Tab, title: string) {
      expect(await tab.evaluate('document.querySelector("h1").textContent')).toBe(title)
      expect(await tab.axe(), title).toEqual([])
      expect(await tab.evaluate('document.documentElement.scrollWidth'), title).toBeLessThanOrEqual(width)
    }

    it('entrar y registro, con y sin errores; el foco va al primer campo con error', async () => {
      await visit(width, async (tab) => {
        await tab.goto(`${base}/login`)
        await check(tab, 'Entra a tu cuenta')
        expect(await missing(tab, ['Correo', 'Contraseña', 'Entrar', 'Mi cuenta', 'Crear cuenta', ...(width < 900 ? ['Menú'] : ['Todo el catálogo'])])).toEqual([])
        expect(await tab.evaluate(`[...document.querySelectorAll('header details a')].map((a) => a.getAttribute('href'))`)).toContain('/catalogo')
        await tab.navigate(fill({ correo: JORGE, clave: 'no es esta' }) + submit('main form'))
        await check(tab, 'Entra a tu cuenta')
        expect(await tab.evaluate(`document.activeElement.matches('[role="alert"], [aria-invalid="true"]')`)).toBe(true)
        expect(await missing(tab, ['Correo o contraseña incorrectos.', 'Entrar'])).toEqual([])
        await tab.goto(`${base}/registro`)
        await check(tab, 'Crea tu cuenta')
        await tab.navigate(fill({ nombre: 'Ana', correo: 'ana@ejemplo', clave: 'password' }) + `document.querySelector('main form').noValidate = true;` + submit('main form'))
        expect(await focused(tab)).toBe('correo')
        expect(await missing(tab, ['Revisa 2 datos.', 'Crear cuenta'])).toEqual([])
        await tab.goto(`${base}/registro`)
        await tab.navigate(fill({ nombre: 'Ana', correo: 'ana@ejemplo.test', clave: 'password' }) + submit('main form'))
        await check(tab, 'Crea tu cuenta')
        expect(await focused(tab)).toBe('clave')
      })
    }, 60_000)

    it('cliente, empleado y contraseña temporal', async () => {
      await visit(width, async (tab) => {
        await login(tab, JORGE)
        await check(tab, 'Hola, Jorge')
        expect(await missing(tab, ['Salir', 'Mi cuenta', 'Ver la tienda', 'Ir al catálogo'])).toEqual([])
        await login(tab, LUIS)
        await check(tab, 'Hola, Luis')
        await tab.goto(`${base}/admin`)
        expect(await tab.axe()).toEqual([])
        await login(tab, DANIELA, TEMPORARY)
        expect(await path(tab)).toBe('/contrasena')
        await check(tab, 'Pon tu propia contraseña')
        expect(await missing(tab, ['Guardar y continuar'])).toEqual([])
      })
    }, 60_000)

    it('admin: inicio, Personal, confirmar y alta, con lo importante en la primera pantalla', async () => {
      await visit(width, async (tab) => {
        await login(tab, ADMIN)
        await check(tab, 'Hola, Marisol')
        expect(await missing(tab, ['Administrar personal', 'Salir', 'Personal', 'Ver la tienda'])).toEqual([])
        await tab.goto(`${base}/admin/personal`)
        await check(tab, 'Personal')
        expect(await missing(tab, ['Dar de alta', 'Luis Ortega', 'Daniela Ruiz', 'Activa', 'Pendiente'])).toEqual([])
        await tab.goto(`${base}/admin/personal?abrir=${LUIS_ID}`)
        await check(tab, 'Personal')
        await tab.goto(`${base}/admin/personal?abrir=${LUIS_ID}&confirmar=desactivar`)
        await check(tab, 'Personal')
        expect(await missing(tab, ['¿Desactivar la cuenta de Luis Ortega?', 'Desactivar cuenta', 'Cancelar'])).toEqual([])
        await tab.goto(`${base}/admin/personal/alta`)
        await check(tab, 'Dar de alta')
        expect(await missing(tab, ['Nombre', 'Correo', 'Crear cuenta'])).toEqual([])
      })
    }, 60_000)
  })

  it('a 320 px nada se sale, se encima ni se corta (WCAG 1.4.10)', async () => {
    const width = 320
    /** Lo que se sale de la pantalla o de su hoja, los textos de la barra encimados y los cortados. */
    const problems = (tab: Tab) =>
      tab.evaluate<string[]>(`(async () => {
        await document.fonts.ready
        const box = (node) => { const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect() }
        // Hasta dónde llega lo que se ve de cada elemento: el texto solo para lector de pantalla no cuenta.
        const right = (el) => Math.max(...[...el.childNodes].filter((n) => !n.matches?.('.sr-only')).map((n) => (n.matches ? n.getBoundingClientRect() : box(n)).right))
        const seen = [...document.querySelectorAll('body *')].filter((el) => !el.closest('svg, .sr-only') && el.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }))
        const name = (el) => el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 40)
        // Contra el ancho pedido: al emular un celular, innerWidth crece con la página.
        const out = document.documentElement.scrollWidth > ${width} ? ['desplazamiento ' + document.documentElement.scrollWidth] : []
        for (const el of seen) {
          const sheet = el.closest('.caja, .otra, .aviso')
          if (sheet && right(el) > sheet.getBoundingClientRect().right + 0.5) out.push('fuera de la hoja: ' + name(el))
          if (getComputedStyle(el).textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth) out.push('cortado: ' + name(el))
        }
        const texts = []
        const walk = document.createTreeWalker(document.querySelector('header'), NodeFilter.SHOW_TEXT)
        while (walk.nextNode()) if (walk.currentNode.data.trim() && seen.includes(walk.currentNode.parentElement)) texts.push(walk.currentNode)
        const edge = (node) => node.parentElement.closest('button, summary')?.getBoundingClientRect() ?? box(node)
        texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => {
          const [x, y] = [edge(a), edge(b)]
          if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 4) out.push('encimados: ' + a.data.trim() + ' / ' + b.data.trim())
        }))
        return [...new Set(out)]
      })()`)
    const found: Record<string, string[]> = {}
    await visit(width, async (tab) => {
      const look = async (title: string, label = title) => {
        expect(await tab.evaluate('document.querySelector("h1").textContent')).toBe(title)
        found[label] = await problems(tab)
      }
      await tab.goto(`${base}/login`)
      await look('Entra a tu cuenta')
      await tab.goto(`${base}/registro`)
      await look('Crea tu cuenta')
      await login(tab, JORGE)
      await look('Hola, Jorge')
      await login(tab, LUIS)
      await look('Hola, Luis')
      await tab.goto(`${base}/admin`)
      await look('Esta página es solo para admin')
      await login(tab, DANIELA, TEMPORARY)
      await look('Pon tu propia contraseña')
      await login(tab, ADMIN)
      await look('Hola, Marisol')
      await tab.goto(`${base}/admin/personal`)
      await look('Personal')
      // Control: un bloque ancho fuera de las hojas se tiene que notar.
      await tab.evaluate(`(() => { const wide = document.createElement('div'); wide.id = 'ancho'; wide.style.cssText = 'width:340px;height:1px'; document.querySelector('main').append(wide) })()`)
      expect(await problems(tab)).toEqual([expect.stringMatching(/^desplazamiento /)])
      await tab.evaluate(`document.getElementById('ancho').remove()`)
      await tab.evaluate(`document.querySelector('header .marca .solo-celular').textContent = 'María Guadalupe Hernández Martínez · Empleado'`)
      await look('Personal', 'Personal, con un nombre largo')
      await tab.goto(`${base}/admin/personal?abrir=${LUIS_ID}&confirmar=desactivar`)
      await look('Personal', 'Personal, al confirmar')
      await tab.goto(`${base}/admin/personal/alta`)
      await look('Dar de alta')
      await tab.goto(`${base}/admin/personal?abrir=${ROSA_ID}&confirmar=temporal`)
      await tab.navigate(submit(`form[action="/admin/personal/${ROSA_ID}/temporal"]`))
      await look('Contraseña nueva')
    })
    expect(Object.fromEntries(Object.entries(found).filter(([, list]) => list.length > 0))).toEqual({})
  }, 90_000)

  // 006 CA13: lo que escribe la gente puede no tener espacios donde partirse.
  it.each([320, 390, 1440])('acceso y cuenta a %i px: 44 px de toque, y un nombre y un correo de 250 letras no sacan nada', async (width) => {
    await visit(width, async (tab) => {
      const revisa = async (titulo: string, largos: string[]) => {
        expect(await tab.evaluate('document.querySelector("h1").textContent')).toBe(titulo)
        const { total, chicos } = await toque(tab, 'main')
        expect(total, titulo).toBeGreaterThan(0)
        expect(chicos, titulo).toEqual([])
        const cambiados = await tab.evaluate<number[]>(`${JSON.stringify(largos)}.map((s) => { const all = [...document.querySelectorAll(s)]; for (const el of all) { if (el.matches('input')) el.value = ${JSON.stringify(LARGO)}; else el.textContent = ${JSON.stringify(LARGO)} } return all.length })`)
        for (const n of cambiados) expect(n, titulo).toBeGreaterThan(0)
        expect(await desborde(tab, width), titulo).toBeLessThanOrEqual(0)
        const fuera = await tab.evaluate<string[]>(`[...document.querySelectorAll('main .caja, main .otra, main .aviso')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.className)`)
        expect(fuera, titulo).toEqual([])
      }
      await tab.goto(`${base}/login`)
      await revisa('Entra a tu cuenta', ['main input'])
      // Un correo sin cuenta: fallar con el de Jorge lo dejaría bloqueado para las demás pruebas.
      await tab.navigate(fill({ correo: `nadie${width}@ejemplo.test`, clave: 'no es esta' }) + submit('main form'))
      await revisa('Entra a tu cuenta', ['main input', 'main .aviso p'])
      await tab.goto(`${base}/registro`)
      await tab.navigate(fill({ nombre: 'Ana', correo: 'ana@ejemplo.test', clave: 'password' }) + submit('main form'))
      await revisa('Crea tu cuenta', ['main input', 'main .error span'])
      await login(tab, JORGE)
      await revisa('Hola, Jorge', ['main h1', 'main dd', 'header .solo-celular', 'header .quien b'])
      await login(tab, DANIELA, TEMPORARY)
      await revisa('Pon tu propia contraseña', ['main dd'])
      await login(tab, JORGE)
      await tab.goto(`${base}/admin`)
      await revisa('Esta página es solo para admin', ['main p'])
    })
  }, 60_000)

  it.each([320, 390, 900, 1440])('panel a %i px: 44 px de toque, y un nombre de 250 letras no saca ni tapa nada', async (width) => {
    await visit(width, async (tab) => {
      await login(tab, ADMIN)
      const rutas: [string, string[]][] = [
        ['/admin', ['.aviso p', '.persona b', '.persona span', '.datos dd']],
        [`/admin/personal?abrir=${LUIS_ID}`, ['.persona b', '.persona span']],
        [`/admin/personal?abrir=${LUIS_ID}&confirmar=desactivar`, ['.persona b', '.persona span', '#confirmar']],
        ['/admin/personal/alta', ['main input:not([type="radio"])']],
        ['temporal', ['.clave-temporal', '.datos dd', 'main .suave', '.aviso p']],
        ['/empleado', ['h1', '.datos dd']],
      ]
      for (const [ruta, largos] of rutas) {
        if (ruta === 'temporal') {
          await tab.goto(`${base}/admin/personal?abrir=${ROSA_ID}&confirmar=temporal`)
          await tab.navigate(submit('.pregunta form'))
          expect(await tab.evaluate('document.querySelector("h1").textContent')).toBe('Contraseña nueva')
        } else await tab.goto(`${base}${ruta}`)
        const { total, chicos } = await toque(tab, 'header, nav, main')
        expect(total, ruta).toBeGreaterThan(5)
        expect(chicos, ruta).toEqual([])
        const cambiados = await tab.evaluate<number[]>(`${JSON.stringify(['header .solo-celular', 'header .quien b', ...largos])}.map((s) => { const all = [...document.querySelectorAll(s)]; for (const el of all) { if (el.matches('input')) el.value = ${JSON.stringify(LARGO)}; else el.textContent = ${JSON.stringify(LARGO)} } return all.length })`)
        for (const n of cambiados) expect(n, ruta).toBeGreaterThan(0)
        expect(await desborde(tab, width), ruta).toBeLessThanOrEqual(0)
        const fuera = await tab.evaluate<string[]>(`[...document.querySelectorAll('.caja, .aviso, .pregunta, header .wrap')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.className)`)
        expect(fuera, ruta).toEqual([])
        // Cada control se puede tocar en su centro: ningún texto le quedó encima.
        expect(await tapados(tab, 'header, main'), ruta).toEqual([])
      }
    })
  }, 60_000)

  it.each([390, 900, 1200, 1440])('la vigencia más larga cabe en su renglón sin tocar "Administrar" a %i px', async (width) => {
    const gaps = await visit(width, async (tab) => {
      await login(tab, ADMIN)
      await tab.goto(`${base}/admin/personal`)
      return tab.evaluate<number[]>(`[...document.querySelectorAll('.vigencia')].map((v) => {
        v.textContent = 'Venció el 26 dic, 12:58 p. m.'
        const a = v.getBoundingClientRect(), b = v.closest('li').querySelector('summary').getBoundingClientRect()
        return a.bottom <= b.top || a.top >= b.bottom ? 99 : b.left - a.right
      })`)
    })
    expect(gaps.length).toBeGreaterThan(1)
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(8)
  }, 60_000)

  // Mientras carga la fuente propia se ve la del equipo, que puede ser más ancha (en Linux se salía 7 px).
  it.each([320, 390])('con una letra más ancha, la barra no se sale a %i px', async (width) => {
    const right = await visit(width, async (tab) => {
      await tab.goto(`${base}/login`)
      return tab.evaluate<number>(`(() => {
        for (const el of document.querySelectorAll('header, header *')) el.style.fontFamily = 'monospace'
        return Math.max(...[...document.querySelectorAll('header *:not(.sr-only)')].map((el) => el.getBoundingClientRect().right))
      })()`)
    })
    expect(right).toBeLessThanOrEqual(width)
  }, 60_000)

  it('axe detecta un campo sin etiqueta (control de la prueba)', async () => {
    const found = await visit(390, async (tab) => {
      await tab.goto(`${base}/login`)
      await tab.evaluate(`document.querySelector('label[for="correo"]').remove()`)
      return tab.axe()
    })
    expect(found.map((v) => v.id)).toContain('label')
  }, 60_000)

  it('la contraseña se puede pegar y ver, y al enviar vuelve a ocultarse (CA2)', async () => {
    await visit(390, async (tab) => {
      await tab.send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] })
      await tab.goto(`${base}/registro`)
      await tab.evaluate(`navigator.clipboard.writeText('una frase pegada')`)
      await tab.evaluate(`document.getElementById('clave').focus()`)
      await press(tab, 'v', 86, { modifiers: 2, commands: ['paste'] })
      expect(await tab.evaluate(`document.getElementById('clave').value`)).toBe('una frase pegada')
      const state = `[document.getElementById('clave').type, document.querySelector('.clave button').textContent, document.querySelector('.clave button').getAttribute('aria-label')]`
      expect(await tab.evaluate(state)).toEqual(['password', 'Ver', 'Ver contraseña'])
      await press(tab, 'Tab', 9)
      expect(await focused(tab)).toBe('Ver contraseña')
      await press(tab, 'Enter', 13)
      expect(await tab.evaluate(state)).toEqual(['text', 'Ocultar', 'Ocultar contraseña'])
      await tab.evaluate(`document.addEventListener('submit', (e) => e.preventDefault()); ${fill({ nombre: 'Ana', correo: 'ana@ejemplo.test' })} ${submit('main form')}`)
      expect(await tab.evaluate(state)).toEqual(['password', 'Ver', 'Ver contraseña'])
    })
  }, 60_000)

  it('un solo envío: el botón lo dice y el segundo se ignora', async () => {
    await visit(390, async (tab) => {
      await tab.goto(`${base}/login`)
      const r = await tab.evaluate<{ sent: number; text: string; disabled: string }>(`(async () => {
        let sent = 0
        document.addEventListener('submit', (e) => { if (!e.defaultPrevented) sent++; e.preventDefault() })
        ${fill({ correo: JORGE, clave: 'x' })}
        const form = document.querySelector('main form'); form.requestSubmit(); form.requestSubmit()
        await new Promise((ok) => setTimeout(ok, 50))
        const b = form.querySelector('[type="submit"]')
        return { sent, text: b.textContent, disabled: b.getAttribute('aria-disabled') }
      })()`)
      expect(r).toEqual({ sent: 1, text: 'Entrando…', disabled: 'true' })
    })
  }, 60_000)

  it('con teclado: menú, acciones, pregunta y cancelar, sin perder el foco (P20)', async () => {
    await visit(390, async (tab) => {
      await login(tab, ADMIN)
      await tab.goto(`${base}/admin/personal`)
      await press(tab, 'Tab', 9)
      expect(await focused(tab)).toBe('Ir al contenido')
      await press(tab, 'Tab', 9)
      await press(tab, 'Tab', 9)
      expect(await focused(tab)).toBe('Salir')
      for (const enlace of ['Inicio', 'Productos', 'Personal', 'Ver la tienda']) {
        await press(tab, 'Tab', 9)
        expect(await focused(tab)).toBe(enlace)
      }

      await tab.evaluate(`[...document.querySelectorAll('summary')].find((s) => s.textContent.includes('Luis Ortega')).focus()`)
      expect(await focused(tab)).toBe('Administrar a Luis Ortega')
      await press(tab, 'Enter', 13)
      expect(await focused(tab)).toBe('Cerrar a Luis Ortega')
      for (let i = 0; i < 3; i++) await press(tab, 'Tab', 9)
      expect(await focused(tab)).toBe('Desactivar')
      await tab.navigate('document.activeElement.click()')
      expect(await focused(tab)).toBe('confirmar')
      // Sin ancla: con ella, el navegador regresaba el foco a la pregunta un momento después.
      expect(await tab.evaluate('location.hash')).toBe('')
      await press(tab, 'Tab', 9)
      expect(await focused(tab)).toBe('Desactivar cuenta')
      await press(tab, 'Tab', 9)
      expect(await focused(tab)).toBe('Cancelar')
      await tab.navigate('document.activeElement.click()')
      expect(await focused(tab)).toBe('Cerrar a Luis Ortega')
    })
  }, 60_000)

  // /review R9 y R10.
  it('con teclado: el foco va al aviso de lo que se guardó y, al cerrar la pregunta, vuelve a la persona', async () => {
    await visit(390, async (tab) => {
      await login(tab, ADMIN)
      await tab.goto(`${base}/admin/personal?abrir=${ROSA_ID}&confirmar=rol`)
      await tab.evaluate(`document.querySelector('a.hacer').focus()`)
      expect(await focused(tab)).toBe('Cerrar a Rosa Mena')
      await tab.navigate('document.activeElement.click()')
      expect(await tab.evaluate(`document.querySelectorAll('.pregunta, details[open]').length`)).toBe(0)
      // El navegador atiende el ancla al dibujar la página.
      await tab.evaluate('new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))')
      await press(tab, 'Tab', 9)
      expect(await focused(tab)).toBe('Administrar a Rosa Mena')

      await tab.goto(`${base}/admin/personal?abrir=${LUIS_ID}&confirmar=rol`)
      await tab.navigate(submit('.pregunta form'))
      expect(await focused(tab)).toMatch(/^Luis Ortega ahora es admin\./)
      expect(await tab.evaluate('document.activeElement.getAttribute("role")')).toBe('status')
      await tab.goto(`${base}/admin/personal?abrir=${LUIS_ID}&confirmar=rol`)
      await tab.navigate(submit('.pregunta form'))
      expect(await focused(tab)).toMatch(/^Luis Ortega ahora es empleado\./)
    })
  }, 60_000)

  it('sin JavaScript, la opción lleva a la pregunta', async () => {
    await visit(390, async (tab) => {
      await login(tab, ADMIN)
      await tab.send('Emulation.setScriptExecutionDisabled', { value: true })
      await tab.goto(`${base}/admin/personal?abrir=${LUIS_ID}`)
      await tab.navigate(`document.querySelector('.opciones .btn-danger').click()`)
      // El navegador lleva el foco al ancla un momento después de cargar.
      for (let i = 0; i < 40 && (await focused(tab)) !== 'confirmar'; i++) await new Promise((r) => setTimeout(r, 50))
      expect(await focused(tab)).toBe('confirmar')
      await press(tab, 'Tab', 9)
      expect(await focused(tab)).toMatch(/^Hacer |^Desactivar cuenta/)
    })
  }, 60_000)

  it.each([[390, 'borderBottomColor'], [1440, 'borderLeftColor']] as const)('con colores forzados solo la sección actual del menú lleva filete a %i px (CA8)', async (width, lado) => {
    await visit(width, async (tab) => {
      await login(tab, ADMIN)
      await coloresForzados(tab)
      const bordes = await tab.evaluate<string[]>(`['.panel-nav a[aria-current]', '.panel-nav a:not([aria-current])'].map((s) => getComputedStyle(document.querySelector(s)).${lado})`)
      const fondo = await tab.evaluate('(() => { const d = document.createElement("i"); d.style.color = "Canvas"; document.body.append(d); return getComputedStyle(d).color })()')
      expect(bordes[1]).toBe(fondo)
      expect(bordes[0]).not.toBe(fondo)
    })
  }, 60_000)

  it('con colores forzados se distingue el paso actual de la recuperación (005 CA4)', async () => {
    await visit(390, async (tab) => {
      await tab.goto(`${base}/recuperar`)
      await coloresForzados(tab)
      const [actual, otro] = await tab.evaluate<string[]>(`['.pasos [aria-current]', '.pasos li:not([aria-current])'].map((s) => getComputedStyle(document.querySelector(s), '::before').borderTopColor)`)
      expect(actual).not.toBe(otro)
    })
  }, 60_000)

  it('a 320 px el panel conserva la "R" de la marca (system.md → Barra)', async () => {
    await visit(320, async (tab) => {
      await login(tab, ADMIN)
      expect(await tab.evaluate(`document.querySelector('header .marca-letra').checkVisibility()`)).toBe(true)
    })
  }, 60_000)

  it('al volver atrás después de salir, pide entrar (CA4)', async () => {
    await visit(390, async (tab) => {
      await login(tab, JORGE)
      expect(await path(tab)).toBe('/cuenta')
      await tab.navigate(submit('form[action="/salir"]'))
      await tab.navigate('history.back()')
      for (let i = 0; i < 40 && (await path(tab)) !== '/login'; i++) await new Promise((r) => setTimeout(r, 100))
      expect(await path(tab)).toBe('/login')
      expect(await tab.evaluate('document.body.textContent')).not.toContain(JORGE)
    })
  }, 60_000)

  it('sin JavaScript se entra igual y no hay botones que no harían nada', async () => {
    await visit(390, async (tab) => {
      await tab.send('Emulation.setScriptExecutionDisabled', { value: true })
      await tab.goto(`${base}/login`)
      expect(await tab.evaluate(`document.querySelectorAll('.clave button').length`)).toBe(0)
      await tab.navigate(fill({ correo: JORGE, clave: PASSWORD }) + `document.querySelector('main form [type="submit"]').click()`)
      expect(await path(tab)).toBe('/cuenta')
    })
  }, 60_000)

  /** Enlace del último correo simulado, en el puerto de esta prueba. */
  async function lastLink(): Promise<string> {
    const id = (await (await fetch(`${base}/correos-locales`)).text()).match(/\/correos-locales\/(\d+)/)?.[1]
    const url = (await (await fetch(`${base}/correos-locales/${id}`)).text()).match(/https?:\/\/[^"<\s]+\?t=[\w-]{43}/)?.[0]
    if (url === undefined) throw new Error('el último correo no trae enlace')
    const { pathname, search } = new URL(url)
    return base + pathname + search
  }

  // Spec 005: páginas de recuperar, confirmar y unir (CA4, CA5, CA8; P20).
  it.each([390, 1440])('recuperar, confirmar y unir a %i px: accesibles, con 44 px de toque, sin desborde y en orden con el teclado', async (width) => {
    await visit(width, async (tab) => {
      const revisa = async (titulo: string) => {
        expect(await tab.evaluate('document.querySelector("h1").textContent')).toBe(titulo)
        expect(await tab.axe(), titulo).toEqual([])
        const { total, chicos } = await toque(tab, 'main')
        expect(total, titulo).toBeGreaterThan(0)
        expect(chicos, titulo).toEqual([])
        expect(await tapados(tab, 'main'), titulo).toEqual([])
        expect(await desborde(tab, width), titulo).toBeLessThanOrEqual(0)
      }
      /** Con Tab desde el primer campo, el foco pasa por esto y en este orden. */
      const orden = async (campo: string, siguientes: string[]) => {
        await tab.evaluate(`document.getElementById(${JSON.stringify(campo)}).focus()`)
        const vistos: string[] = []
        while (vistos.length < siguientes.length) {
          await press(tab, 'Tab', 9)
          vistos.push(await focused(tab))
        }
        expect(vistos).toEqual(siguientes)
      }
      await tab.goto(`${base}/login`)
      await revisa('Entra a tu cuenta')
      await orden('correo', ['clave', 'Ver contraseña', '¿Olvidaste tu contraseña?', 'Entrar', 'Continuar con Google', 'Crear cuenta'])
      await tab.navigate(`document.querySelector('.olvido').click()`)
      await revisa('Recupera tu contraseña')
      await orden('correo', ['Enviar enlace', 'Volver a entrar'])
      await tab.navigate(fill({ correo: JORGE }) + submit('main form'))
      await revisa('Revisa tu correo')
      await tab.goto(await lastLink())
      expect(await tab.evaluate('location.pathname + location.search')).toBe('/recuperar/nueva')
      await revisa('Pon tu contraseña nueva')
      await orden('nueva', ['Ver contraseña nueva', 'Guardar contraseña'])
      await tab.navigate(fill({ nueva: 'password' }) + submit('main form'))
      expect(await focused(tab)).toBe('nueva')
      await revisa('Pon tu contraseña nueva')
      await tab.goto(`${base}/recuperar/enlace?t=x`)
      await revisa('Este enlace ya no sirve')

      await login(tab, JORGE)
      await tab.navigate(submit('form[action="/cuenta/confirmacion"]'))
      expect(await focused(tab)).toMatch(/^Te enviamos otro enlace\./)
      await revisa('Hola, Jorge')
      await tab.goto(await lastLink())
      expect(await path(tab)).toBe('/confirmar-correo')
      await revisa('Confirma tu correo')
      await tab.goto(`${base}/confirmar?t=x`)
      await revisa('Este enlace ya no sirve')

      await tab.send('Network.clearBrowserCookies')
      await tab.send('Network.setCookie', { name: '__Host-union', value: UNION, url: base, path: '/', secure: true, httpOnly: true, sameSite: 'Lax' })
      await tab.goto(`${base}/login/google/unir`)
      await revisa('Une tu cuenta con Google')
      await orden('clave', ['Ver contraseña de tu cuenta', '¿Olvidaste tu contraseña?', 'Unir y entrar'])
    })
  }, 90_000)

  it('sin JavaScript se recupera la contraseña completa y se entra con la nueva (005 CA4, CA5)', async () => {
    const nueva = 'una frase recuperada'
    await visit(390, async (tab) => {
      await tab.send('Emulation.setScriptExecutionDisabled', { value: true })
      const enviar = `document.querySelector('main form [type="submit"]').click()`
      await tab.goto(`${base}/recuperar`)
      await tab.navigate(fill({ correo: SOFIA }) + enviar)
      expect(await tab.evaluate('document.querySelector("h1").textContent')).toBe('Revisa tu correo')
      const link = await lastLink()
      await tab.goto(link)
      await tab.navigate(fill({ nueva }) + enviar)
      expect(await path(tab)).toBe('/login')
      expect(await tab.evaluate(`document.querySelector('main .aviso').textContent.trim()`)).toMatch(/^Contraseña guardada\./)
      await tab.navigate(fill({ correo: SOFIA, clave: nueva }) + enviar)
      expect(await path(tab)).toBe('/cuenta')
      await tab.goto(link)
      expect(await tab.evaluate('document.querySelector("h1").textContent')).toBe('Este enlace ya no sirve')
    })
  }, 60_000)

  it('se copia la contraseña temporal y esa contraseña entra (CA5)', async () => {
    await visit(390, async (tab) => {
      await tab.send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] })
      await login(tab, ADMIN)
      await tab.goto(`${base}/admin/personal?abrir=${LUIS_ID}&confirmar=temporal`)
      await tab.navigate(submit('.pregunta form'))
      expect(await tab.axe()).toEqual([])
      await tab.evaluate(`navigator.clipboard.writeText('')`)
      await tab.evaluate(`document.querySelector('.copiar button').click()`)
      for (let i = 0; i < 20 && (await tab.evaluate(`document.querySelector('.copiado').textContent`)) === ''; i++) await new Promise((r) => setTimeout(r, 50))
      expect(await tab.evaluate(`document.querySelector('.copiado').textContent`)).toBe('Copiada.')
      const copied = await tab.evaluate<string>('navigator.clipboard.readText()')
      expect(copied).toMatch(/^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/)
      await login(tab, LUIS, copied)
      expect(await path(tab)).toBe('/contrasena')
    })
  }, 60_000)
})
