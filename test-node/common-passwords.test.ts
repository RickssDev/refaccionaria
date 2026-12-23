import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { COMMON_PASSWORDS } from '../src/server/auth/common-passwords'
import { read } from './helpers'

// Spec 004, CA2 y ADR 0009: las contraseñas que se rechazan por comunes.

const VARIANTS = ['refaccionaria', 'refaccionaria1', 'refaccionaria123', 'refacciones', 'refacciones123', 'motosycuatrimotos']
/** Suma de la lista completa: cambiarla exige cambiar también esta línea. */
const LIST_SHA256 = '11d5d43d7a128a5b52d72d455c90e0923ad270d6756f6efde51105a5cb74408a'

describe('contraseñas comunes (004 CA2)', () => {
  const list = [...COMMON_PASSWORDS]

  it('son 10,000 más las seis variantes del negocio, sin repetidas', () => {
    expect(list).toHaveLength(10_006)
    for (const v of VARIANTS) expect(list, v).toContain(v)
  })

  it('todas tienen 8 o más caracteres, en minúsculas y normalizadas como al compararlas', () => {
    expect(list.filter((p) => [...p].length < 8)).toEqual([])
    expect(list.filter((p) => p !== p.normalize('NFKC').toLowerCase())).toEqual([])
  })

  it('incluye las más conocidas', () => {
    for (const p of ['password', '12345678', 'qwertyuiop']) expect(list, p).toContain(p)
  })

  it('la lista no cambió', () => {
    expect(createHash('sha256').update(list.join('\n')).digest('hex')).toBe(LIST_SHA256)
  })

  it('dice de dónde salió y lleva su licencia', () => {
    const source = read('src/server/auth/common-passwords.ts')
    expect(source).toContain('913b327317496d062bcc7cace524aaad8a693be2')
    expect(source).toContain('c2e5696882c603b76bb67a47ee970897e5a76fc4c3f5547abe3d0ca340c576e0')
    expect(source).toContain('MIT License')
    expect(source).toContain('Copyright (c) 2018 Daniel Miessler')
    expect(source).toContain('THE SOFTWARE IS PROVIDED "AS IS"')
  })
})
