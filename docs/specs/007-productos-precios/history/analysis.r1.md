---
result: fail
round: 1
mode: full
constitution_version: 1.0.1
date: 2026-12-30
spec_sha: a805c7447995
plan_sha: 90a4f3a0382b
tasks_sha: ce8489162b50
---

# Análisis · 007 Productos y precios en el panel

## Resumen
Análisis completo con un revisor independiente. Sin violaciones de la constitución; dos hallazgos altos en agregar motos y
quince menores. Se corrigen todos en el plan y las tareas antes de implementar.
Conteo: CRÍTICA 0 · ALTA 2 · MEDIA 8 · BAJA 7

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 14 / 14 |
| Amenazas con control y test | 12 / 12 |
| Principios de la constitución evaluados | 22 / 22 |

## Seguimiento de rondas anteriores
Primera ronda.

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A1 | Inconsistencia | ALTA | plan "Escrituras"; T061, T071 | `searchKey` y `UNIQUE (brand_id, slug)` son claves distintas: dos altas de "FT150" y "FT 150" a la vez pasan, y otras fallan con 503 | `/plan --fix`: una sola clave, comprobada en la transacción |
| A2 | Seguridad | ALTA | plan, tabla del formulario; T009, T061 | Marca, modelo y años de una moto nueva sin límites: un error de dedo llena el buscador de la tienda y no se puede deshacer | `/plan --fix`: límites y TM13 |
| A3 | Cobertura | MEDIA | CA6; T041, T062 | Falta probar el precio anterior y el nuevo al cambiarlo desde la pieza | `/tasks --fix` |
| A4 | Ambigüedad | MEDIA | plan "Escrituras"; T061 | No se dice si 60 motos caben en los límites de D1 | `/plan --fix`: una sola sentencia, con prueba |
| A5 | Ambigüedad | MEDIA | plan "Escrituras"; T062 | Dos piezas distintas con el mismo nombre a la vez no tienen respuesta definida | `/plan --fix` |
| A6 | Inconsistencia | MEDIA | K5; plan; T079, T080 | El aviso que deja guardar no se anuncia ni recibe el foco; tampoco el precio al abrirlo | `/plan --fix` |
| A7 | Inconsistencia | MEDIA | T032; `test/account-pages.test.ts` | Esas pruebas comparan el menú exacto y fallarían sin tarea que las cambie | `/tasks --fix` |
| A8 | Ambigüedad | MEDIA | plan, tabla del formulario; T009 | Faltan campos de moto, precio y estado; la maqueta usa otros nombres | `/plan --fix` |
| A9 | Constitución (P18) | MEDIA | T092 | Permite cerrar con seguridad en rojo sin excepción registrada | `/tasks --fix`: sin salvedad |
| A10 | Inconsistencia | MEDIA | plan; T061, T079 | Agregar o quitar una moto regresa arriba de la página y no anuncia nada | `/plan --fix` |
| A11 | Inconsistencia | BAJA | T036, T037 | T036 exige algo que llega en T037 | `/tasks --fix` |
| A12 | Inconsistencia | BAJA | T021; maqueta | Dos textos para el costo vacío, y se habla de ocultas al empleado | `/plan --fix` |
| A13 | Inconsistencia | BAJA | plan "Rutas"; CA7 | El 413 no está declarado y no conserva lo escrito | `/plan --fix` |
| A14 | Ambigüedad | BAJA | plan; T062 | Los saltos de línea harían ver un cambio donde no lo hay | `/plan --fix` |
| A15 | Constitución (P10) | BAJA | plan; T051 | La cookie del aviso es entrada externa y no se dice que se valide | `/plan --fix`: TM14 |
| A16 | Inconsistencia | BAJA | plan; 003 CA8 | Una pieza de prueba editada conserva su imagen con el precio viejo | `/plan --fix`: límite conocido |
| A17 | Cobertura | BAJA | T082 | `docs/seo.md` y la superficie de ataque no están en las tareas | `/tasks --fix` |

## Decisiones pendientes del usuario
Ninguna.

## Aceptados
Ninguno: se corrigen todos.
