---
updated: 2026-12-03
---

# Roadmap

**Etapa actual:** mvp. Propuesta web para el cliente (la offline vive en `refaccionaria-escritorio`).

## Objetivos
| # | Objetivo | Criterio de éxito | Spec | Estado |
|---|---|---|---|---|
| 1 | Proyecto base | `pnpm install`, `dev`, `test`, `lint`, `typecheck` y `build` funcionan; Worker con D1 local; dependencias verificadas en un ADR; gitleaks, semgrep y SCA instalados; CI de GitHub en verde; auditoría de la plantilla hecha | [001](specs/001-proyecto-base/spec.md) | pendiente |
| 2 | Landing, catálogo y panel | Landing y catálogo con buscador por moto y nº de parte, indexables; login con correo o Google y recuperación por correo; paneles admin, empleado y cliente con inventario, precios, gastos, ganancias y nómina semanal. Riesgos: RS2.a, RS2.b, RS2.c; RS4.a, RS4.b, RS4.c; OB1.a, OB1.b; SE1.a, SE1.b, SE2.a, SE3.a, SE3.b | — | pendiente |
| 3 | Carrito, promociones, envíos y pagos | Carrito ("nota"), cupones y promociones; envío por CP (centro gratis); pago con Checkout Pro en sandbox y "efectivo en tienda" con ticket; pedido pagado solo por webhook verificado. Riesgos: RS1.a, RS1.b, RS1.c; RD1.a, RD1.b | — | pendiente |
| 4 | Chatbot de la tienda | Asistente que busca productos, consulta precio, existencias, promociones y carrito, y solicita asesor humano, sin inventar datos. Riesgos: RS3.a, RS3.b, RS3.c; RD2.a, RD2.b | — | pendiente |

## Próxima etapa
Pasar a **producción** cuando el cliente elija esta propuesta y tenga: todos los objetivos
liberados, staging probado con pago sandbox, aviso de privacidad publicado, retención de
registros acordada y dominio definido.

## Pendientes y deuda
- Proveedor de correo con plan gratuito (ADR).
- Retención de registros contables y de auditoría (con el cliente).
- Dominio y URL canónica.
- Facturación electrónica (CFDI): no se pidió; confirmar con el cliente.
- Observaciones del evaluador de diseño para la spec de la portada (`docs/design/acta-sistema.md`).
- Fuentes del sistema (Atkinson Hyperlegible) sin `@font-face` autoalojado: hoy la página cae a `system-ui`; llegan con la spec de la portada (review 001/R25).
