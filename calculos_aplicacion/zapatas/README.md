# Zapatas: carga admisible

Zapatas aisladas B×L y corridas de muro: presión y carga admisibles por hundimiento y por asiento, deslizamiento, vuelco, presiones en la base y ancho necesario. Con dos normas, para comparar: **CTE DB-SE-C** y ***Guía de cimentaciones en obras de carretera*** (Ministerio de Fomento, 3.ª edición, 2009).

> **La Guía está retirada** para proyectar en la Red de Carreteras del Estado, donde se aplica el Eurocódigo 7. Sirve para comparar, revisar, predimensionar o aprender.

**Aplicación web:** <https://me1lopig.github.io/calculos_aplicacion/zapatas/>. Calcula en el navegador, sin instalar nada y sin enviar datos.

| Archivo | Contenido |
|---|---|
| `index.html`, `assets/app.js`, `assets/zapatas.css` | Aplicación web |
| `assets/motor.js` | Motor de cálculo. Funciona también en Node. Usa `../muros/assets/motor.js` para el talud de la Guía |
| `tests/` | Validación |

## Uso del motor

```js
const Z = require('./assets/motor.js');

const d = {norma: 'cte', B: 2, L: 2.5, h: 0.6, D: 1.5, N: 1100, MB: 90, HB: 60, agua: 4,
  capas: [{nombre: 'Arena', gamma: 18.5, gamma_sat: 20, c: 0, phi: 33, E: 30, nu: 0.3},
          {nombre: 'Arcilla', techo: 4, gamma: 19, gamma_sat: 20, c: 10, phi: 25, su: 80, E: 15}]};
const r = Z.comprobar(d);           // q_adm, manda, F, v, s (asientos), presiones, mecanismos…
Z.cargaAdmisible(d);                // kN
Z.anchoNecesario(d);                // m, con la misma relación L/B
Z.abaco(d, {de: 0.5, a: 4});        // presión admisible según el ancho

Z.comprobar({norma: 'guia', corrida: true, L: 12, B: 1.2, h: 0.5, D: 1, N: 170, capas: [{gamma: 18, phi: 30, E: 22}]});
```

kN, m, kPa y grados; `E` en MPa y asientos en mm. En la corrida, las cargas van por metro y `L` es el largo del muro (`null`, muy largo). Las cargas llegan sin mayorar a la cara superior de la zapata.

## En qué se diferencian las dos normas

| | CTE DB-SE-C | Guía |
|---|---|---|
| N<sub>γ</sub> | 1,5 (N<sub>q</sub> − 1) tg φ | 2 (N<sub>q</sub> − 1) tg φ |
| Forma s<sub>q</sub> y s<sub>c</sub> | 1 + 1,5 tg φ B\*/L\* · 1 + 0,2 B\*/L\* | 1 + (N<sub>q</sub>/N<sub>c</sub>) B\*/L\*, los dos |
| Carga inclinada | No se cuenta si H < 0,1 V | Siempre |
| Peso con agua a h<sub>w</sub> bajo la base | γ′ + (h<sub>w</sub>/B\*)(γ − γ′) | γ′ + 0,6 (h<sub>w</sub>/B\*)(γ − γ′) |
| Talud | Factores del anejo F, sin distancia al borde | Figura 4.7, con distancia al borde |
| Sin drenaje | El coeficiente solo divide la cohesión | Divide todo |
| Hundimiento, coeficiente | 3 · 2 | 3 · 2,6 · 2,2 |
| Deslizamiento, coeficiente y rozamiento | 1,5 · 1,1 con tg(¾ φ), sin cohesión | 1,5 · 1,3 · 1,1 con 0,8 tg φ y cohesión |
| Vuelco | 2 · 1,33 (0,9 frente a 1,8 o 1,2) | Rígido, 2 · 1,8 · 1,5; plástico, 1,5 · 1,3 · 1,1 |

## Hipótesis que conviene tener presentes

- **Presión admisible.** La menor de la de hundimiento y la que da el asiento admisible. Efectiva y total sobre el área eficaz, no neta.
- **Carga admisible.** Con momentos o fuerzas horizontales, todas las cargas crecen a la vez.
- **Resistencia de las tierras sobre la base** (factores d). Apagada por defecto. En el CTE hacen falta 2 m de profundidad; junto a un talud no se cuenta.
- **Factor d<sub>c</sub> de la Guía.** Se usa 1 + 2 (N<sub>q</sub>/N<sub>c</sub>)(1 − sen φ)² arctg(D/B\*). El texto extraído del PDF llega dañado en esa línea, y conviene cotejarla con el original.
- **Varias capas.** Cada capa que empiece a menos de 1,5 B\* bajo la base se comprueba con una zapata ficticia en su techo, con reparto 2V:1H y la misma inclinación de la carga. Es un criterio habitual, no de las normas.
- **Asiento.** Steinbrenner por capas, con la presión neta efectiva sobre el área eficaz. La zapata rígida asienta como la flexible en el punto característico (0,37 B y 0,37 L).
- **Profundidad que asienta.** Donde el aumento de tensión baja al menor de dos valores: el 10 % de la presión neta o el 5 % de la tensión efectiva previa (CTE, 4.4). En zapatas corridas sale bastante profunda y el asiento, algo alto. `criterio: 'diez'` usa solo el 10 %.
- **Agua sobre la base.** Subpresión uniforme en toda la zapata.
- **Tierras sobre la zapata.** Se pesan en toda la planta, sin descontar el pilar o el muro.
- **Deslizamiento.** Sin empuje pasivo.
- **No incluye** consolidación ni fluencia, zapatas en roca, cálculo directo con el SPT, zapatas circulares, de medianera, combinadas o con la base inclinada, zapatas vecinas, armado, sismo ni estabilidad global.

## Validación

```bash
node --test calculos_aplicacion/zapatas/tests/*.test.cjs      # desde la raíz del repositorio
```

| Caso, con el CTE | Publicado | Este motor |
|---|---|---|
| UPCT [1], 29, con drenaje: hundimiento y admisible (kPa) | 2.387 · 795,7 | 2.387 · 795,6 |
| UPCT [1], 29, sin drenaje: hundimiento y admisible | 403,7 · 157,0 | 403,8 · 157,0 |
| UPCT [1], 30, corrida: hundimiento | 638,0 | 638,0 |
| UPCT [1], 31, cuadradas de 2, 3,6 y 4 m: hundimiento | 200,4 · 360,8 · 400,9 | 200,5 · 360,8 · 400,9 |
| UPCT [1], 32, carga inclinada: hundimiento | 1.123,6 | 1.123,6 |
| País Vasco [2], 3, losa y zapata: admisible | 545,7 · 134,6 | 545,6 · 134,6 |
| País Vasco [2], 2 y 5, sin drenaje: admisible neta | 61,7 · 50,1 | 61,7 · 50,2 |
| País Vasco [2], 2, asiento en el centro (mm) | 25,2 | 25,1 |
| Sevilla [3], corrida de un muro: hundimiento y coeficiente | 353,0 · 6,14 | 353,0 · 6,14 |

- **De la Guía no se ha encontrado ningún caso publicado.** Se comprueba con los factores de carga de su tabla 4.6 y con la app de [muros](../muros/), que da lo mismo en 2.000 casos al azar con talud, agua e inclinación.
- **Asientos.** Se comparan con la integración directa de las deformaciones de Boussinesq bajo el centro, en tres capas, y con la fórmula de zapata rígida de la Guía, de la que se apartan menos de un 8 %.
- **Asiento del ejercicio 5 del País Vasco**, arcilla de 10 m sobre roca: allí 24,9 mm y aquí 26,3 mm.
- También se comprueban el equilibrio de las presiones con doble excentricidad y que la carga y el ancho buscados sean los justos.

Al cambiar un archivo `.css` o `.js`, sube su `?v=` en `index.html`.

[1] Navarro Carrasco, S. (2022). [Colección de ejercicios de Geotecnia y cimentaciones](https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5). UPCT. [2] [Universidad del País Vasco, tema 7](https://ocw.ehu.eus/file.php/84/tema-7/ejercicios-tema-7.pdf). [3] [Universidad de Sevilla](https://area.us.es/ingterreno/ingterreno/descargas/PDF/P2_4_08_01.pdf). Normas: [CTE DB-SE-C, anejo F](https://normatia.com/es/normativa/cte-db-se/c-2019/anejo-f-modelos-de-referencia-para-el-calculo-de-cimentaciones-y-elementos-de-contencion/) y [Guía de cimentaciones](https://cdn.transportes.gob.es/portal-web-transportes/carreteras/normativa_tecnica/08_geologia_geotecnia/0710401.pdf).
