import { describe, expect, it } from 'vitest'
import { createLogger, parseLogLevel } from '../src/server/observability/logger'
import { REDACTED, redact } from '../src/shared/observability/redact'

const SENSITIVE_KEYS = [
  'password', 'contrasena', 'token', 'access_token', 'secret', 'cookie', 'authorization',
  'x-signature', 'apiKey', 'email', 'correo', 'phone', 'telefono', 'address', 'direccion',
  'calle', 'colonia', 'street', 'zip', 'codigoPostal', 'cp', 'card', 'cardNumber', 'tarjeta',
  'cvv', 'cvc', 'pan', 'salary', 'salario', 'body', 'customerName', 'full_name', 'firstName',
  'lastName', 'nombreCliente',
  // R2: nombres, teléfonos, direcciones, salarios y credenciales en español e inglés.
  'nombreCompleto', 'celular', 'movil', 'whatsapp', 'domicilio', 'sueldo', 'clave', 'privateKey',
  'credential', 'session',
  // R27, R29: variantes de nombre de cliente, apellidos, claves con acento y claves de acceso.
  'clienteNombre', 'nombreDelCliente', 'apellido', 'apellidos', 'apellidoPaterno', 'numeroMovil',
  'teléfono', 'contraseña', 'dirección', 'claveAcceso', 'claveApi', 'clavePrivada',
]
const KEPT_KEYS = [
  'name', 'productName', 'company', 'span', 'status', 'path', 'method', 'description',
  // R29: la clave o el número de parte son datos del catálogo, no credenciales.
  'claveProducto', 'claveSat', 'claveParte', 'automovil',
]

describe('redact (CA13, TM6)', () => {
  it.each(SENSITIVE_KEYS)('enmascara la clave %s', (key) => {
    expect(redact({ [key]: 'valor-sensible' })).toEqual({ [key]: REDACTED })
  })

  it.each(KEPT_KEYS)('conserva la clave %s', (key) => {
    expect(redact({ [key]: 'valor' })).toEqual({ [key]: 'valor' })
  })

  it('enmascara claves anidadas y dentro de arreglos', () => {
    const input = { pedido: { cliente: [{ email: 'a@b.mx', nombre: 'x' }], pago: { card: { cvv: '123' } } } }
    expect(redact(input)).toEqual({
      pedido: { cliente: [{ email: REDACTED, nombre: REDACTED }], pago: { card: REDACTED } },
    })
  })

  it('enmascara el nombre bajo un padre cliente* y lo conserva en otros objetos (R2)', () => {
    const input = {
      cliente: { nombre: 'Juan Pérez', celular: '5512345678', domicilio: 'Av 1', sueldo: 9000 },
      clienteFrecuente: { nombre: 'Ana' },
      producto: { nombre: 'Balata delantera' },
    }
    expect(redact(input)).toEqual({
      cliente: { nombre: REDACTED, celular: REDACTED, domicilio: REDACTED, sueldo: REDACTED },
      clienteFrecuente: { nombre: REDACTED },
      producto: { nombre: 'Balata delantera' },
    })
  })

  it('enmascara el texto directo bajo una clave de cliente (R27)', () => {
    expect(redact({ cliente: 'Juan Pérez', customer: 'Ana', clienteId: 42 })).toEqual({
      cliente: REDACTED,
      customer: REDACTED,
      clienteId: 42,
    })
  })

  it('el contexto de cliente se hereda a los objetos anidados (R27)', () => {
    const input = { cliente: { contacto: { nombre: 'Juan', apellidos: 'Pérez' } }, producto: { nombre: 'Llanta' } }
    expect(redact(input)).toEqual({
      cliente: { contacto: { nombre: REDACTED, apellidos: REDACTED } },
      producto: { nombre: 'Llanta' },
    })
  })

  it('enmascara correos en texto libre aunque la clave no esté en la lista', () => {
    expect(redact({ nota: 'escribir a juan.perez@example.com mañana' })).toEqual({
      nota: `escribir a ${REDACTED} mañana`,
    })
  })

  it('no modifica el objeto original', () => {
    const input = { password: 'x' }
    redact(input)
    expect(input).toEqual({ password: 'x' })
  })

  it('soporta ciclos y limita la profundidad', () => {
    const cyclic: Record<string, unknown> = { a: 1 }
    cyclic.self = cyclic
    expect(redact(cyclic)).toEqual({ a: 1, self: '[circular]' })
    let deep: Record<string, unknown> = { fin: true }
    for (let i = 0; i < 12; i++) deep = { n: deep }
    expect(JSON.stringify(redact(deep))).toContain('[truncated]')
  })
})

describe('logger (CA13, P14)', () => {
  function capture(level: Parameters<typeof createLogger>[0]['level']) {
    const lines: string[] = []
    const log = createLogger({ level, requestId: 'req-1', write: (l) => lines.push(l) })
    return { log, lines }
  }

  it('escribe una línea JSON con timestamp, level, request_id, message y contexto enmascarado', () => {
    const { log, lines } = capture('debug')
    log.info('pedido.creado', { email: 'a@b.mx', total: 100 })
    expect(lines).toHaveLength(1)
    const entry = JSON.parse(lines[0] ?? '') as Record<string, unknown>
    expect(entry).toMatchObject({
      level: 'info', request_id: 'req-1', message: 'pedido.creado', context: { email: REDACTED, total: 100 },
    })
    expect(new Date(String(entry.timestamp)).toISOString()).toBe(entry.timestamp)
  })

  it('filtra por nivel', () => {
    const { log, lines } = capture('warn')
    log.debug('a')
    log.info('b')
    log.warn('c')
    log.error('d')
    expect(lines.map((l) => (JSON.parse(l) as { message: string }).message)).toEqual(['c', 'd'])
  })

  it.each([
    [undefined, 'info'], ['', 'info'], ['verbose', 'info'], ['DEBUG', 'debug'], ['warn', 'warn'],
  ])('parseLogLevel(%s) = %s (info por defecto)', (input, expected) => {
    expect(parseLogLevel(input)).toBe(expected)
  })
})
