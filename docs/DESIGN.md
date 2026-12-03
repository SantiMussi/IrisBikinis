# Dirección visual

Diseño aprobado en el canvas: <https://claude.ai/artifact/Jwdj7DdoSGsrsPtzbqYm5c>

## Paleta (sale del logo)
| Token | Hex | Uso |
|---|---|---|
| espuma | `#F4FAF9` | fondo (blanco espuma, frío; no crema) |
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
| Entrada | Cada vez que se entra a la tienda: la página arranca bajo el agua con "Iris" ondulado y el agua baja hasta la línea de flotación del hero, donde coincide con el hero y desaparece sin corte (unos 2 s; tocar la saltea). En otras páginas el agua baja hasta irse |
| Hero | El nombre, "Iris", enorme y con la mitad de abajo bajo el agua: arriba se lee en marea, abajo se ve claro y ondulado como a través del mar. Ese mar es el turquesa de "Colecciones" (bajar es meterse al agua). Cuando termina la entrada, una pelota de playa llega flotando desde la derecha y choca suave contra la "s". Reflejos que titilan en el agua y textura de papel impreso. El titular, el subtítulo y "Ver colección" van al costado (arriba en celular) |
| Scroll | Las secciones y las tarjetas aparecen al entrar en pantalla (CSS `animation-timeline: view()`) y el hero tiene parallax suave |
| Ambiente | Olas que derivan, burbujas en la banda turquesa, top y bombacha flotando, marquesina (se pausa con hover) |
| Hover | Zoom del 4% y "segunda foto" en las tarjetas, botón "Elegir talle" que sube, flecha que avanza, nombre de la colección que se abre |
| Producto | La galería se revela, los selectores hacen "pop" al elegir, el botón de compra tiene un brillo, el carrito entra desde la derecha |

Todo es CSS (transform/opacity/clip-path, sin JS en el scroll) para no afectar INP ni LCP.
Con `prefers-reduced-motion` todo queda quieto y visible.
