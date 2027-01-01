# Taludes en roca

> **App académica en desarrollo. No debe usarse en cálculos profesionales.**

De las medidas de campo a la cuneta: familias de juntas, mecanismos de rotura posibles, SMR, coeficiente de seguridad de la rotura plana, de la cuña, del vuelco y del macizo fracturado, y caída de rocas.

**Aplicación web:** <https://me1lopig.github.io/calculos_aplicacion/taludes_roca/>. Calcula en el navegador, sin instalar nada y sin enviar datos.

| Archivo | Contenido |
|---|---|
| `index.html`, `assets/app.js`, `assets/roca.css` | Aplicación web |
| `assets/motor.js` | Juntas: cinemática, rotura plana, cuña y vuelco. Sin dependencias, como los demás motores. Todos funcionan también en Node |
| `assets/familias.js` | Lectura y agrupación de medidas, y SMR |
| `assets/macizo.js` | Hoek-Brown y rotura circular. Usa `../taludes/assets/motor.js` |
| `assets/caida.js` | Caída de rocas |
| `assets/apartados.js`, `assets/obrero.js` | Interfaz de los apartados de medidas, SMR, macizo y caída, y cálculo del macizo en segundo plano |
| `tests/` | Validación |

| Apartado | Contenido |
|---|---|
| Medidas | Polos, densidad y familias a partir de una lista de buzamientos y direcciones |
| Qué puede romper | Proyección estereográfica y análisis cinemático: plana, cuña y vuelco por flexión |
| SMR | Romana (1985) y funciones continuas de Tomás y otros (2007), para cada familia y cada cuña |
| Rotura plana | Por metro de talud: grieta dada o en la posición más desfavorable, agua, sismo, sobrecarga y anclajes |
| Cuña | Cuerpo completo con vectores: desliza por la arista o por un solo plano. Vista en tres dimensiones |
| Vuelco | Goodman y Bray (1976): fuerzas bloque a bloque y fuerza para sujetar el pie |
| Macizo | Rotura circular con Hoek-Brown (2002): Bishop y Spencer, y recta equivalente |
| Caída | Trayectorias al azar, bloques que retiene la cuneta, y altura y energía en su borde |

En la rotura plana, la cuña y el vuelco, además: fuerza de anclaje necesaria y curvas al variar un dato.

## Uso del motor

```js
const R = require('./assets/motor.js');

const talud = {H: 20, beta: 70, alfa: 185, sup: 8, gamma: 25, agua: 0.5};
const j1 = {buz: 45, dir: 120, c: 20, phi: 30}, j2 = {buz: 65, dir: 238, c: 30, phi: 32};
const r = R.cuna({...talud, j1, j2});                  // F, modo, V, W, A, U, N…
R.anclarCuna({...talud, j1, j2, agua: 1, ancla: {T: 0, dir: 5, inm: 15}}, 1.5).T;      // kN

const p = R.plana({...talud, junta: {buz: 38, dir: 180, modelo: 'bb', jrc: 8, jcs: 60, phir: 28}, grieta: {tipo: 'critica'}});
const v = R.vuelco({H: 25, beta: 65, gamma: 27, t: 3, junta: {buz: 72, dir: 275, phi: 30}, agua: 0.2});      // F, T en el pie, estado por bloque

const {MEDIDAS, SMR} = require('./assets/familias.js'), M = require('./assets/macizo.js'), C = require('./assets/caida.js');
MEDIDAS.agrupar(MEDIDAS.leer('45 120\n47 118\n44 123').planos).familias;                 // buz, dir, N, K, cono
SMR.smr({beta: 65, alfa: 120, buz: 40, dir: 112, rmr: 64, excavacion: 'suave'}).smr;    // 29
M.circular({H: 30, beta: 55, gamma: 24, sci: 30, gsi: 28, mi: 9, D: 0.7, agua: 0.4});   // F, spencer, circulo, equivalente
C.simula({H: 20, beta: 70, ancho: 4, caida: 10, suelos: {cara: C.SUELOS.roca, cuneta: C.SUELOS.volada, plataforma: C.SUELOS.pavimento}}).fuera;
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
- **Familias.** Agrupación por densidad con un cono de semiángulo dado, y media de Fisher. No corrige el sesgo de medir a lo largo de una línea.
- **SMR.** Se da el menor de todas las familias y cuñas. Una junta que se aparta más de 90° del talud se trata como vuelco.
- **Macizo.** Homogéneo, sin anclajes ni grieta. La envolvente se sustituye en cada base por su tangente. Solo cuentan los círculos que llegan a la parte alta; `local` avisa si, con agua, rompe antes la parte baja. En taludes muy inclinados Spencer puede no tener solución y la aplicación lo dice.
- **Agua en el macizo.** Baja en parábola hasta el pie desde una distancia H por detrás de la coronación. La presión es la hidrostática bajo esa línea.
- **Caída.** Masa puntual, sin giro ni forma. Rₙ y Rₜ son de Pfeiffer y Bowen (1989), con Rₙ reducido según la velocidad del choque. La serie al azar es siempre la misma.
- **Ajuste de la caída.** Los resaltes (0,25 m en la cara y 0,35 m en roca volada), el rozamiento (23°) y la velocidad de salida (hasta 1,5 m/s) se han ajustado con los ensayos de Oregón [6]: cara 4V:1H de 24,4 m y bloques de 0,3 a 0,9 m. Con los valores habituales de biblioteca, la cuneta inclinada salía demasiado estrecha.
- **No incluye** el vuelco de capas que se doblan, la persistencia parcial, la rotura mixta por juntas y macizo ni el bosque como freno.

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
| Familias, USGS [4]: buzamiento de tres familias y margen del 95 % | 83,7 · 77,3 · 76,4 y 2,32 · 3,39 · 8,35° | iguales |
| Hoek-Brown, Hammah y otros [5]: Bishop y Spencer | 1,153 · 1,152 | 1,151 · 1,152 |
| Hoek-Brown, Li y otros con Slide2 (en las comprobaciones de xslope [7]): 15°, 30° y 45°, Spencer | 1,011 · 0,992 · 1,035 | 1,011 · 0,991 · 1,034 |
| Oregón [6], usados en el ajuste: anchura que retiene el 90 %, cuneta plana, 1:6 y 1:4 (m) | 15,5 · 9,4 · 6,7 | 16,8 · 9,5 · 7,2 |
| Oregón [6], no usados: retenido con 7,6 m, cuneta 1:6 y 1:4 | 80 % · 95 % | 79 % · 92 % |
| Oregón [6], no usados: distancia media del primer golpe con 12,2 y 18,3 m de altura (m) | 1,1 · 1,7 | 1,3 · 1,6 |

El SMR se compara con el ejemplo de los apuntes de Mecánica de Rocas (tema 5), y los rebotes y el deslizamiento, con sus soluciones exactas.

También se comprueban la solución breve de Hoek y Bray en más de cien cuñas al azar, el efecto cuña, el volumen por conteo, el equilibrio de fuerzas y que la posición de la grieta sea de verdad la más desfavorable.

- **Cuña de Hoek y Bray:** los ángulos publicados están leídos a mano en la falsilla. La tabla de datos del manual lleva los dos rozamientos cambiados de plano respecto a sus cuentas; aquí se usan los de las cuentas.
- **Priest:** la altura se ajusta para tener el volumen publicado. El primer ejemplo incluye la carga de 180 kN, que hace falta para llegar a sus fuerzas.
- **Vuelco:** los empujes de los 16 bloques coinciden con la tabla publicada, con 25 kN/m de margen, porque allí las longitudes están redondeadas. En el problema 3 de RocTopple salen 0,86 con 12 bloques, y allí 0,91 con 11.

Al cambiar un archivo `.css` o `.js`, sube su `?v=` en `index.html`.

[1] FHWA, [Training course in geotechnical and foundation engineering: rock slopes](https://rosap.ntl.bts.gov/view/dot/42434/dot_42434_DS1.pdf). [2] Rocscience, [SWedge verification manual](https://static.rocscience.cloud/assets/verification-and-theory/SWedge/SWedge-Verification-Manual.pdf). [3] Rocscience, [RocTopple verification manual](https://www.rocscience.com/assets/verification-and-theory/RocTopple/RocTopple-Verification-Manual.pdf). [4] USGS, [Open-File Report 81-158](https://pubs.usgs.gov/of/1981/0158/report.pdf). [5] Hammah y otros (2005), [ARMA/USRMS 05-810](https://www.rocscience.com/assets/resources/learning/papers/The-Shear-Strength-Reduction-Method-for-the-Generalized-Hoek-Brown-Criterion.pdf). [6] Pierson y otros (2001), [Rockfall catchment area design guide](https://rosap.ntl.bts.gov/view/dot/33961/dot_33961_DS1.pdf). [7] [xslope](https://xslope.org).

## Licencia

[MIT](../LICENSE), © Germán López Pineda. Las fuentes Fira Sans de `../assets/fonts/` llevan la suya, SIL Open Font License.
