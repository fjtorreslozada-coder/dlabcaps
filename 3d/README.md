# Ver en 3D (piloto)

Botón "Ver en 3D" en el cotizador (`order.html`). Sale con las 7 gorras: 6 Panel Structured Hat, 6 Panel Flat Brim, Dad Hat, 7 Panel Running Cap, 5 Panel Camp Cap, 5 Panel Curved Brim y 5 Panel Flat Brim.

- `boot.js`: pone los botones y la etiqueta "3D". `MODELS` es la lista de estilos con 3D. No carga nada pesado hasta que el cliente toca el botón.
- `viewer.js`: la ventana 3D. Lee el diseño del cotizador, lo pinta, y escribe los cambios de color y las notas en los mismos campos de siempre.
- `cap.js`: las gorras. `STYLES` tiene las medidas de cada una en centímetros; `LAYOUT` dice cómo se reparten los paneles (`round`, `run`, `camp`). También la visera, la soga, los 9 cierres, las telas y los logos.
- `capkit.js`: herramientas para armar gorras.

`order.html` solo cambió en tres sitios: `window.__DL` expone `state`, `placements`, `partFabric` y `tokenHex`; el importmap va en el `head`; y al final se carga `3d/boot.js`.

## Medidas
Salen de la guía pública de tallas de ganyhat.com (no de los tech packs propios): contorno de adulto 58 cm (59 por fuera), visera de 7 cm de largo y 17.5 de ancho, abertura de atrás de 7.2 x 5 cm. Alto de copa según el perfil: bajo, medio o alto. El reparto de los paneles sale de los dibujos del cotizador.

Para poner las medidas reales de un tech pack, cambie en `STYLES`: `W` (medio ancho de copa), `L` (medio largo), `H` (alto sin el botón), el segundo número de `visor` (largo) y `open`. Lo demás se ajusta solo. Los logos salen en su tamaño real en pulgadas.

## Telas
Corduroy, algodón, poliéster, waterproof y suede usan el color de la muestra sobre una textura hecha a tamaño real (corduroy: una raya cada 2.7 mm). Denim usa la foto de la muestra, reducida 2.5 veces.

## Malla (mesh)
Ningún estilo trae malla de fábrica. Los paneles de los lados y de atrás salen en malla solo si el cliente escoge para ellos una tela con "Mesh" en el nombre. Hoy esa tela no existe en `FABRICS` de `order.html`; al añadirla, el 3D la usa solo.

## Añadir otro estilo
1. Añadir sus medidas a `STYLES` en `cap.js`. Si reparte los paneles de otra forma, añadir un `LAYOUT`. Cada pieza lleva el mismo nombre que usan los dibujos (`pc`, `pc2`, `prs`, `pls`, `prb`, `plb`, `pr3`, `pl3`, `visor`, `under`, `bind`, `button`, `strap`...).
2. Añadir el nombre del estilo a `MODELS` en `boot.js`.

## Falta
- Probarlo en teléfonos reales antes de pasarlo a `main`. Lo que está en `main` se publica en dlabcaps.com.
- Bucket, boonies, beanies y visera.
- Más estilos que hace la fábrica y no están en el cotizador: truckers y laser cut de 6 y 7 paneles, snapback de 7 paneles, flat-top.
- Perforación láser, etiquetas del cierre, sublimado interior y cinta impresa no se dibujan en 3D todavía.
