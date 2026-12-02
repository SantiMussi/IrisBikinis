# Dirección visual

Diseño aprobado en el canvas: <https://claude.ai/artifact/Jwdj7DdoSGsrsPtzbqYm5c>

## Paleta (sale del logo)
| Token | Hex | Uso |
|---|---|---|
| espuma | `#FAF9F3` | fondo |
| arena | `#F1ECE0` | bloques y fotos |
| laguna | `#3F94A6` | ilustraciones y títulos grandes |
| laguna-honda | `#2B6F7E` | botones (AA) |
| marea | `#1C3D63` | texto y pie de página |
| concha | `#E8B9A0` | acento cálido |

## Tipografía
- **Fraunces "soft"** (SOFT 100, WONK 1): títulos, redondeada y con aire retro de surf
- **Caveat**: una palabra de acento, manuscrita como cartel de parador
- **Jost**: texto y etiquetas en mayúsculas espaciadas

## Fotografía
Sin modelos: flat lay sobre arena o lino, agua y sombra, detalles. Formatos 4:5 y 1:1.
Mientras no haya fotos se usan placeholders con ilustración de línea.

## Movimiento
| Momento | Efecto |
|---|---|
| Carga del hero | El arco de la foto se revela desde abajo, el título sube con máscara, la bikini se dibuja trazo a trazo y la estrella entra girando |
| Scroll | Las secciones y las tarjetas aparecen al entrar en pantalla (CSS `animation-timeline: view()`) y el hero tiene parallax suave |
| Ambiente | Olas que derivan, burbujas en la banda turquesa, top y bombacha flotando, marquesina (se pausa con hover) |
| Hover | Zoom del 4% y "segunda foto" en las tarjetas, botón "Elegir talle" que sube, flecha que avanza, nombre de la colección que se abre |
| Producto | La galería se revela, los selectores hacen "pop" al elegir, el botón de compra tiene un brillo, el carrito entra desde la derecha |

Todo es CSS (transform/opacity/clip-path, sin JS en el scroll) para no afectar INP ni LCP.
Con `prefers-reduced-motion` todo queda quieto y visible.
