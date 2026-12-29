import { beforeEach, describe, expect, it } from 'vitest'
import { CONTENT_SECURITY_POLICY } from '../src/server/middleware/security-headers'
import { attr, h1s, tags, text } from './helpers/catalog-fixture'
import { authApp, clearAccess, createUser } from './helpers/auth'

// Spec 005, CA11 (TM13): en local los correos se leen en el mismo equipo; en otro entorno esa vista no existe.

beforeEach(clearAccess)
/** App con la bandeja de verdad, no con el correo sustituto. */
async function localApp(ENVIRONMENT = 'local') {
  const { mailerFor } = await import('../src/server/mail/mailer')
  return authApp({ mailer: mailerFor({ ENVIRONMENT: 'local' }), bindings: { ENVIRONMENT, SITE_URL: ENVIRONMENT === 'local' ? '' : 'https://refaccionaria.example' } })
}

describe('bandeja local (CA11)', () => {
  it('lista los correos, del más reciente al más antiguo, y muestra cada uno como lo vería su dueño', async () => {
    const site = await localApp()
    const [ana, beto] = [await createUser({ name: 'Ana Ríos' }), await createUser({ name: 'Beto Sol' })]
    await site.post('/recuperar', { correo: ana.email })
    await site.post('/recuperar', { correo: beto.email })
    const list = await site.get('/correos-locales')
    const html = await list.text()
    expect(list.status).toBe(200)
    expect(h1s(html)).toEqual(['Correos simulados'])
    expect(text(html).indexOf(beto.email)).toBeGreaterThan(0)
    expect(text(html).indexOf(beto.email)).toBeLessThan(text(html).indexOf(ana.email))
    expect(list.headers.get('Cache-Control')).toBe('no-store')
    expect(list.headers.get('X-Robots-Tag')).toBe('noindex')

    const href = tags(html, 'a').map((a) => attr(a, 'href')).find((h) => h?.startsWith('/correos-locales/')) ?? ''
    const mail = await site.get(href)
    const body = await mail.text()
    expect(mail.status).toBe(200)
    expect(text(body)).toContain('Hola, Beto.')
    expect(body).toMatch(/http:\/\/localhost:5173\/recuperar\/enlace\?t=/)
  })

  it('un correo que no está responde 404', async () => {
    const site = await localApp()
    for (const path of ['/correos-locales/99999', '/correos-locales/x']) expect((await site.get(path)).status, path).toBe(404)
  })

  it('solo el correo abierto admite estilos en línea; la lista y lo demás conservan su política', async () => {
    const site = await localApp()
    await site.post('/recuperar', { correo: (await createUser()).email })
    const href = tags(await (await site.get('/correos-locales')).text(), 'a').map((a) => attr(a, 'href')).find((h) => h?.startsWith('/correos-locales/')) ?? ''
    const csp = async (path: string) => (await site.get(path)).headers.get('Content-Security-Policy')
    expect(await csp(href)).toBe(CONTENT_SECURITY_POLICY.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'"))
    for (const path of ['/correos-locales', '/', '/login', '/recuperar']) expect(await csp(path), path).toBe(CONTENT_SECURITY_POLICY)
  })
})

it.each(['staging', 'production', 'otro'])('en %s la bandeja no existe, aunque haya correos en memoria (TM13)', async (ENVIRONMENT) => {
  const local = await localApp()
  await local.post('/recuperar', { correo: (await createUser()).email })
  const href = tags(await (await local.get('/correos-locales')).text(), 'a').map((a) => attr(a, 'href')).find((h) => h?.startsWith('/correos-locales/')) ?? ''
  expect((await local.get(href)).status).toBe(200)
  const site = await localApp(ENVIRONMENT)
  for (const path of ['/correos-locales', href]) {
    const res = await site.get(path)
    expect(res.status, path).toBe(404)
    expect(res.headers.get('Content-Security-Policy'), path).toBe(CONTENT_SECURITY_POLICY)
  }
})
