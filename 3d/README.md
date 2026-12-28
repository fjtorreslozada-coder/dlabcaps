# Ver en 3D (piloto)

Botón "Ver en 3D" en el cotizador (`order.html`). Sale con las 7 gorras: 6 Panel Structured Hat, 6 Panel Flat Brim, Dad Hat, 7 Panel Running Cap, 5 Panel Camp Cap, 5 Panel Curved Brim y 5 Panel Flat Brim.

- `boot.js`: pone los botones y la etiqueta "3D". `MODELS` es la lista de estilos con 3D. No carga nada pesado hasta que el cliente toca el botón.
- `viewer.js`: la ventana 3D. Lee el diseño del cotizador, lo pinta, y escribe los cambios de color y las notas en los mismos campos de siempre.
- `cap.js`: las gorras. `STYLES` tiene las medidas de cada una en centímetros; `LAYOUT` dice cómo se reparten los paneles (`round`, `run`, `camp`). También la visera, la soga, los 9 cierres, las telas y los logos.
- `capkit.js`: herramientas para armar gorras.

`order.html` solo cambió en tres sitios: `window.__DL` expone `state`, `placements`, `partFabric` y `tokenHex`; el importmap va en el `head`; y al final se carga `3d/boot.js`.

## Cuando lleguen los tech packs
Las medidas de `STYLES` se sacaron de los dibujos del cotizador y son estimadas. Para poner las reales, cambie `W` (medio ancho de copa), `L` (medio largo), `H` (alto) y el segundo número de `visor` (largo de la visera). Todo lo demás se ajusta solo. Los logos salen en su tamaño real en pulgadas sobre esas medidas.

## Añadir otro estilo
1. Añadir sus medidas a `STYLES` en `cap.js`. Si reparte los paneles de otra forma, añadir un `LAYOUT`. Cada pieza lleva el mismo nombre que usan los dibujos (`pc`, `pc2`, `prs`, `pls`, `prb`, `plb`, `pr3`, `pl3`, `visor`, `under`, `bind`, `button`, `strap`...).
2. Añadir el nombre del estilo a `MODELS` en `boot.js`.

## Falta
- Probarlo en teléfonos reales antes de pasarlo a `main`. Lo que está en `main` se publica en dlabcaps.com.
- Bucket, boonies, beanies y visera.
- Confirmar si la parte de atrás de la 5 Panel Flat Brim es malla abierta. El dibujo tiene puntos y aquí se hizo como malla.
- Perforación láser, etiquetas del cierre, sublimado interior y cinta impresa no se dibujan en 3D todavía.
