# Dirección creativa de Refaccionaria

Decisiones fijadas con el usuario a partir de `brief.md`. Cambiarlas requiere petición explícita;
las skills la leen antes de diseñar cualquier pantalla.

Desde el 2026-12-24 la dirección es **Atardecer** (usuario: colores del logo y una tienda como la de referencia;
[acta de la spec 006](../specs/006-rediseno-visual/design.md), ADR 0010). Sustituye a "Remisión" (papel, tinta y sello),
que sigue vigente solo en `refaccionaria-escritorio`.

## Estética
- Tienda clara y ordenada: fondo blanco, barra negra y las cuatro franjas del logo como firma. Nada de cromo ni velocidad.
- Datos de la pieza (número de parte, medida, compatibilidad) como protagonistas, en tarjetas que se comparan de un vistazo.
- El rojo del logo es la acción; el amarillo dice "le queda a tu moto".
- Referencias de sensación: masrefacciones.mx (buscador arriba, elegir la moto, tarjetas; sin copiar sus textos,
  imágenes ni marca); RevZilla (compatibilidad visible en la ficha); un cielo de atardecer en franjas con un cerro.

## Identidad
- Materiales que la sostienen: las franjas amarilla, naranja, coral y roja del logo, la silueta de una moto y el cerro.
- Del logo se toman solo los colores: ni su nombre ni su dibujo (usuario, 2026-12-24). El negocio sigue como "Refaccionaria".
- Tono de textos e imagen: directo, de mostrador, de usted a tú sin jerga de marketing ("Le queda a tu Italika FT150", no "¡Ofertas increíbles!").

## Concepto firma
Las **franjas**: bajo la barra, sobre el pie, al pie de cada foto de tipo, en el ícono y, a gran tamaño, en el cielo de la
portada y del acceso. Del cerro nace "Elige tu moto".

## Color y tipografía
- Blanco, negro cálido y rojo para actuar; amarillo y naranja solo en detalles. Valores en [system.md](system.md).
- Saira 800 para títulos, precios y nombre: cuadrada y ancha, afín a la letra del logo.
- Atkinson Hyperlegible Next para el texto (legibilidad en pantallas chicas y al sol; distingue 0/O e I/l/1) y
  Atkinson Hyperlegible Mono solo para datos: número de parte, medidas y contraseña temporal.

## Modo de las pantallas
- persuadir: portada de la tienda, ficha de producto, landing.
- operar: mostrador (venta), inventario, paneles admin/empleado/cliente, carrito y checkout.
- leer: aviso de privacidad, ayuda.

## Movimiento
- Solo la respuesta de tarjetas y botones al puntero o al foco, en 150 ms. Nada se mueve al desplazar la página
  (usuario, 2026-12-24).

## Superficies y fondos
- Claro: uso al sol (celular) y en interior (mostrador).
- Blanco liso; gris muy claro para los dibujos, las secciones alternas y el fondo del panel; negro para la barra,
  "Elige tu moto" y el pie.
- Tratamiento de imagen: las piezas van dibujadas sobre gris; los tipos de pieza, con foto de muestra rotulada hasta que
  haya fotos propias. Ninguna foto representa el local, al personal ni a los clientes.
- Logotipos reales solo en "Marcas de moto" (usuario, 2026-12-24).

## Recursos propios
- Las franjas, el cielo con el cerro y la moto, la etiqueta amarilla "Le queda a", los dibujos de las piezas y la "R" del ícono.

## Prioridades ante conflicto
- Accesibilidad y rendimiento ganan sobre cualquier efecto visual.
- Con `prefers-reduced-motion: reduce`, versión estática igual de cuidada.
- En táctil, los efectos que dependen del cursor tienen alternativa.
