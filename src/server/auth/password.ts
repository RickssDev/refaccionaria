/// <reference types="node" />
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

// Hash de contraseñas y contraseña temporal (spec 004, ADR 0009; TM2, TM9). Solo importa `node:crypto`:
// así lo usan el Worker y los scripts de Node.

/** scrypt N=2^14, r=8, p=5: mínimo de OWASP que cabe en la memoria del Worker (16 MiB por hash). */
const LOG2_N = 14
const R = 8
const P = 5
const KEY_BYTES = 32
const SALT_BYTES = 16

type Parsed = { logN: number; r: number; p: number; salt: Uint8Array; key: Uint8Array }

/** Función de cálculo; las pruebas la cambian para contar cuántas veces se usa. */
type Kdf = (plain: string, salt: Uint8Array, bytes: number, options: { cost: number; blockSize: number; parallelization: number; maxmem: number }) => Uint8Array

function derive(kdf: Kdf, plain: string, salt: Uint8Array, logN: number, r: number, p: number): Uint8Array {
  const cost = 2 ** logN
  return kdf(plain.normalize('NFKC'), salt, KEY_BYTES, { cost, blockSize: r, parallelization: p, maxmem: 256 * cost * r })
}

const format = (salt: Uint8Array, key: Uint8Array) =>
  `scrypt$${LOG2_N}$${R}$${P}$${Buffer.from(salt).toString('base64')}$${Buffer.from(key).toString('base64')}`

/** Lee `scrypt$logN$r$p$sal$hash`; `null` si no tiene ese formato o sus parámetros se salen de lo razonable. */
function parse(stored: string | null): Parsed | null {
  const m = /^scrypt\$(\d{1,2})\$(\d{1,2})\$(\d{1,2})\$([A-Za-z0-9+/]+=*)\$([A-Za-z0-9+/]+=*)$/.exec(stored ?? '')
  if (m === null) return null
  const [logN, r, p] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const [salt, key] = [Buffer.from(m[4] ?? '', 'base64'), Buffer.from(m[5] ?? '', 'base64')]
  if (logN < 10 || logN > 17 || r < 1 || r > 16 || p < 1 || p > 10 || key.length !== KEY_BYTES) return null
  return { logN, r, p, salt, key }
}

/** Relleno para cuentas que no existen o no tienen contraseña: mismo trabajo, nunca coincide (TM2). */
const FILLER: Parsed = { logN: LOG2_N, r: R, p: P, salt: new Uint8Array(SALT_BYTES), key: new Uint8Array(KEY_BYTES) }

export type PasswordHasher = {
  hash: (plain: string) => string
  /** Calcula siempre un hash. `rehash`: es correcta, pero se guardó con otros parámetros. */
  verify: (plain: string, stored: string | null) => { ok: boolean; rehash: boolean }
}

export const createPasswordHasher = (kdf: Kdf = scryptSync): PasswordHasher => ({
  hash(plain) {
    const salt = randomBytes(SALT_BYTES)
    return format(salt, derive(kdf, plain, salt, LOG2_N, R, P))
  },
  verify(plain, stored) {
    const parsed = parse(stored)
    const { logN, r, p, salt, key } = parsed ?? FILLER
    const ok = timingSafeEqual(derive(kdf, plain, salt, logN, r, p), key) && parsed !== null
    return { ok, rehash: ok && (logN !== LOG2_N || r !== R || p !== P) }
  },
})

export const passwordHasher = createPasswordHasher()

/** 32 letras y números sin los que se confunden al leerlos (0, 1, I, O): cada una vale 5 bits. */
const TEMP_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

/** Contraseña temporal de 60 bits en tres grupos: `K7TM-9QXR-4HVP` (CA5). */
export function tempPassword(): string {
  const chars = [...randomBytes(12)].map((b) => TEMP_ALPHABET[b % TEMP_ALPHABET.length]).join('')
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`
}

/** Temporal como se generó, aunque se escriba en minúsculas, sin guiones o con espacios; `null` si no lo parece. */
export function normalizeTempPassword(typed: string): string | null {
  const chars = typed.toUpperCase().replace(/[\s-]/g, '')
  if (chars.length !== 12 || [...chars].some((c) => !TEMP_ALPHABET.includes(c))) return null
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8)}`
}
