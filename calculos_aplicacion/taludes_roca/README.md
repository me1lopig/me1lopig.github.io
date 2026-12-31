# Taludes en roca

Qué mecanismos de rotura son posibles en un talud en roca y coeficiente de seguridad de la rotura plana, de la rotura en cuña y del vuelco de bloques, con agua, sismo y anclajes.

**Aplicación web:** <https://me1lopig.github.io/calculos_aplicacion/taludes_roca/>. Calcula en el navegador, sin instalar nada y sin enviar datos.

| Archivo | Contenido |
|---|---|
| `index.html`, `assets/app.js`, `assets/roca.css` | Aplicación web |
| `assets/motor.js` | Motor de cálculo, sin dependencias. Funciona también en Node |
| `tests/` | Validación |

| Apartado | Contenido |
|---|---|
| Qué puede romper | Proyección estereográfica y análisis cinemático: plana, cuña y vuelco por flexión |
| Rotura plana | Por metro de talud: grieta dada o en la posición más desfavorable, agua, sismo, sobrecarga y anclajes |
| Cuña | Cuerpo completo con vectores: desliza por la arista o por un solo plano. Vista en tres dimensiones |
| Vuelco | Goodman y Bray (1976): fuerzas bloque a bloque y fuerza para sujetar el pie |

En los tres últimos, además: fuerza de anclaje necesaria y curvas al variar un dato.

## Uso del motor

```js
const R = require('./assets/motor.js');

const talud = {H: 20, beta: 70, alfa: 185, sup: 8, gamma: 25, agua: 0.5};
const j1 = {buz: 45, dir: 120, c: 20, phi: 30}, j2 = {buz: 65, dir: 238, c: 30, phi: 32};
const r = R.cuna({...talud, j1, j2});                  // F, modo, V, W, A, U, N…
R.anclarCuna({...talud, j1, j2, agua: 1, ancla: {T: 0, dir: 5, inm: 15}}, 1.5).T;      // kN

const p = R.plana({...talud, junta: {buz: 38, dir: 180, modelo: 'bb', jrc: 8, jcs: 60, phir: 28}, grieta: {tipo: 'critica'}});
const v = R.vuelco({H: 25, beta: 65, gamma: 27, t: 3, junta: {buz: 72, dir: 275, phi: 30}, agua: 0.2});      // F, T en el pie, estado por bloque
```

kN, m, kPa y grados; JCS en MPa. Las orientaciones son buzamiento y dirección de buzamiento.

## Hipótesis que conviene tener presentes

- **Juntas continuas y bloques rígidos.** No se cuentan puentes de roca.
- **Altura.** La junta, o la arista de la cuña, sale por el pie del talud. `H` es la altura hasta la coronación; Hoek y Bray usan la altura total de la cuña.
- **Análisis cinemático.** Sin cohesión ni agua. Por eso la aplicación avisa si un bloque «no posible» sale con un coeficiente bajo al contar el agua o las cargas.
- **Rotura plana.** Se usa el buzamiento real de la junta. Los lados se suponen libres.
- **Agua con grieta.** Presión máxima en el fondo de la grieta y nula donde la junta sale al talud. En la cuña, media de un tercio en cada cara.
- **Agua sin grieta.** Presión máxima a media altura del agua. En la cuña, con agua parcial, la zona mojada se reduce en proporción al cuadrado de la altura.
- **Grieta.** Vertical y paralela al talud. El motor admite otra orientación en la cuña.
- **Barton-Bandis.** Con la tensión normal media y un tope de 70°. JRC y JCS, ya corregidos por escala. En la proyección, con σ = γH/4.
- **Anclajes.** Activos: restan fuerza que empuja. Pasivos: suman resistencia. No se comprueban el bulbo ni la barra.
- **Sismo.** kₕ en la dirección en que desliza el bloque y kᵥ en el sentido peor.
- **Vuelco.** Bloques iguales y sueltos, sin cohesión. El coeficiente reduce el rozamiento en las capas y en la base. `base` es la inclinación del conjunto; si no se da, 10° más que la perpendicular a las capas, sin pasar del punto medio hasta la cara. El anclaje va en el bloque del pie, a media altura.
- **Reparto de los bloques.** En la cara cabe un número entero, y con pocos el coeficiente salta al cambiar el espesor. La aplicación avisa si con uno más baja más del 10 %.
- **Bloques que se despegan.** Si la normal en alguna base sale negativa (`levantan`, `levantan_F`), el método deja de ser admisible ahí y la aplicación lo dice.
- **No incluye** el vuelco de capas que se doblan, la rotura circular del macizo, la caída de rocas, la persistencia parcial ni la agrupación de medidas de campo en familias.

## Validación

```bash
node --test calculos_aplicacion/taludes_roca/tests/*.test.cjs      # desde la raíz del repositorio
```

| Caso | Publicado | Este motor |
|---|---|---|
| FHWA [1], ejemplo 5-1: con agua, llena y drenada | 1,25 · 1,07 · 1,54 | 1,247 · 1,073 · 1,544 |
| FHWA [1], ejemplo 5-1: anclajes a 55°, 20° y 2° | 1,50 · 2,10 · 2,41 | 1,499 · 2,099 · 2,413 |
| FHWA [1], 5.2.8, Barton: drenada y llena | 2,18 · 1,17 | 2,184 · 1,171 |
| Cuña de Hoek y Bray [1]: con agua y drenada | 1,35 · 1,98 | 1,342 · 1,972 |
| SWedge [2], problemas 1.2, 1.3 y 1.4 | 1,6325 · 0,7123 · 2,0203 | 1,6325 · 0,7123 · 2,0203 |
| SWedge [2], problemas 3.1 y 3.3, en seco | 0,9218 · 2,1388 | 0,9218 · 2,1388 |
| SWedge [2], ejemplos de Priest: por la arista y por un plano | 1,4966 · 0,8493 | iguales, con un margen del 0,2 % |
| Goodman y Bray [1], 16 bloques, 0,5 kN/m en el pie: φ = 38,15° y 38,66° | 1,00 · 1,02 | 1,001 · 1,019 |
| Goodman y Bray [1], 2.013 kN/m en el pie: φ = 33,02° y 38,66° | 1,00 · 1,23 | 1,001 · 1,232 |
| RocTopple [3], problema 11: juntas llenas de agua | 0,79 | 0,786 |

También se comprueban la solución breve de Hoek y Bray en más de cien cuñas al azar, el efecto cuña, el volumen por conteo, el equilibrio de fuerzas y que la posición de la grieta sea de verdad la más desfavorable.

- **Cuña de Hoek y Bray:** los ángulos publicados están leídos a mano en la falsilla. La tabla de datos del manual lleva los dos rozamientos cambiados de plano respecto a sus cuentas; aquí se usan los de las cuentas.
- **Priest:** la altura se ajusta para tener el volumen publicado. El primer ejemplo incluye la carga de 180 kN, que hace falta para llegar a sus fuerzas.
- **Vuelco:** los empujes de los 16 bloques coinciden con la tabla publicada, con 25 kN/m de margen, porque allí las longitudes están redondeadas. En el problema 3 de RocTopple salen 0,86 con 12 bloques, y allí 0,91 con 11.

Al cambiar un archivo `.css` o `.js`, sube su `?v=` en `index.html`.

[1] FHWA, [Training course in geotechnical and foundation engineering: rock slopes](https://rosap.ntl.bts.gov/view/dot/42434/dot_42434_DS1.pdf). [2] Rocscience, [SWedge verification manual](https://static.rocscience.cloud/assets/verification-and-theory/SWedge/SWedge-Verification-Manual.pdf). [3] Rocscience, [RocTopple verification manual](https://www.rocscience.com/assets/verification-and-theory/RocTopple/RocTopple-Verification-Manual.pdf).
