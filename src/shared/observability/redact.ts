/** Valor que sustituye a un dato sensible en los logs. */
export const REDACTED = '[redacted]'

/** Términos que, contenidos en la clave normalizada, la marcan como sensible. */
const CONTAINS = [
  'password', 'contrasena', 'token', 'secret', 'cookie', 'authorization', 'signature', 'apikey',
  'email', 'correo', 'phone', 'telefono', 'address', 'direccion', 'calle', 'colonia', 'street',
  'zip', 'postal', 'card', 'tarjeta', 'cvv', 'cvc', 'salary', 'salario', 'body', 'customername',
  'fullname', 'firstname', 'lastname', 'nombrecliente', 'nombrecompleto', 'celular', 'whatsapp',
  'domicilio', 'sueldo', 'clave', 'privatekey', 'credential', 'session',
]
/** Términos que solo cuentan como clave exacta (son parte de palabras comunes). */
const EXACT = ['cp', 'pan', 'movil']
/** Claves que solo son sensibles dentro de un objeto de cliente (`cliente`, `clienteFrecuente`…). */
const CUSTOMER_ONLY = ['nombre', 'name']
const CUSTOMER_PARENT = /^(cliente|customer)/

const MAX_DEPTH = 8
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

function normalize(key: string): string {
  return key.toLowerCase().replace(/[\s_-]/g, '')
}

function isSensitiveKey(key: string, parent: string | undefined): boolean {
  const k = normalize(key)
  if (parent !== undefined && CUSTOMER_PARENT.test(parent) && CUSTOMER_ONLY.includes(k)) return true
  return EXACT.includes(k) || CONTAINS.some((term) => k.includes(term))
}

function walk(value: unknown, depth: number, ancestors: object[], parent?: string): unknown {
  if (typeof value === 'string') return value.replace(EMAIL, REDACTED)
  if (value === null || typeof value !== 'object') return value
  if (ancestors.includes(value)) return '[circular]'
  if (depth >= MAX_DEPTH) return '[truncated]'
  const path = [...ancestors, value]
  // Los elementos de un arreglo heredan la clave del arreglo (`cliente: [{ nombre }]`).
  if (Array.isArray(value)) return value.map((item) => walk(item, depth + 1, path, parent))
  const out: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value)) {
    out[key] = isSensitiveKey(key, parent) ? REDACTED : walk(item, depth + 1, path, normalize(key))
  }
  return out
}

/** Copia del valor con las claves sensibles y los correos enmascarados (no modifica el original). */
export function redact(value: unknown): unknown {
  return walk(value, 0, [])
}
