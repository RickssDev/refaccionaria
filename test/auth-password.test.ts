import { beforeAll, describe, expect, it } from 'vitest'

// Spec 004, CA2 y CA7 (TM9): reglas de la contraseña, hash y contraseña temporal. Cada bloque carga su
// módulo aparte, para que uno corra aunque falte otro.

describe('esquemas de acceso', () => {
  let schemas: typeof import('../src/shared/schemas/auth')
  beforeAll(async () => {
    schemas = await import('../src/shared/schemas/auth')
  })
  const accepts = (v: string) => schemas.NewPassword.safeParse(v).success

  it.each([
    [7, false],
    [8, true],
    [128, true],
    [129, false],
  ])('una contraseña de %i caracteres: aceptada = %s', (length, ok) => {
    expect(accepts('x'.repeat(length))).toBe(ok)
  })

  it('cuenta caracteres, no bytes ni unidades: acentos y emoji valen uno', () => {
    expect(accepts('ñandúes')).toBe(false)
    expect(accepts('ñandúes!')).toBe(true)
    expect(accepts('🏍'.repeat(7))).toBe(false)
    expect(accepts('🏍'.repeat(8))).toBe(true)
    expect(accepts('🏍'.repeat(128))).toBe(true)
  })

  it('la que se aceptó al crear la cuenta se acepta al entrar, aunque lleve los acentos separados', () => {
    const clave = 'e\u0301'.repeat(100)
    expect(accepts(clave)).toBe(true)
    expect(schemas.TypedPassword.safeParse(clave)).toEqual({ success: true, data: 'é'.repeat(100) })
    expect(schemas.TypedPassword.safeParse('x'.repeat(129)).success).toBe(false)
  })

  it('conserva los espacios y normaliza a NFKC antes de contar', () => {
    expect(schemas.NewPassword.parse('  con espacios  ')).toBe('  con espacios  ')
    expect(schemas.NewPassword.parse('cafe\u0301 molido')).toBe('café molido')
    // Siete letras con el acento aparte son ocho puntos de código, pero siete caracteres.
    expect(accepts('cafe\u0301abc')).toBe(false)
  })

  it('el correo se guarda sin espacios alrededor y en minúsculas', () => {
    expect(schemas.Email.parse('  Ana.Lopez@Ejemplo.TEST ')).toBe('ana.lopez@ejemplo.test')
    for (const bad of ['', 'ana', 'ana@', '@ejemplo.test', 'ana lopez@ejemplo.test', `${'a'.repeat(250)}@ejemplo.test`]) {
      expect(schemas.Email.safeParse(bad).success, bad).toBe(false)
    }
  })

  it('el nombre no puede quedar vacío', () => {
    expect(schemas.PersonName.parse('  Ana López ')).toBe('Ana López')
    expect(schemas.PersonName.safeParse('   ').success).toBe(false)
    expect(schemas.PersonName.safeParse('x'.repeat(200)).success).toBe(false)
  })
})

describe('contraseñas comunes', () => {
  let policy: typeof import('../src/server/auth/password-policy')
  beforeAll(async () => {
    policy = await import('../src/server/auth/password-policy')
  })

  it.each(['password', 'PassWord', 'Refaccionaria123', 'ｐａｓｓｗｏｒｄ'])('rechaza "%s"', (p) => {
    expect(policy.isCommonPassword(p)).toBe(true)
  })

  it('no rechaza una que solo contiene una común', () => {
    expect(policy.isCommonPassword('password con mi perro')).toBe(false)
  })
})

describe('hash y contraseña temporal (TM9)', () => {
  let password: typeof import('../src/server/auth/password')
  beforeAll(async () => {
    password = await import('../src/server/auth/password')
  })

  it('guarda el formato con sus parámetros y una sal distinta cada vez', () => {
    const a = password.passwordHasher.hash('una frase larga')
    const b = password.passwordHasher.hash('una frase larga')
    expect(a).toMatch(/^scrypt\$14\$8\$5\$[A-Za-z0-9+/_-]+=*\$[A-Za-z0-9+/_-]+=*$/)
    expect(a).not.toContain('frase')
    expect(a.split('$')[4]).not.toBe(b.split('$')[4])
    expect(a.split('$')[5]).not.toBe(b.split('$')[5])
  })

  it('acepta la correcta, también escrita con otra forma Unicode, y rechaza las demás', () => {
    const stored = password.passwordHasher.hash('café molido')
    expect(password.passwordHasher.verify('café molido', stored)).toEqual({ ok: true, rehash: false })
    expect(password.passwordHasher.verify('cafe\u0301 molido', stored).ok).toBe(true)
    for (const bad of ['Café molido', 'café molido ', '']) expect(password.passwordHasher.verify(bad, stored).ok, bad).toBe(false)
  })

  it('sin cuenta o con un valor dañado calcula un hash igual que con cuenta: el tiempo no la delata (TM2)', () => {
    const costs: unknown[] = []
    const hasher = password.createPasswordHasher((plain, salt, bytes, cost) => {
      costs.push(cost)
      return new Uint8Array(bytes).fill(plain.length + salt.length)
    })
    const stored = hasher.hash('una buena clave')
    costs.length = 0
    for (const value of [stored, null, 'otro$1$2$3$a$b']) hasher.verify('lo que sea', value)
    expect(costs).toHaveLength(3)
    expect(new Set(costs.map((c) => JSON.stringify(c))).size).toBe(1)
  })

  it('sin cuenta o con un valor dañado compara contra el relleno y nunca acepta', () => {
    for (const stored of [null, '', 'scrypt$14$8$5$$', 'otro$1$2$3$a$b']) expect(password.passwordHasher.verify('lo que sea', stored).ok).toBe(false)
  })

  it('un hash de otros parámetros sirve y queda marcado para rehacer', async () => {
    const { scryptSync } = await import('node:crypto')
    const salt = new Uint8Array(16).fill(7)
    const key = scryptSync('una frase larga', salt, 32, { N: 2 ** 13, r: 8, p: 1 })
    const old = `scrypt$13$8$1$${btoa(String.fromCharCode(...salt))}$${key.toString('base64')}`
    expect(password.passwordHasher.verify('una frase larga', old)).toEqual({ ok: true, rehash: true })
    expect(password.passwordHasher.verify('otra frase larga', old).ok).toBe(false)
  })

  it('la temporal son tres grupos de cuatro, sin letras confusas y distinta cada vez', () => {
    const many = Array.from({ length: 200 }, () => password.tempPassword())
    for (const t of many) expect(t).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/)
    expect(new Set(many).size).toBe(200)
    const letters = new Set(many.join('').replaceAll('-', ''))
    expect(letters.size).toBe(32)
    // De cada pareja que se confunde (0/O, 1/I) queda como mucho una.
    for (const [a = '', b = ''] of ['0O', '1I', '1L', 'IL'].map((p) => [...p])) expect(letters.has(a) && letters.has(b), a + b).toBe(false)
  })

  it('la temporal se lee en minúsculas, sin guiones o con espacios', () => {
    const t = password.tempPassword()
    for (const typed of [t, t.toLowerCase(), t.replaceAll('-', ''), ` ${t.toLowerCase().replaceAll('-', ' ')} `]) expect(password.normalizeTempPassword(typed)).toBe(t)
    for (const bad of ['', 'corta', `${t}X`]) expect(password.normalizeTempPassword(bad)).toBeNull()
  })
})
