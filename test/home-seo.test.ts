import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { NEGOCIO, direccionTexto, horarioTexto } from '../src/shared/config/negocio'
import { OTRO_NEGOCIO, PROD, SITE, attr, canonical, get, h1s, loadCatalogFixture, meta, tags, text, title } from './helpers/catalog-fixture'

// SEO técnico de la portada e íconos en todas las páginas (spec 002, CA6, CA7, P22).
beforeAll(loadCatalogFixture)
afterEach(() => vi.restoreAllMocks())

const NOINDEX = /<meta name="robots" content="noindex">/

describe('portada en producción (CA6)', () => {
  it('título y descripción propios, canónica absoluta, un h1 y vista previa con imagen general', async () => {
    const { res, html } = await get('/', PROD)
    expect(res.headers.get('X-Robots-Tag')).toBeNull()
    expect(html).not.toMatch(NOINDEX)
    expect(title(html)).toBe('Refaccionaria · Refacciones para tu moto')
    const description = meta(html, 'description') ?? ''
    expect(description.length).toBeGreaterThan(70)
    expect(description.length).toBeLessThanOrEqual(160)
    expect(description).not.toBe(meta((await get('/catalogo', PROD)).html, 'description'))
    expect(canonical(html)).toBe(`${SITE}/`)
    expect(html.match(/<link rel="canonical"/g)).toHaveLength(1)
    expect(h1s(html)).toHaveLength(1)
    expect(meta(html, 'og:title')).toBe(title(html))
    expect(meta(html, 'og:description')).toBe(description)
    expect(meta(html, 'og:type')).toBe('website')
    expect(meta(html, 'og:url')).toBe(`${SITE}/`)
    expect(meta(html, 'og:image')).toBe(`${SITE}/og/portada.png`)
    expect(meta(html, 'og:image:width')).toBe('1200')
    expect(meta(html, 'og:image:height')).toBe('630')
    expect(meta(html, 'og:image:alt')).toContain(NEGOCIO.nombre)
  })

  it('AutoRepair con los mismos datos que se ven', async () => {
    const { html } = await get('/', PROD)
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    expect(blocks).toHaveLength(1)
    const data = JSON.parse(blocks[0]?.[1] ?? 'null') as Record<string, unknown>
    expect(data).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'AutoRepair',
      name: NEGOCIO.nombre,
      url: `${SITE}/`,
      image: `${SITE}/og/portada.png`,
      telephone: NEGOCIO.telefono.internacional,
      address: { '@type': 'PostalAddress', streetAddress: direccionTexto(), addressCountry: 'MX' },
      openingHoursSpecification: NEGOCIO.horario.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.dias, opens: h.abre, closes: h.cierra })),
    })
    const visible = text(html.replace(/<head>[\s\S]*?<\/head>/, ''))
    for (const s of [data.name as string, direccionTexto(), NEGOCIO.telefono.texto, ...NEGOCIO.horario.map(horarioTexto)]) expect(visible).toContain(s)
  })

  // /review 002 R3
  it('AutoRepair cambia con la configuración', async () => {
    for (const k of Object.keys(OTRO_NEGOCIO) as (keyof typeof OTRO_NEGOCIO)[]) vi.spyOn(NEGOCIO, k, 'get').mockReturnValue(OTRO_NEGOCIO[k])
    const { html } = await get('/', PROD)
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? 'null') as Record<string, unknown>
    expect(data).toMatchObject({
      telephone: '+526640001133',
      openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Tuesday', 'Wednesday'], opens: '07:30', closes: '12:15' }],
    })
    // Sin fijar en qué campo va cada parte: separarlas es la deuda 002/R10.
    for (const s of ['Avenida Ejemplo 45', 'Las Lomas', 'Tijuana', 'Baja California', '22000']) expect(JSON.stringify(data.address)).toContain(s)
  })
})

describe('direcciones que no se indexan (CA6, CA9, TM6)', () => {
  it.each(['/?busqueda=vacia', '/?x=1', '/?utm_source=a'])('%s: noindex y canónica a la portada', async (path) => {
    const { res, html } = await get(path, PROD)
    expect(res.status).toBe(200)
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(html).toMatch(NOINDEX)
    expect(canonical(html)).toBe(`${SITE}/`)
  })

  it.each(['local', 'staging'])('fuera de producción (%s): noindex y sin canónica', async (ENVIRONMENT) => {
    const { res, html } = await get('/', { ENVIRONMENT, SITE_URL: SITE })
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(html).toMatch(NOINDEX)
    expect(canonical(html)).toBeNull()
  })
})

describe('íconos y color de tema (CA7)', () => {
  it.each(['/', '/catalogo', '/no-existe'])('%s los declara', async (path) => {
    const { html } = await get(path)
    const icons = tags(html, 'link').filter((t) => /icon/.test(attr(t, 'rel') ?? ''))
    expect(icons.map((t) => [attr(t, 'rel'), attr(t, 'href'), attr(t, 'type'), attr(t, 'sizes')])).toEqual([
      ['icon', '/favicon-32.png', 'image/png', '32x32'],
      ['icon', '/favicon.svg', 'image/svg+xml', null],
      ['apple-touch-icon', '/apple-touch-icon.png', null, null],
    ])
    expect(meta(html, 'theme-color')).toBe('#F5EFE3')
  })
})
