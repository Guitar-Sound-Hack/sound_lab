# Guitar Sound Hack · Laboratorio de armonía (V1.2)

Herramienta interactiva para guitarristas hecha con HTML, CSS y JavaScript puro (sin compilar, sin dependencias, sin conexión).

## Cómo abrirla
Abre `index.html` con doble clic. Para publicarla, sube la carpeta tal cual a GitHub Pages.

## Módulos
| Pestaña | Qué hace |
|---|---|
| Círculo de acordes | **Red 3D** que gira (arrastra, rueda para acercar) con las tonalidades resaltadas, y mapa con anillos mayor, menor, dominante 7, disminuido °7, aumentado y sus4. Modos: resoluciones (flechas), campo armónico (grados y funciones) y cercanos (acordes que comparten 2 notas). Zoom, arrastre y armado de secuencias. |
| Acordes | Formas de guitarra generadas por teoría para 35 tipos de acorde, agrupadas por inversión, coloreadas por intervalo. |
| Mástil y escalas | Más de 30 escalas y modos, o cualquier acorde como arpegio, sobre todo el mástil o por posición. Notas o grados, líneas, audio y acordes de la escala. |

## Archivos
- `js/theory.js` motor de teoría (ortografía correcta, escalas, acordes, voicings)
- `Descargar-sonidos.bat` descarga las muestras reales a `sounds/fluid/` para usarlas sin conexión (doble clic, una sola vez)
- `js/net3d.js` red 3D de acordes
- `js/fretboard.js` dibujo SVG del mástil y de los diagramas de acorde
- `js/circle.js`, `js/chords.js`, `js/scales.js`, un archivo por módulo
- `js/app.js` navegación; `css/styles.css` estilos

## Pendiente para V2
Crucigrama de acordes, piano, modo inglés, exportar PNG/JSON, guardar progresiones.


## V1.3
- Círculo de quintas (Campo armónico primero, Red 3D al final), menús propios, vista Guitarra/Piano, más sonidos (eléctrica jazz/overdrive/distorsión, pianos), líneas animadas, logo nuevo. Juegos eliminados.
