import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { type Server, createServer } from 'node:http'
import { createServer as createNetServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { type Tab, type TabOptions, openTab } from './browser'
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

/** Portada (spec 002): en reposo, con la búsqueda vacía y con la base caída. */
const HOME_PAGES = ['/', '/?busqueda=vacia', '/__sin-base']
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
    it.each(AXE_PAGES.flatMap((path) => [390, 1440].map((width) => [width, path] as const)))('sin violaciones a %i px en %s', async (width, path) => {
      const found = await withTab({ width }, async (tab) => {
        await tab.goto(`${base}${path}`)
        return tab.axe()
      })
      expect(found).toEqual([])
    }, 60_000)

    it('las páginas de la portada son la portada (control de la prueba)', async () => {
      for (const path of HOME_PAGES) {
        const html = await (await fetch(`${base}${path}`)).text()
        expect(html, path).toMatch(/<h1\b[^>]*>Refaccionaria<\/h1>/)
      }
    })

    it('detecta un campo sin etiqueta (control de la prueba)', async () => {
      const found = await withTab({ width: 390 }, async (tab) => {
        await tab.goto(`${base}/catalogo`)
        await tab.evaluate(`document.querySelector('label[for="marca"]').remove()`)
        return tab.axe()
      })
      expect(found.map((v) => v.id)).toContain('select-name')
    }, 60_000)
  })

  /** Px que la página se sale del ancho pedido. No usa `innerWidth`: en celular Chrome lo agranda con la página (/review R6). */
  const overflow = async (tab: Tab, width: number) => (await tab.evaluate<number>('document.documentElement.scrollWidth')) - width

  // Spec 002: lo que solo se comprueba con la página dibujada.
  describe('portada en el navegador (002)', () => {
    it.each([390, 900, 1024, 1440])('primera pantalla a %i px: el negocio completo y el buscador debajo (CA1)', async (width) => {
      const r = await withTab({ width }, async (tab) => {
        await tab.goto(`${direct}/`)
        return tab.evaluate<{ missing: string[]; search: number; view: number }>(`(() => {
          const view = innerHeight
          const inside = (el) => { const b = el?.getBoundingClientRect(); return !!b && b.height > 0 && b.top >= 0 && b.bottom <= view && b.left >= 0 && b.right <= innerWidth }
          const parts = { nombre: 'h1', frase: '.negocio .lema', local: '.negocio .local', horario: '.negocio .datos-negocio > div:nth-child(1)', direccion: '.negocio .datos-negocio > div:nth-child(2)', whatsapp: '.negocio .btn-primary', catalogo: '.nav a[href="/catalogo"]' }
          return { view, search: document.querySelector('#buscar').getBoundingClientRect().top,
            missing: Object.entries(parts).filter(([, sel]) => !inside(document.querySelector(sel))).map(([name]) => name) }
        })()`)
      })
      expect(r.missing).toEqual([])
      expect(r.search).toBeGreaterThanOrEqual(r.view)
    }, 60_000)

    it.each([900, 1024])('el campo "Año" se ve entero a %i px (K11)', async (width) => {
      const r = await withTab({ width }, async (tab) => {
        await tab.goto(`${direct}/`)
        return tab.evaluate<{ width: number; inside: boolean }>(`(() => {
          const f = document.querySelector('#anio').getBoundingClientRect(), s = document.querySelector('#buscar form').getBoundingClientRect()
          return { width: f.width, inside: f.left >= s.left && f.right <= s.right }
        })()`)
      })
      expect(r.inside).toBe(true)
      expect(r.width).toBeGreaterThan(200)
    }, 60_000)

    it.each([390, 900, 1024, 1440])('ninguna página se desborda a lo ancho a %i px', async (width) => {
      await withTab({ width }, async (tab) => {
        for (const path of ['/', '/?busqueda=vacia', '/buscar?q=balatas&marca=italika&modelo=ft150&anio=2020']) {
          await tab.goto(`${direct}${path}`)
          expect(await overflow(tab, width), path).toBeLessThanOrEqual(0)
        }
      })
    }, 60_000)

    it('detecta una página que se desborda en celular (control de la prueba)', async () => {
      await withTab({ width: 390 }, async (tab) => {
        await tab.goto(`${direct}/`)
        await tab.evaluate(`(() => { const d = document.createElement('div'); d.style.cssText = 'width:600px;height:10px'; document.querySelector('main').append(d) })()`)
        expect(await overflow(tab, 390)).toBe(210)
      })
    }, 60_000)

    // /review R5: si la entrada con movimiento falla, el buscador se queda invisible.
    it.each([390, 1440])('con movimiento, todo lo que entra termina a la vista a %i px', async (width) => {
      const r = await withTab({ width, reducedMotion: false }, async (tab) => {
        await tab.goto(`${direct}/`)
        return tab.evaluate<{ hidden: number; shown: { id: string; opacity: number; clip: string }[] }>(`(async () => {
          const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
          const all = [...document.querySelectorAll('[data-reveal]')]
          const isHidden = (el) => { const s = getComputedStyle(el); return s.opacity === '0' || s.clipPath.includes('100%') }
          const hidden = all.filter(isHidden).length
          // Cada elemento se queda a la vista hasta terminar de entrar; en total espera hasta 15 s de más.
          let left = 15_000
          const done = (el) => { const s = getComputedStyle(el); return s.opacity === '1' && !s.clipPath.includes('100%') }
          const shown = [...all, ...document.querySelectorAll('.lista-sheet .sello')]
          for (const el of shown) {
            el.scrollIntoView({ block: 'center', behavior: 'instant' })
            for (; left > 0 && !done(el); left -= 50) await wait(50)
          }
          return { hidden, shown: shown.map((el) => { const s = getComputedStyle(el); return { id: el.className || el.textContent, opacity: Number(s.opacity), clip: s.clipPath } }) }
        })()`)
      })
      // Al cargar había algo por entrar: la prueba no pasa porque nada se mueva.
      expect(r.hidden).toBeGreaterThan(0)
      expect(r.shown.length).toBeGreaterThan(8)
      for (const { id, opacity, clip } of r.shown) {
        expect(opacity, id).toBe(1)
        expect(clip, id).not.toContain('100%')
      }
    }, 60_000)

    // /review R13: a esta altura la segunda fila del anaquel asoma casi entera en la primera pantalla.
    it('al cargar, nada que ya esté a la vista queda oculto a 390 × 932 px', async () => {
      const r = await withTab({ width: 390, height: 932, reducedMotion: false }, async (tab) => {
        await tab.goto(`${direct}/`)
        return tab.evaluate<{ inEdge: number; hidden: string[] }>(`(async () => {
          await new Promise((ok) => setTimeout(ok, 1500))
          const seen = [...document.querySelectorAll('[data-reveal]')].filter((el) => el.getBoundingClientRect().top < innerHeight)
          return { inEdge: seen.filter((el) => el.getBoundingClientRect().bottom > innerHeight * 0.88).length, hidden: seen.filter((el) => getComputedStyle(el).opacity !== '1').map((el) => el.textContent) }
        })()`)
      })
      expect(r.inEdge).toBeGreaterThan(0)
      expect(r.hidden).toEqual([])
    }, 60_000)

    it('"Ver pieza" va separado de su flecha en catálogo, resultados y portada (/review R17)', async () => {
      await withTab({ width: 390 }, async (tab) => {
        for (const path of ['/', '/catalogo', '/buscar?q=balatas']) {
          await tab.goto(`${direct}${path}`)
          const gaps = await tab.evaluate<string[]>(`[...document.querySelectorAll('.renglon .ver')].map((a) => getComputedStyle(a).columnGap)`)
          expect(gaps.length, path).toBeGreaterThan(0)
          for (const g of gaps) expect(Number.parseFloat(g), path).toBeGreaterThan(0)
        }
      })
    }, 60_000)

    // /analyze A1 y A18: en ningún punto de la escena un texto baja de 4.5:1 ni un sello queda a medias.
    it.each([390, 1440])('"Cuenta clara" se lee en toda la escena a %i px (P20)', async (width) => {
      const steps = await withTab({ width, reducedMotion: false }, async (tab) => {
        await tab.goto(`${direct}/`)
        return tab.evaluate<{ p: number; ratios: number[]; stamps: number[] }[]>(`(async () => {
          const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
          const rgb = (c) => c.match(/[\\d.]+/g).slice(0, 3).map(Number)
          const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
          const scene = document.querySelector('[data-scene="cuenta"]')
          const paper = rgb(getComputedStyle(scene.querySelector('.sheet')).backgroundColor)
          const alpha = (el) => { let a = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) a *= Number(getComputedStyle(e).opacity); return a }
          const ratio = (el) => { const a = alpha(el), ink = rgb(getComputedStyle(el).color).map((v, i) => v * a + paper[i] * (1 - a)); return (lum(paper) + 0.05) / (lum(ink) + 0.05) }
          const top = scene.getBoundingClientRect().top + scrollY - innerHeight, end = scene.getBoundingClientRect().bottom + scrollY - innerHeight * 0.5
          const out = []
          for (let i = 0; i <= 12; i++) {
            const p = i / 12
            scrollTo({ top: top + (end - top) * p, behavior: 'instant' })
            // Más que la transición del sello (360 ms) y su espera (300 ms).
            await wait(800)
            out.push({ p, ratios: [...scene.querySelectorAll('dt, dd')].map(ratio), stamps: [...scene.querySelectorAll('dt')].map((d) => Number(getComputedStyle(d, '::after').opacity)) })
          }
          return out
        })()`)
      })
      expect(steps.length).toBe(13)
      for (const { p, ratios, stamps } of steps) {
        expect(ratios).toHaveLength(6)
        expect(Math.min(...ratios), `avance ${p}`).toBeGreaterThanOrEqual(4.5)
        for (const s of stamps) expect([0, 1], `sello a medias en ${p}`).toContain(s)
      }
      // La escena se mueve de verdad: al principio faltan sellos y al final están todos.
      expect(steps[0]?.stamps).toContain(0)
      expect(steps.at(-1)?.stamps).toEqual([1, 1, 1])
      expect(steps.some(({ ratios }) => Math.min(...ratios) < 7)).toBe(true)
    }, 60_000)

    it('el selector se acota en cadena y lleva a los resultados de esa moto (CA2)', async () => {
      const r = await withTab({ width: 390 }, async (tab) => {
        await tab.goto(`${direct}/`)
        const chain = await tab.evaluate<{ models: string[]; years: string[]; other: { models: string[]; years: string[]; model: string; year: string } }>(`(() => {
          const f = document.querySelector('#buscar form').elements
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
        await tab.navigate(`document.querySelector('#buscar form button').click()`)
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

    it('la búsqueda vacía vuelve a la portada con el foco en el campo y su mensaje a la vista (CA3)', async () => {
      const r = await withTab({ width: 390 }, async (tab) => {
        await tab.goto(`${direct}/`)
        await tab.navigate(`document.querySelector('#buscar form button').click()`)
        return tab.evaluate<{ url: string; focus: string; visible: boolean }>(`(() => {
          const b = document.querySelector('#buscar [role="alert"]').getBoundingClientRect()
          return { url: location.pathname + location.search + location.hash, focus: document.activeElement.id, visible: b.top >= 0 && b.bottom <= innerHeight }
        })()`)
      })
      expect(r).toEqual({ url: '/?busqueda=vacia#buscar', focus: 'q', visible: true })
    }, 60_000)

    it.each(['/favicon.ico', '/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png'])('%s responde 200 con una imagen (CA7)', async (path) => {
      const res = await fetch(`${direct}${path}`)
      expect(res.status).toBe(200)
      expect(res.headers.get('Content-Type')).toMatch(/^image\//)
    })
  })
})
