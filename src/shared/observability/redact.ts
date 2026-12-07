/** Valor que sustituye a un dato sensible en los logs. */
export const REDACTED = '[redacted]'

/** Términos que, contenidos en la clave normalizada, la marcan como sensible. */
const CONTAINS = [
  'password', 'contrasena', 'token', 'secret', 'cookie', 'authorization', 'signature', 'apikey',
  'email', 'correo', 'phone', 'telefono', 'address', 'direccion', 'calle', 'colonia', 'street',
  'zip', 'postal', 'card', 'tarjeta', 'cvv', 'cvc', 'salary', 'salario', 'body', 'customername',
  'fullname', 'firstname', 'lastname', 'nombrecliente',
]
/** Términos que solo cuentan como clave exacta (son parte de palabras comunes). */
const EXACT = ['cp', 'pan']

const MAX_DEPTH = 8
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

function isSensitiveKey(key: string): boolean {
  const k = key.toLowerCase().replace(/[\s_-]/g, '')
  return EXACT.includes(k) || CONTAINS.some((term) => k.includes(term))
}

function walk(value: unknown, depth: number, ancestors: object[]): unknown {
  if (typeof value === 'string') return value.replace(EMAIL, REDACTED)
  if (value === null || typeof value !== 'object') return value
  if (ancestors.includes(value)) return '[circular]'
  if (depth >= MAX_DEPTH) return '[truncated]'
  const path = [...ancestors, value]
  if (Array.isArray(value)) return value.map((item) => walk(item, depth + 1, path))
  const out: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value)) {
    out[key] = isSensitiveKey(key) ? REDACTED : walk(item, depth + 1, path)
  }
  return out
}

/** Copia del valor con las claves sensibles y los correos enmascarados (no modifica el original). */
export function redact(value: unknown): unknown {
  return walk(value, 0, [])
}
