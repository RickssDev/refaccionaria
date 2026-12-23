---
lane: fix
status: released                 # open → done → released · escalated (→ escalated_to)
released: v0.3.0 (2026-12-23)
base: 362fc7a
relates: [003]
covers: []
escalated_to: null
---

# Fix: la limpieza de la prueba de Lighthouse falla a veces en Windows

## Problema
`test-node/lighthouse.test.ts` termina con error en Windows aunque sus 18 casos pasen: `EPERM` al
borrar el perfil temporal de Chrome en `afterAll`. Ocurrió en 2 de 5 corridas el 2026-12-21
(003/R32). Obliga a repetir una prueba de unos 3 minutos y deja carpetas `lh-003-*` en la carpeta
temporal. En CI (Linux) no se ha visto.

## Reproducción
`test-node/helpers.test.ts` → "borra la carpeta aunque un proceso tarde un momento en soltarla": un
proceso con la carpeta en uso la suelta un segundo después. Sin el arreglo falló 3 de 3 veces en
Windows: `Error: EBUSY: resource busy or locked, rmdir '…\rm-003-MCz5jl\Default'`. El código difiere
del `EPERM` original, pero la situación es la misma y Node reintenta ante los dos.

En Linux y macOS la carpeta se puede borrar aunque esté en uso: ahí la prueba pasa también sin el
arreglo.

## Causa raíz
`chrome.kill()` de `chrome-launcher` lanza `taskkill` y vuelve sin esperar a que el proceso termine de
cerrarse. En Windows, sus archivos siguen bloqueados un momento, y `rmSync` se llamaba justo después
sin reintentos (`maxRetries` es 0 por defecto). La librería sí reintenta, pero solo con los perfiles
que crea ella; aquí se le pasa `userDataDir`.

## Cambio
- `test-node/helpers.ts`: `removeDir`, borrado asíncrono con 10 reintentos y espera creciente desde
  250 ms (hasta unos 14 s), los mismos valores que usa la librería.
- `test-node/lighthouse.test.ts`: `afterAll` usa `removeDir`, con un límite de 30 s para que quepan los
  reintentos.
- `test-node/helpers.test.ts`: la prueba de reproducción y el caso de carpeta inexistente.

## Escalado
`lane-check` al empezar y al cerrar: no escala.

## Verificación
- Prueba nueva: roja 3 de 3 sin el arreglo, verde en dos corridas con él.
- Chrome real, abriendo y cerrando 24 veces: el borrado anterior falló 12 de 12 con `EPERM`; el nuevo,
  0 de 12, con 802 ms como máximo.
- Suite completa: Worker 351, rendimiento 7, Node 236 (1 omitida, solo CI), dev-server 1 y Lighthouse 18,
  sin error al terminar ni carpetas `lh-003-*` nuevas. Lint, tipos y `pnpm security` sin hallazgos.
- Review ligera: sin hallazgos. La hizo la misma sesión que escribió el arreglo, sin subagente. Los
  demás `rmSync` del proyecto no siguen a un proceso que se esté cerrando.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-22 | implícita | ¿Es un defecto o un cambio de comportamiento? | Defecto evidente de la prueba; no cambia la aplicación | `docs/specs/003-catalogo-productos/review.md` R32 |
