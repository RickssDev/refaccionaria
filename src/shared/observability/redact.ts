/** Valor que sustituye a un dato sensible en los logs. */
export const REDACTED = '[redacted]'

/** Términos que, contenidos en la clave normalizada, la marcan como sensible. */
const CONTAINS = [
  'password', 'contrasena', 'token', 'secret', 'cookie', 'authorization', 'signature', 'apikey',
  'email', 'correo', 'phone', 'telefono', 'address', 'direccion', 'calle', 'colonia', 'street',
  'zip', 'postal', 'card', 'tarjeta', 'cvv', 'cvc', 'salary', 'salario', 'body', 'customername',
  'fullname', 'firstname', 'lastname', 'nombrecliente', 'nombrecompleto', 'celular', 'whatsapp',
  'domicilio', 'sueldo', 'privatekey', 'credential', 'session', 'clientenombre', 'nombredelcliente',
  'apellido', 'numeromovil', 'claveacceso', 'claveapi', 'claveprivada',
]
/** Términos que solo cuentan como clave exacta (son parte de palabras comunes: `claveProducto`). */
const EXACT = ['cp', 'pan', 'movil', 'clave']
/** Claves que solo son sensibles dentro de un objeto de cliente (`cliente`, `clienteFrecuente`…). */
const CUSTOMER_ONLY = ['nombre', 'name']
const CUSTOMER_KEY = /^(cliente|customer)/
/** Claves cuyo valor de texto es el nombre del cliente (`{ cliente: 'Juan Pérez' }`). */
const CUSTOMER_TEXT = ['cliente', 'customer']

const MAX_DEPTH = 8
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

/** Minúsculas, sin acentos ni separadores: `Teléfono_Móvil` → `telefonomovil`. */
function normalize(key: string): string {
  return key.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\s_-]/g, '')
}

function isSensitiveKey(key: string, value: unknown, inCustomer: boolean): boolean {
  const k = normalize(key)
  if (inCustomer && CUSTOMER_ONLY.includes(k)) return true
  if (typeof value === 'string' && CUSTOMER_TEXT.includes(k)) return true
  return EXACT.includes(k) || CONTAINS.some((term) => k.includes(term))
}

/** `inCustomer`: algún ancestro es un objeto de cliente; se hereda a los objetos anidados. */
function walk(value: unknown, depth: number, ancestors: object[], inCustomer = false): unknown {
  if (typeof value === 'string') return value.replace(EMAIL, REDACTED)
  if (value === null || typeof value !== 'object') return value
  if (ancestors.includes(value)) return '[circular]'
  if (depth >= MAX_DEPTH) return '[truncated]'
  const path = [...ancestors, value]
  // Los elementos de un arreglo heredan el contexto del arreglo (`cliente: [{ nombre }]`).
  if (Array.isArray(value)) return value.map((item) => walk(item, depth + 1, path, inCustomer))
  const out: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value)) {
    out[key] = isSensitiveKey(key, item, inCustomer)
      ? REDACTED
      : walk(item, depth + 1, path, inCustomer || CUSTOMER_KEY.test(normalize(key)))
  }
  return out
}

/** Copia del valor con las claves sensibles y los correos enmascarados (no modifica el original). */
export function redact(value: unknown): unknown {
  return walk(value, 0, [])
}
