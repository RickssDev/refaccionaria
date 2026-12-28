import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { type Server, createServer } from 'node:http'
import { createServer as createNetServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { type Tab, type TabOptions, openTab } from './browser'
import { catalogo, desborde, encabezado, portada } from './diseno-navegador'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { ROOT, removeDir } from './helpers'

// Lighthouse sobre el servidor de desarrollo con los datos de prueba (spec 003, P20, P22).
// La 404 y la 503 se sirven con estado 200 desde una copia de su HTML, porque Lighthouse no mide
// documentos con estado de error. La 503 se arma con la app y una base que falla.

const { Launcher, launch } = await import('chrome-launcher')
const lighthouse = (await import('lighthouse')).default

const inCi = process.env.GITHUB_ACTIONS === 'true'
const chromePath = (() => {
  try {
    return Launcher.getInstallations()[0]
  } catch {
    return undefined
  }
})()
if (!chromePath && !inCi) console.warn('lighthouse: no hay Chrome instalado; la prueba se salta')

/** Puerto de depuración fijo: en Windows chrome-launcher no detecta el dinámico. */
const DEBUG_PORT = 9341

function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createNetServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, () => {
      const address = server.address()
      server.close(() => (address && typeof address === 'object' ? resolvePort(address.port) : reject(new Error('sin puerto'))))
    })
  })
}

function stop(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null) return
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  else process.kill(-child.pid, 'SIGTERM')
}

async function waitFor(url: string, ms: number): Promise<Response> {
  const deadline = Date.now() + ms
  let last: unknown
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.status < 500) return res
      last = res.status
    } catch (error) {
      last = error
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`sin respuesta de ${url}: ${String(last)}`)
}

/** HTML de una página con la base caída: la 503 del catálogo o la portada sin datos (200, 002 CA10). */
async function unavailableHtml(path: string, status: number): Promise<string> {
  // Por URL: el proyecto de tipos de Node no incluye los tipos del Worker.
  const appUrl = new URL('../src/server/app.ts', import.meta.url).href
  const { createApp } = (await import(appUrl)) as {
    createApp: () => { request: (url: string, init: object, env: object) => Promise<Response> }
  }
  const fail = () => Promise.reject(new Error('sin base'))
  const stmt = { bind: () => stmt, all: fail, first: fail, run: fail, raw: fail }
  const db = { prepare: () => stmt, batch: fail, exec: fail }
  const original = console.log
  console.log = () => {}
  try {
    const res = await createApp().request(`http://localhost${path}`, {}, {
      DB: db,
      ASSETS: { fetch: () => Promise.resolve(new Response('', { status: 404 })) },
      ENVIRONMENT: 'local',
      LOG_LEVEL: 'error',
      SITE_URL: '',
    })
    expect(res.status).toBe(status)
    return await res.text()
  } finally {
    console.log = original
  }
}

/** Portada: en reposo y con la base caída. */
const HOME_PAGES = ['/', '/__sin-base']
const A11Y_PAGES = [
  ...HOME_PAGES,
  '/catalogo',
  '/catalogo?marca=italika&modelo=ft150&anio=2020',
  '/catalogo?marca=bajaj&modelo=pulsar-ns200&anio=2020',
  '/catalogo/llantas',
  '/producto/balatas-delanteras-ft150',
  '/buscar?q=bd+ft150',
  '/buscar?q=valero',
  '/__404',
  '/__503',
]
/** Páginas que revisa axe, además de Lighthouse. */
const AXE_PAGES = [...A11Y_PAGES, '/buscar?q=balatas&marca=italika&modelo=ft150&anio=2020', '/buscar?q=balatas&marca=italika']
const SEO_PAGES = ['/', '/catalogo', '/producto/balatas-delanteras-ft150']
const FORM_FACTORS = [
  { name: '390', formFactor: 'mobile' as const, screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 3, disabled: false } },
  { name: '1440', formFactor: 'desktop' as const, screenEmulation: { mobile: false, width: 1440, height: 900, deviceScaleFactor: 1, disabled: false } },
]

describe.skipIf(!chromePath && !inCi)('Lighthouse (P20, P22)', () => {
  let dev: ChildProcess | undefined
  let proxy: Server | undefined
  let chrome: Awaited<ReturnType<typeof launch>> | undefined
  let base = ''
  /** Servidor directo: para navegar, porque el intermediario sigue las redirecciones. */
  let direct = ''
  let output = ''
  const userDataDir = mkdtempSync(join(tmpdir(), 'lh-003-'))

  beforeAll(async () => {
    expect(chromePath, 'GitHub Actions debe tener Chrome').toBeTruthy()
    const devPort = await freePort()
    dev = spawn('pnpm', ['dev', '--port', String(devPort), '--strictPort'], {
      cwd: ROOT,
      shell: process.platform === 'win32',
      detached: process.platform !== 'win32',
      env: { ...process.env, CI: 'true', BROWSER: 'none' },
    })
    dev.stdout?.on('data', (d: Buffer) => (output += d.toString()))
    dev.stderr?.on('data', (d: Buffer) => (output += d.toString()))
    const devUrl = `http://localhost:${devPort}`
    direct = devUrl
    const catalog = await waitFor(`${devUrl}/catalogo`, 180_000)
    expect(catalog.status, output.slice(-2000)).toBe(200)

    const snapshots: Record<string, string> = {
      '/__404': await (await fetch(`${devUrl}/no-existe`)).text(),
      '/__503': await unavailableHtml('/catalogo', 503),
      '/__sin-base': await unavailableHtml('/', 200),
    }
    const proxyPort = await freePort()
    proxy = createServer((req, res) => {
      const snap = snapshots[req.url ?? '']
      if (snap !== undefined) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(snap)
        return
      }
      fetch(`${devUrl}${req.url ?? '/'}`)
        .then(async (r) => {
          res.writeHead(r.status, { 'Content-Type': r.headers.get('Content-Type') ?? 'application/octet-stream' })
          res.end(Buffer.from(await r.arrayBuffer()))
        })
        .catch(() => {
          res.writeHead(502)
          res.end()
        })
    }).listen(proxyPort)
    base = `http://localhost:${proxyPort}`
    chrome = await launch({
      chromePath,
      port: DEBUG_PORT,
      userDataDir,
      chromeFlags: ['--headless=new', '--no-first-run', '--disable-gpu'],
    })
  }, 240_000)

  afterAll(async () => {
    await chrome?.kill()
    proxy?.close()
    if (dev) stop(dev)
    await removeDir(userDataDir)
  }, 30_000)

  async function audit(path: string, ff: (typeof FORM_FACTORS)[number]) {
    const result = await lighthouse(`${base}${path}`, {
      port: DEBUG_PORT,
      onlyCategories: ['seo', 'accessibility'],
      // Fuera de producción el sitio es noindex a propósito (test/robots.test.ts).
      skipAudits: ['is-crawlable'],
      formFactor: ff.formFactor,
      screenEmulation: ff.screenEmulation,
      logLevel: 'error',
    })
    const lhr = result?.lhr
    expect(lhr?.runtimeError, path).toBeUndefined()
    const failing = Object.values(lhr?.audits ?? {})
      .filter((a) => a.score !== null && a.score < 1 && a.scoreDisplayMode === 'binary')
      .map((a) => a.id)
    return {
      seo: Math.round((lhr?.categories.seo?.score ?? 0) * 100),
      a11y: Math.round((lhr?.categories.accessibility?.score ?? 0) * 100),
      failing,
    }
  }

  for (const ff of FORM_FACTORS) {
    it.each(A11Y_PAGES)(`Accesibilidad 100 a ${ff.name} px en %s`, async (path) => {
      const r = await audit(path, ff)
      expect(r.a11y, `${path}: ${r.failing.join(', ')}`).toBe(100)
      if (SEO_PAGES.includes(path)) expect(r.seo, `${path}: ${r.failing.join(', ')}`).toBeGreaterThanOrEqual(90)
    }, 120_000)
  }

  /** Abre una pestaña, hace la prueba y la cierra siempre. */
  async function withTab<T>(options: TabOptions, run: (tab: Tab) => Promise<T>): Promise<T> {
    const tab = await openTab(DEBUG_PORT, options)
    try {
      return await run(tab)
    } finally {
      await tab.close()
    }
  }

  // Spec 002, ADR 0007: axe sin violaciones serias ni críticas (P20).
  describe('axe (002, P20)', () => {
    // axe se salta lo que hay dentro de un `<details>` cerrado, aunque desde 900 px se vea.
    const abrirFiltro = (tab: Tab) => tab.evaluate(`document.querySelector('.filtro')?.setAttribute('open', '')`)

    it.each(AXE_PAGES.flatMap((path) => [390, 1440].map((width) => [width, path] as const)))('sin violaciones a %i px en %s', async (width, path) => {
      const found = await withTab({ width }, async (tab) => {
        await tab.goto(`${base}${path}`)
        await abrirFiltro(tab)
        return tab.axe()
      })
      expect(found).toEqual([])
    }, 60_000)

    it('las páginas de la portada son la portada (control de la prueba)', async () => {
      for (const path of HOME_PAGES) {
        const html = await (await fetch(`${base}${path}`)).text()
        expect(html, path).toMatch(/<h1\b[^>]*>Refacciones para tu moto y cuatrimoto<\/h1>/)
      }
    })

    it('detecta un campo sin etiqueta (control de la prueba)', async () => {
      const found = await withTab({ width: 1440 }, async (tab) => {
        await tab.goto(`${base}/catalogo`)
        await abrirFiltro(tab)
        await tab.evaluate(`document.querySelector('label[for="marca"]').remove()`)
        return tab.axe()
      })
      expect(found.map((v) => v.id)).toContain('select-name')
    }, 60_000)
  })

  encabezado({ withTab, origen: () => direct })
  catalogo({ withTab, origen: () => direct, base: () => base })
  portada({ withTab, origen: () => direct, base: () => base })

  // Spec 002: lo que solo se comprueba con la página dibujada.
  describe('portada en el navegador (002, 006)', () => {
    it.each([390, 900, 1024, 1440])('ninguna página se desborda a lo ancho a %i px', async (width) => {
      await withTab({ width }, async (tab) => {
        for (const path of ['/', '/buscar?q=balatas&marca=italika&modelo=ft150&anio=2020']) {
          await tab.goto(`${direct}${path}`)
          expect(await desborde(tab, width), path).toBeLessThanOrEqual(0)
        }
      })
    }, 60_000)

    it('detecta una página que se desborda en celular (control de la prueba)', async () => {
      await withTab({ width: 390 }, async (tab) => {
        await tab.goto(`${direct}/`)
        await tab.evaluate(`(() => { const d = document.createElement('div'); d.style.cssText = 'width:600px;height:10px'; document.querySelector('main').append(d) })()`)
        expect(await desborde(tab, 390)).toBe(210)
      })
    }, 60_000)

    it('el selector se acota en cadena y lleva a los resultados de esa moto (CA2)', async () => {
      const r = await withTab({ width: 390 }, async (tab) => {
        await tab.goto(`${direct}/`)
        const chain = await tab.evaluate<{ models: string[]; years: string[]; other: { models: string[]; years: string[]; model: string; year: string } }>(`(() => {
          const f = document.querySelector('#elige form').elements
          const pick = (el, v) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })) }
          const values = (el) => [...el.options].map((o) => o.value).filter(Boolean)
          pick(f.marca, 'italika'); const models = values(f.modelo)
          pick(f.modelo, 'ft150'); const years = values(f.anio)
          f.anio.value = '2020'
          pick(f.marca, 'honda')
          const other = { models: values(f.modelo), years: values(f.anio), model: f.modelo.value, year: f.anio.value }
          pick(f.marca, 'italika'); pick(f.modelo, 'ft150'); f.anio.value = '2020'
          return { models, years, other }
        })()`)
        await tab.navigate(`document.querySelector('#elige form button').click()`)
        return { ...chain, url: await tab.evaluate<string>('location.pathname + location.search'), h1: await tab.evaluate<string>(`document.querySelector('h1').textContent`) }
      })
      // Las listas completas: ni un modelo ni un año de más (/review R2).
      const italika = catalogoDemo.brands.find((b) => b.slug === 'italika')?.models ?? []
      const honda = catalogoDemo.brands.find((b) => b.slug === 'honda')?.models ?? []
      const ft150 = italika.find((m) => m.slug === 'ft150')
      expect([...r.models].sort()).toEqual(italika.map((m) => m.slug).sort())
      expect([...r.years].sort()).toEqual(Array.from({ length: 10 }, (_, i) => String(2015 + i)))
      expect([ft150?.yearFrom, ft150?.yearTo]).toEqual([2015, 2024])
      // Al cambiar de marca, sus modelos y nada elegido.
      expect([...r.other.models].sort()).toEqual(honda.map((m) => m.slug).sort())
      expect(r.other).toMatchObject({ years: [], model: '', year: '' })
      expect(r.url).toBe('/catalogo?marca=italika&modelo=ft150&anio=2020')
      expect(r.h1).toBe('Para tu Italika FT150 2020')
    }, 60_000)

    it('la búsqueda vacía de la barra lleva al catálogo completo, también con una moto elegida (006 CA2)', async () => {
      await withTab({ width: 390 }, async (tab) => {
        for (const path of ['/', '/catalogo?marca=italika&modelo=ft150&anio=2020']) {
          await tab.goto(`${direct}${path}`)
          await tab.navigate(`document.querySelector('header .busca button').click()`)
          expect(await tab.evaluate('location.pathname + location.search + location.hash'), path).toBe('/catalogo')
        }
      })
    }, 60_000)

    it.each(['/favicon.ico', '/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png'])('%s responde 200 con una imagen (CA7)', async (path) => {
      const res = await fetch(`${direct}${path}`)
      expect(res.status).toBe(200)
      expect(res.headers.get('Content-Type')).toMatch(/^image\//)
    })
  })
})
