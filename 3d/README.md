# Ver en 3D (piloto)

Botón "Ver en 3D" en el cotizador (`order.html`). Sale con las 7 gorras: 6 Panel Structured Hat, 6 Panel Flat Brim, Dad Hat, 7 Panel Running Cap, 5 Panel Camp Cap, 5 Panel Curved Brim y 5 Panel Flat Brim.

- `boot.js`: pone los botones y la etiqueta "3D". `MODELS` es la lista de estilos con 3D. No carga nada pesado hasta que el cliente toca el botón.
- `viewer.js`: la ventana 3D del cotizador. Lee el diseño, lo pinta, y escribe los cambios de color y las notas en los mismos campos de siempre.
- `armador.js` (página `armador.html`): el armador, donde se mezclan las piezas a mano. Sus listas salen solas de los módulos.
- `stage.js`: el estudio (luz, sombra, cámara, giro, toque). No sabe nada de gorras; sirve para cualquier producto.
- `cap.js`: junta los módulos de una receta y arma la gorra.
- `presets.js`: las recetas. `PRESETS` son los estilos del cotizador; `DESIGNS`, diseños terminados con colores y logos.
- `capkit.js`: herramientas de costura y forma que usan los módulos.

## Sistema modular
Una gorra es una receta: `{ profile: 'high', panels: 'camp', visor: 'curved', bind: 1, button: 1, eyelets: '' }`. Cualquier forma va con cualquier corte, visera y cierre (125 combinaciones de copa, corte y visera probadas).

| Módulo | Archivo | Qué tiene |
|---|---|---|
| Forma de la copa | `modules/crowns.js`, `PROFILES` | low, sport, camp, mid, high |
| Corte de paneles | `modules/crowns.js`, `PANELS` | six, five, seven, camp, brow |
| Visera | `modules/visors.js` | curved, relaxed, sport, flat, square |
| Cierre | `modules/closures.js` | los 9 del cotizador |
| Tela | `modules/fabrics.js` | 6 telas y malla |
| Detalles | `modules/trims.js` | botón, soga, banda interior |
| Logos | `modules/decorations.js` | técnicas y sitios |
| Artes propios | `modules/logos.js` | after, Lo bueno empieza after |

Para añadir una pieza, se añade una línea a la lista de su módulo (y su dibujo, si es un corte o un cierre nuevo).

`order.html` cambió en: la tela `Mesh` (precio, dibujo y botón `meshall`); `window.__DL` expone `state`, `placements`, `partFabric` y `tokenHex`; el importmap va en el `head`; y al final se carga `3d/boot.js`.

## Medidas
Salen de la guía pública de tallas de ganyhat.com (no de los tech packs propios): contorno de adulto 58 cm (59 por fuera), visera de 7 cm de largo y 17.5 de ancho, abertura de atrás de 7.2 x 5 cm. Alto de copa según el perfil: bajo, medio o alto. El reparto de los paneles sale de los dibujos del cotizador.

Para poner las medidas reales de un tech pack: copa en `PROFILES` (`W` medio ancho, `L` medio largo, `H` alto sin el botón), visera en `VISORS` (`reach` largo, `half` medio ancho). Un cambio ahí corrige todas las gorras que usan esa pieza. Los logos salen en su tamaño real en pulgadas.

## Telas
Corduroy, algodón, poliéster, waterproof y suede usan el color de la muestra sobre una textura hecha a tamaño real (corduroy: una raya cada 2.7 mm). Denim usa la foto de la muestra, reducida 2.5 veces.

## Malla (mesh)
Ningún estilo trae malla de fábrica. Los paneles de los lados y de atrás salen en malla solo si el cliente escoge para ellos una tela con "Mesh" en el nombre. En `order.html` esa tela es `Mesh` en `FABRICS`: solo en los paneles de los lados y de atrás (`MESHK`), +$0.50 fijo por gorra. El dibujo plano pone los puntitos solo en esos paneles.

## Añadir otro estilo
1. Añadir su receta a `PRESETS` en `presets.js`.
2. Añadir el nombre del estilo a `MODELS` en `boot.js`.

## Mover logos en el 3D
En la ventana 3D se toca un logo para escogerlo y se arrastra sobre la gorra; los botones redondos lo agrandan y lo giran, y dos dedos también lo agrandan. Escribe en los mismos datos del preview con `__DL.place(i, { dx, dy, w, h, rot })`, con los mismos límites. Mientras se arrastra solo cambia el 3D (`fit` en `modules/decorations.js`); al soltar se guarda.

## Foto realista de cualquier ángulo (en prueba)
Con `order.html?foto=angulo`, la ventana 3D enseña "Crear foto realista de este ángulo". Gemini recibe una foto ya hecha con el dibujo (tela, luz y color) y el 3D en gris (solo el ángulo). Si no hay foto todavía, primero crea una, y gasta dos del límite. Para activarlo a todos: `angleOn()` en `order.html` debe devolver `true`.

Se probó mandar el 3D en vez del dibujo para las 4 fotos: salían con aspecto digital, así que se quitó. El servidor (`ai-worker`) no cambió.

## Falta
- Probarlo en teléfonos reales antes de pasarlo a `main`. Lo que está en `main` se publica en dlabcaps.com.
- Bucket, boonies, beanies y visera.
- Más estilos que hace la fábrica y no están en el cotizador: truckers y laser cut de 6 y 7 paneles, snapback de 7 paneles, flat-top.
- Perforación láser, etiquetas del cierre, sublimado interior y cinta impresa no se dibujan en 3D todavía.

## Telas reales (`3d/tex/`)
- Son escaneos de telas de Poly Haven (polyhaven.com), licencia CC0: uso comercial permitido, sin crédito obligatorio. Corduroy = ribbed_corduroy, Denim = denim_fabric_03, Cotton = terlenka, Polyester = bi_stretch, Waterproof = stretch_poplin, Suede = velour_velvet.
- Cada tela tiene dos archivos: `tela.webp` (claros y oscuros, y los hilos blancos del denim) y `tela_n.webp` (relieve). El color siempre lo pone el cliente.
- Tamaño real, relieve y contraste: tabla `SCAN` en `modules/fabrics.js`. Solo se descarga la tela escogida; si no carga, queda la textura dibujada por código.
- Para añadir una: baja `_diff`, `_nor_gl` y `_ao` en 2K, añádela a `S` en `tex/prep.py`, corre `python3 prep.py <carpeta>` y copia las medidas que imprime a `SCAN`. Si cambias una imagen ya publicada, ponle otro nombre (`version.py` no versiona imágenes).
- Camos (`tex/camo1..9.webp`): telas grandes sin espejo hechas con las fotos de `PTRF` de order.html, usando `tex/camo.py`. Sus medidas están en `CAMO` (viewer.js). Tweed, chevron y checks usan la foto original, un dibujo completo por repetición. Un camo nuevo sin archivo propio también funciona así.
