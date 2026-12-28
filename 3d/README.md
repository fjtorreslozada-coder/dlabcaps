# Ver en 3D (piloto)

Botón "Ver en 3D" en el cotizador (`order.html`). Por ahora solo sale con el estilo **5 Panel Camp Cap**.

- `boot.js`: pone los botones y decide qué estilos tienen 3D (`MODELS`). No carga nada pesado hasta que el cliente toca el botón.
- `viewer.js`: la ventana 3D. Lee el diseño del cotizador, lo pinta, y escribe los cambios de color y las notas en los mismos campos de siempre.
- `camp5.js`: el modelo de la 5 Panel Camp Cap: paneles, visera, soga, los 9 cierres, telas y logos según su técnica.
- `capkit.js`: herramientas para armar gorras.

`order.html` solo cambió en dos sitios: `window.__DL` expone `state`, `placements`, `partFabric` y `tokenHex`, y al final se cargan el importmap y `3d/boot.js`.

## Añadir otro estilo
1. Crear `3d/NOMBRE.js` con `export async function build(tick)` que devuelva `{ cap, apply }`. Cada pieza lleva en `userData.token` el mismo nombre que usan los dibujos (`pc`, `prs`, `pls`, `prb`, `plb`, `visor`, `under`, `strap`...).
2. Copiar de `LPS` en `order.html` el centro de cada vista para que los logos caigan en su sitio.
3. Añadir el estilo a `MODELS` en `boot.js`.

## Falta
- Probarlo en teléfonos reales antes de pasarlo a `main`. Lo que está en `main` se publica en dlabcaps.com.
- Los demás estilos.
- Perforación láser, etiquetas del cierre, sublimado interior y cinta impresa no se dibujan en 3D todavía.
