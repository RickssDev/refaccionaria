import { describe, expect, it } from 'vitest'
import { MENSAJE_GENERAL, NEGOCIO, direccionTexto, horarioTexto, whatsappUrl } from '../src/shared/config/negocio'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { WA_GENERIC, waLink } from './helpers/catalog-fixture'

// Datos del negocio en un solo archivo (spec 002, CA5, CA6, CA11): la página y los datos para
// buscadores leen lo mismo, así que aquí se comprueba que cada texto dice lo que su valor.

const DIAS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const NOMBRES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

/** Días que dice un texto: "Lunes a viernes" → los cinco; "Sábado" → uno. */
function diasDe(texto: string): string[] {
  const idx = texto.split(' a ').map((n) => NOMBRES.findIndex((x) => x.toLowerCase() === n.toLowerCase()))
  const [from = -1, to = from] = idx
  expect(from, texto).toBeGreaterThanOrEqual(0)
  expect(to, texto).toBeGreaterThanOrEqual(from)
  return DIAS.slice(from, to + 1)
}

describe('configuración del negocio (CA5, CA6, CA11)', () => {
  it('las tres promesas, con su título exacto y su detalle', () => {
    expect(NEGOCIO.promesas.map((p) => p.titulo)).toEqual([
      'Envío gratis en zona centro',
      'Paga con tarjeta o en efectivo en tienda',
      'Pregunta antes de comprar',
    ])
    for (const p of NEGOCIO.promesas) expect(p.detalle.length, p.titulo).toBeGreaterThan(20)
  })

  it('el horario visible dice los mismos días y horas que el de los buscadores', () => {
    expect(NEGOCIO.horario.length).toBeGreaterThan(0)
    for (const h of NEGOCIO.horario) {
      expect(h.abre).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/)
      expect(h.cierra).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/)
      expect(h.abre < h.cierra).toBe(true)
      expect(diasDe(h.texto)).toEqual(h.dias)
    }
    const dias = NEGOCIO.horario.flatMap((h) => h.dias)
    expect(new Set(dias).size).toBe(dias.length)
  })

  it('el horario se escribe sin el cero inicial', () => {
    expect(horarioTexto({ dias: ['Monday', 'Tuesday'], texto: 'Lunes a martes', abre: '09:00', cierra: '18:30' })).toBe('Lunes a martes de 9:00 a 18:30')
    expect(horarioTexto({ dias: ['Saturday'], texto: 'Sábado', abre: '10:00', cierra: '14:00' })).toBe('Sábado de 10:00 a 14:00')
  })

  it('el teléfono visible es el internacional sin el prefijo de México', () => {
    expect(NEGOCIO.telefono.internacional).toMatch(/^\+52\d{10}$/)
    expect(NEGOCIO.telefono.internacional).toBe(`+52${NEGOCIO.telefono.texto.replace(/\D/g, '')}`)
  })

  it('la dirección visible se arma con sus partes, sin las que falten', () => {
    expect(NEGOCIO.direccion.calle).not.toBe('')
    expect(NEGOCIO.direccion.colonia).not.toBe('')
    expect(direccionTexto()).toContain(`${NEGOCIO.direccion.calle}, ${NEGOCIO.direccion.colonia}`)
    expect(direccionTexto({ calle: 'Calle 1', colonia: 'Centro', ciudad: '', estado: '', cp: '' })).toBe('Calle 1, Centro')
    expect(direccionTexto({ calle: 'Calle 1', colonia: 'Centro', ciudad: 'Tijuana', estado: '', cp: '22000' })).toBe('Calle 1, Centro, Tijuana, C.P. 22000')
  })

  it('mientras la calle o el teléfono sean los inventados, los datos van marcados como de prueba', () => {
    const inventados = NEGOCIO.direccion.calle.includes('de Prueba') || NEGOCIO.telefono.texto === '555 000 0000' || NEGOCIO.whatsapp === '525500000000'
    if (inventados) expect(NEGOCIO.datosDePrueba).toBe(true)
  })

  it('servicios y descripción', () => {
    expect(NEGOCIO.descripcion.length).toBeGreaterThan(20)
    // Puede estar vacía (CA11); si no, sin repetidos ni textos en blanco.
    expect(new Set(NEGOCIO.servicios).size).toBe(NEGOCIO.servicios.length)
    for (const s of NEGOCIO.servicios) expect(s.trim().length).toBeGreaterThan(3)
  })

  it('los destacados existen en los datos de prueba, activos y disponibles, sin repetir', () => {
    expect(NEGOCIO.destacados).toHaveLength(6)
    expect(new Set(NEGOCIO.destacados).size).toBe(6)
    for (const slug of NEGOCIO.destacados) {
      const p = catalogoDemo.products.find((x) => x.slug === slug)
      expect(p?.active, slug).toBe(true)
      expect(p?.movements.reduce((n, m) => n + m.quantity, 0), slug).toBeGreaterThan(0)
    }
  })

  it('el anaquel tiene seis tipos de pieza que existen, con su nombre y su dibujo', () => {
    expect(NEGOCIO.anaquel).toHaveLength(6)
    for (const a of NEGOCIO.anaquel) {
      const c = catalogoDemo.categories.find((x) => x.slug === a.slug)
      expect(c, a.slug).toMatchObject({ name: a.nombre, drawing: a.dibujo })
    }
  })

  it('los 8 tipos del menú son las categorías que existen, con su nombre y en su orden (006 CA1)', () => {
    const categorias = [...catalogoDemo.categories].sort((a, b) => a.sort - b.sort).map((c) => ({ slug: c.slug, nombre: c.name }))
    expect(categorias).toHaveLength(8)
    expect(NEGOCIO.tipos).toEqual(categorias)
  })

  it('el número de WhatsApp va en formato internacional', () => {
    expect(NEGOCIO.whatsapp).toMatch(/^52\d{10}$/)
  })

  it('WhatsApp abre el número del negocio con el mensaje general', () => {
    expect(MENSAJE_GENERAL).toBe(WA_GENERIC)
    expect(whatsappUrl(MENSAJE_GENERAL)).toBe(waLink(WA_GENERIC))
  })
})
