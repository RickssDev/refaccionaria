import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { PROD, SITE, attr, canonical, loadCatalogFixture, meta, tags, text, title } from './helpers/catalog-fixture'
import { authApp, createUser, sessionCookie } from './helpers/auth'
import { addLink } from './helpers/correo'

// Spec 004, CA9 (P22): las páginas de cuentas no aparecen en buscadores y el menú público lleva a ellas.

let site: Awaited<ReturnType<typeof authApp>>
const cookies: Record<string, string | null> = {}
beforeAll(async () => {
  await loadCatalogFixture()
  site = await authApp({ bindings: PROD })
  for (const role of ['admin', 'empleado', 'cliente'] as const) cookies[role] = await site.login(await createUser({ role }))
  const pending = await createUser({ role: 'empleado', mustChange: true, tempExpiresAt: '2027-01-01T00:00:00.000Z' })
  // Spec 005: la página de la contraseña nueva se abre con su enlace.
  cookies.recuperar = `__Host-recuperar=${await addLink('recuperar', (await createUser()).id, { expiresAt: '2027-06-01T00:00:00.000Z' })}`
  cookies.pending = sessionCookie(await site.post('/login', { correo: pending.email, clave: pending.password }))
})
const PAGES = [
  ['/login', '', 'Entra a tu cuenta · Refaccionaria'],
  ['/registro', '', 'Crea tu cuenta · Refaccionaria'],
  ['/cuenta', 'cliente', 'Mi cuenta · Refaccionaria'],
  ['/contrasena', 'pending', 'Pon tu propia contraseña · Refaccionaria'],
  ['/empleado', 'empleado', 'Inicio · Refaccionaria'],
  ['/admin', 'admin', 'Inicio · Refaccionaria'],
  ['/admin/personal', 'admin', 'Personal · Refaccionaria'],
  ['/admin/personal/alta', 'admin', 'Dar de alta · Refaccionaria'],
  ['/recuperar', '', 'Recupera tu contraseña · Refaccionaria'],
  ['/recuperar/nueva', 'recuperar', 'Pon tu contraseña nueva · Refaccionaria'],
] as const

describe('páginas de cuentas en producción (CA9)', () => {
  it.each(PAGES)('%s: noindex, no-store y sin canónica', async (path, who, expected) => {
    const res = await site.get(path, { cookie: cookies[who] ?? null })
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('<meta name="robots" content="noindex">')
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(canonical(html)).toBeNull()
    expect(title(html)).toBe(expected)
    expect(meta(html, 'description')?.length).toBeGreaterThan(20)
  })

  it.each(['/recuperar/enlace?t=x', '/confirmar?t=x'])('%s solo redirige, con noindex y sin guardarse (005)', async (path) => {
    const res = await site.get(path)
    expect(res.status).toBe(302)
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })

  it('el enlace que no sirve también lleva noindex (005)', async () => {
    const res = await site.get('/recuperar/nueva')
    expect(res.status).toBe(410)
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(title(await res.text())).toBe('Este enlace ya no sirve · Refaccionaria')
  })

  it('no están en el mapa del sitio, y robots.txt no las bloquea para que se lea su noindex', async () => {
    const sitemap = await (await site.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`${SITE}/catalogo`)
    const robots = await (await site.get('/robots.txt')).text()
    expect(robots).toMatch(/^User-agent: \*/im)
    for (const [path] of PAGES) {
      expect(sitemap, path).not.toContain(`${SITE}${path}<`)
      expect(robots, path).not.toMatch(new RegExp(`^Disallow: ${path.split('/').slice(0, 2).join('/')}`, 'im'))
    }
    expect(robots).not.toMatch(/^Disallow: \/\s*$/im)
  })
})

it('las páginas públicas llevan a "Mi cuenta", igual con y sin sesión', async () => {
  await env.DB.prepare('UPDATE products SET is_demo = 0').run()
  for (const path of ['/', '/catalogo', '/catalogo/llantas', '/producto/balatas-delanteras-ft150', '/buscar?q=balatas', '/no-existe']) {
    const [out, inside] = await Promise.all([site.get(path), site.get(path, { cookie: cookies.admin ?? null })])
    const html = await out.text()
    // En la barra y fuera del menú: se ve sin abrir nada (006 CA1).
    const barra = html.slice(html.indexOf('<header'), html.indexOf('</header>')).replace(/<details[\s\S]*?<\/details>/, '')
    expect(tags(barra, 'a').filter((a) => attr(a, 'href') === '/login'), path).toHaveLength(1)
    expect(text(barra), path).toMatch(/WhatsApp Mi cuenta$/)
    expect(await inside.text(), path).toBe(html)
  }
})
