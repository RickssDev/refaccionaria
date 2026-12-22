import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { removeDir } from './helpers'

// Un proceso que aún usa la carpeta impide borrarla en Windows, como Chrome al cerrarse
// (003/R32). Linux y macOS sí dejan borrarla: ahí solo se comprueba que desaparece.
describe('removeDir', () => {
  it('borra la carpeta aunque un proceso tarde un momento en soltarla', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'rm-003-'))
    const profile = join(dir, 'Default')
    mkdirSync(profile)
    writeFileSync(join(profile, 'LOCK'), '')
    const holder = spawn(process.execPath, ['-e', "console.log('listo'); setTimeout(() => {}, 1000)"], { cwd: profile })
    const closed = once(holder, 'close')
    try {
      await once(holder.stdout, 'data')
      await removeDir(dir)
      expect(existsSync(dir)).toBe(false)
    } finally {
      await closed
      await removeDir(dir)
    }
  })

  it('no falla si la carpeta no existe', async () => {
    await expect(removeDir(join(tmpdir(), 'rm-003-no-existe'))).resolves.toBeUndefined()
  })
})
