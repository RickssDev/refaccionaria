import { describe, expect, it } from 'vitest'
import { createApp } from '../src/server/app'
import { BASE, testEnv } from './helpers/test-env'

async function page() {
  const res = await createApp().request(`${BASE}/`, {}, testEnv())
  return { res, html: await res.text() }
}

describe('página "en construcción" (CA14, P20)', () => {
  it('responde HTML en español de México', async () => {
    const { res, html } = await page()
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^text\/html/)
    expect(html).toMatch(/^<!doctype html>/i)
    expect(html).toContain('<html lang="es-MX">')
    expect(html).toContain('<meta charset="utf-8">')
    expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">')
  })

  it('tiene título y descripción propios', async () => {
    const { html } = await page()
    expect(html.match(/<title>([^<]*)<\/title>/)?.[1]).toBe('Refaccionaria · Sitio en construcción')
    expect(html.match(/<meta name="description" content="([^"]*)">/)?.[1]).toBe(
      'Refaccionaria de motos y cuatrimotos. Sitio en construcción.',
    )
  })

  it('tiene un solo h1 con el aviso', async () => {
    const { html } = await page()
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(html.match(/<h1[^>]*>([^<]*)<\/h1>/)?.[1]).toBe('Sitio en construcción')
  })

  it('usa solo las hojas del sistema de diseño, sin estilos ni scripts en línea', async () => {
    const { html } = await page()
    expect(html).toContain('<link rel="stylesheet" href="/styles/tokens.css">')
    expect(html).toContain('<link rel="stylesheet" href="/styles/construccion.css">')
    expect(html).not.toMatch(/<style|style=|<script/)
  })
})
