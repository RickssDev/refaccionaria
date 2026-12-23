// Comprueba package.json y pnpm-workspace.yaml contra el registro de dependencias de los ADR 0004, 0006 y 0007 (P3).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[\w.]+)?$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Filas de las tablas "Dependencias directas" (ADR 0004) y "Dependencias de desarrollo" (ADR 0006 y 0007).
 * @param {string} adrText texto de los ADR, concatenados
 * @returns {{ name: string, cells: string[] }[]}
 */
function adrRows(adrText) {
  return adrText
    .split(/^### /m)
    .filter((s) => s.startsWith('Dependencias directas') || s.startsWith('Dependencias de desarrollo'))
    .flatMap((section) => section.split('\n'))
    .filter((line) => line.startsWith('| ') && !line.startsWith('| Paquete') && !line.startsWith('|---'))
    .map((line) => {
      const cells = line.split('|').slice(1, -1).map((c) => c.trim())
      return { name: cells[0] ?? '', cells }
    })
}

/**
 * Paquetes con scripts de instalación aprobados en el ADR (texto antes de "(`allowBuilds`)").
 * @param {string} adrText
 * @returns {string[]}
 */
function approvedBuilds(adrText) {
  const start = adrText.indexOf('**Scripts de instalación aprobados**')
  if (start < 0) return []
  const end = adrText.indexOf('(`allowBuilds`)', start)
  const text = adrText.slice(start, end < 0 ? undefined : end)
  return [...text.matchAll(/`([\w@/.-]+)`/g)].map((m) => m[1] ?? '')
}

/**
 * @param {{
 *   pkg: { dependencies?: Record<string, string>, devDependencies?: Record<string, string> },
 *   workspace: { allowBuilds?: Record<string, boolean> } & Record<string, unknown>,
 *   adrText: string,
 * }} input
 * @returns {string[]} errores; vacío si todo cuadra
 */
export function checkDeps({ pkg, workspace, adrText }) {
  const errors = []
  const rows = adrRows(adrText)
  const byName = new Map(rows.map((r) => [r.name, r]))

  for (const { name, cells } of rows) {
    const [, version, date, license, repo, scripts] = cells
    if (cells.length !== 6 || !version || !date || !license || !repo || !scripts) {
      errors.push(`ADR: la fila de ${name} está incompleta (versión, fecha, licencia, repositorio y scripts)`)
    } else if (!DATE.test(date)) {
      errors.push(`ADR: la fecha de ${name} no es AAAA-MM-DD`)
    }
  }

  const deps = { ...pkg.dependencies, ...pkg.devDependencies }
  for (const [name, version] of Object.entries(deps)) {
    const row = byName.get(name)
    if (!EXACT_VERSION.test(version)) errors.push(`${name}: "${version}" no es una versión exacta`)
    if (!row) errors.push(`${name}: no está registrada en los ADR 0004, 0006 o 0007`)
    else if (row.cells[1] !== version) errors.push(`${name}: ${version} en package.json, ${row.cells[1]} en el ADR`)
  }
  for (const { name } of rows) {
    if (!(name in deps)) errors.push(`${name}: está en el ADR pero no en package.json`)
  }

  const approved = approvedBuilds(adrText)
  for (const [name, allowed] of Object.entries(workspace.allowBuilds ?? {})) {
    if (allowed && !approved.includes(name)) errors.push(`allowBuilds: ${name} no está aprobado en el ADR 0004`)
  }
  return errors
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), '..', '..')
  const read = (/** @type {string} */ p) => readFileSync(resolve(root, p), 'utf8')
  const errors = checkDeps({
    pkg: JSON.parse(read('package.json')),
    workspace: parse(read('pnpm-workspace.yaml')),
    adrText: ['0004-stack-base', '0006-dependencias-catalogo', '0007-axe-accesibilidad'].map((adr) => read(`docs/adr/${adr}.md`)).join('\n'),
  })
  if (errors.length > 0) {
    console.error(`check-deps: ${errors.length} error(es)\n${errors.map((e) => `  - ${e}`).join('\n')}`)
    process.exit(1)
  }
  console.log('check-deps: dependencias de acuerdo con los ADR 0004, 0006 y 0007')
}
