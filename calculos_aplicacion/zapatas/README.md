# Zapatas: carga admisible

> **App académica en desarrollo. No debe usarse en cálculos profesionales.**

Zapatas aisladas B×L y corridas de muro: presión y carga admisibles por hundimiento y por asiento, deslizamiento, vuelco, presiones en la base y ancho necesario. Con tres normas, para comparar: **CTE DB-SE-C**, ***Guía de cimentaciones en obras de carretera*** (Ministerio de Fomento, 3.ª edición, 2009) y **Eurocódigo 7** (UNE-EN 1997-1, con su anejo nacional).

> **La Guía está retirada** para proyectar en la Red de Carreteras del Estado, donde se aplica el Eurocódigo 7. Aquí sirve solo para comparar y aprender.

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

// Eurocódigo 7. qN y qH: % variable de la vertical y de momentos y horizontales
Z.comprobar({norma: 'ec7', situacion: 'edificacion', B: 2, L: 2.5, h: 0.6, D: 1.5, N: 1100, MB: 90, HB: 60, qN: 30, qH: 30, capas: [{gamma: 18.5, phi: 33, E: 30}]}).combinaciones;   // V, H, Rd, F…
```

kN, m, kPa y grados; `E` en MPa y asientos en mm. En la corrida, las cargas van por metro y `L` es el largo del muro (`null`, muy largo). Las cargas llegan sin mayorar a la cara superior de la zapata.

## Método de cálculo del hundimiento

### 1. Zapata equivalente

Con momentos, la zapata se sustituye por otra centrada bajo la carga vertical total $`V`$, que incluye el peso de la zapata y de las tierras y descuenta la subpresión:

```math
e_B = \frac{M_B + H_B\,h}{V} \qquad B^* = B - 2e_B \qquad L^* = L - 2e_L \qquad p = \frac{V}{B^*\,L^*}
```

En las fórmulas, $`B^*`$ es siempre el lado menor. En la zapata corrida, $`p = V/B^*`$ por metro de muro.

### 2. Presión de hundimiento

Fórmula polinómica de Brinch Hansen, con un término de tierras a los lados, uno de cohesión y uno de peso del terreno:

```math
q_h = q_0\,N_q\,s_q\,i_q\,d_q\,t_q \;+\; c\,N_c\,s_c\,i_c\,d_c\,t_c \;+\; \tfrac{1}{2}\,\gamma\,B^*\,N_\gamma\,s_\gamma\,i_\gamma\,t_\gamma
```

- **Con drenaje:** $`c = c'`$, $`\varphi = \varphi'`$ y $`q_0`$ es la tensión vertical **efectiva** al nivel de la base.
- **Sin drenaje**, si se da $`s_u`$: $`c = s_u`$, $`\varphi = 0`$ y $`q_0`$ es la tensión vertical **total**. Entonces $`N_q = 1`$, $`N_c = \pi + 2`$ y $`N_\gamma = 0`$.

```math
N_q = \frac{1+\mathrm{sen}\,\varphi}{1-\mathrm{sen}\,\varphi}\,e^{\pi\,\mathrm{tg}\,\varphi} \qquad N_c = \frac{N_q-1}{\mathrm{tg}\,\varphi}
```

Los demás factores dependen de la norma:

| | CTE DB-SE-C, anejo F | Guía, apartado 4.5.5 |
|---|---|---|
| Capacidad de carga | $`N_\gamma = 1{,}5\,(N_q-1)\,\mathrm{tg}\,\varphi`$ | $`N_\gamma = 2\,(N_q-1)\,\mathrm{tg}\,\varphi`$ |
| Forma, tierras | $`s_q = 1 + 1{,}5\,\mathrm{tg}\,\varphi\,B^*/L^*`$ | $`s_q = 1 + (N_q/N_c)\,B^*/L^*`$ |
| Forma, cohesión | $`s_c = 1 + 0{,}2\,B^*/L^*`$ | $`s_c = s_q`$ |
| Forma, peso | $`s_\gamma = 1 - 0{,}3\,B^*/L^*`$ | igual |
| Profundidad, tierras | $`d_q = 1 + 2\,\frac{N_q}{N_c}(1-\mathrm{sen}\,\varphi)^2 \,\mathrm{arctg}\,\frac{D}{B^*}`$ | $`d_q = 1 + 2\,\mathrm{tg}\,\varphi\,(1-\mathrm{sen}\,\varphi)^2 \,\mathrm{arctg}\,\frac{D}{B^*}`$ |
| Profundidad, cohesión | $`d_c = 1 + 0{,}34\,\mathrm{arctg}\,\frac{D}{B^*}`$ | $`d_c = 1 + 2\,\frac{N_q}{N_c}(1-\mathrm{sen}\,\varphi)^2 \,\mathrm{arctg}\,\frac{D}{B^*}`$ |
| Talud $`\beta`$ | $`t_q = t_\gamma = 1-\mathrm{sen}\,2\beta`$, $`t_c = e^{-2\beta\,\mathrm{tg}\,\varphi}`$, si $`\beta > 5°`$ | $`t_q = t_\gamma = (1-0{,}5\,\mathrm{tg}\,\psi)^5`$, $`t_c = \frac{t_q N_q-1}{N_q-1}`$ |
| Talud, sin drenaje | se resta $`2\,\beta\,s_u`$ | $`t_c = 1-0{,}4\,\psi`$ |
| Peso $`\gamma`$ con el agua a $`h_w`$ bajo la base | $`\gamma' + \frac{h_w}{B^*}(\gamma-\gamma')`$, hasta $`\gamma`$ | $`\gamma' + 0{,}6\,\frac{h_w}{B^*}(\gamma-\gamma')`$, hasta $`\gamma`$ |

Los ángulos de los factores de profundidad y de talud van en radianes, y $`D/B^*`$ no pasa de 2. Los factores de profundidad valen 1 si no se activa la resistencia de las tierras. En la Guía, $`\psi`$ y $`q_0`$ junto a un talud salen de la construcción de la figura 4.7, que usa la distancia al borde.

**Carga inclinada**, con $`\mathrm{tg}\,\delta_B = H_B/V`$ y $`\mathrm{tg}\,\delta_L = H_L/V`$. Es igual en las dos normas, pero en el CTE no se cuenta si $`H < 0{,}1\,V`$:

```math
i_q = (1-0{,}7\,\mathrm{tg}\,\delta_B)^3(1-\mathrm{tg}\,\delta_L) \qquad i_\gamma = (1-\mathrm{tg}\,\delta_B)^3(1-\mathrm{tg}\,\delta_L) \qquad i_c = \frac{i_q N_q - 1}{N_q-1}
```

Sin drenaje:

```math
i_c = \frac{1}{2}\left(1+\sqrt{1-\frac{H}{B^*L^*\,s_u}}\right)
```

### Eurocódigo 7

Enfoque de proyecto 2, el del anejo nacional: se mayoran las acciones desde el principio, no se minora el terreno y la resistencia se divide por un coeficiente.

| Coeficiente | Edificación | Otras obras | Recomendado en Europa |
|---|---|---|---|
| Hundimiento $`\gamma_{R;v}`$ | 2,15 | 1,85 | 1,4 |
| Deslizamiento $`\gamma_{R;h}`$ | 1,10 | 1,10 | 1,1 |

- **Acciones:** 1,35 las permanentes y 1,5 las variables; las favorables, 1 y 0. El agua, sin mayorar. Se prueban dos combinaciones, con la vertical como desfavorable y como favorable, y siempre con momentos y horizontales mayorados.
- **Resistencia, anejo D:** $`N_\gamma = 2(N_q-1)\,\mathrm{tg}\,\varphi`$, $`s_q = 1 + \mathrm{sen}\,\varphi\,B^*/L^*`$, $`s_\gamma = 1 - 0{,}3\,B^*/L^*`$, $`s_c = \frac{s_q N_q - 1}{N_q-1}`$; sin drenaje, $`s_c = 1 + 0{,}2\,B^*/L^*`$.
- **Inclinación:** $`i_q = \left[1 - \frac{H}{V + A^* c'\,\mathrm{cotg}\,\varphi}\right]^m`$, $`i_\gamma`$ con $`m+1`$ e $`i_c = i_q - \frac{1-i_q}{N_c\,\mathrm{tg}\,\varphi}`$. El exponente va de $`m_B = \frac{2+B^*/L^*}{1+B^*/L^*}`$ a $`m_L = \frac{2+L^*/B^*}{1+L^*/B^*}`$ según la dirección de la fuerza.
- **De la guía del Ministerio** [4], porque el anejo D no los da: el peso con agua, $`\gamma' + \frac{h_w}{1{,}5\,B^*}(\gamma-\gamma')`$, y los factores de talud.
- **Deslizamiento:** $`0{,}8\,\mathrm{tg}\,\varphi'`$ sin cohesión; sin drenaje, $`A^* s_u`$ y como mucho $`0{,}4\,V`$.
- **Comparación.** La presión admisible se da en valores de servicio: la que, sin mayorar, agota la resistencia de cálculo. El coeficiente global es $`\gamma_{R;v}`$ por el medio de las acciones. En edificación y con un 30 % variable, 2,15 × 1,395 = 3,0, el mismo del CTE.
- **No incluye** situaciones accidentales ni sísmicas, coeficientes ψ ni estabilidad global.

### 3. Presión admisible por hundimiento

```math
q_{adm} = \frac{q_h}{F}
```

En el CTE, sin drenaje, el coeficiente solo divide el término de cohesión: $`q_{adm} = (q_h - q_0)/F + q_0`$. Los valores de $`F`$ están en la tabla de coeficientes exigidos.

### 4. Varias capas

Se comprueba la capa de apoyo y todas las que haya por debajo, hasta la base rígida, a cualquier profundidad. En el techo de cada una, a una profundidad $`z`$ bajo la base, se calcula $`q_{h,z}`$ para una zapata ficticia de $`(B^*+z)\times(L^*+z)`$, y se pasa a la base de la real:

```math
q_h = \sigma_0(D) + \bigl[q_{h,z} - \sigma_0(D+z)\bigr]\,\frac{(B^*+z)(L^*+z)}{B^*\,L^*}
```

$`\sigma_0`$ es la tensión vertical previa del terreno, efectiva o total según el caso. Manda la capa con menor presión admisible. Es un criterio habitual de reparto 2V:1H, no una fórmula de las normas.

## Método de cálculo de los asientos

Asiento **elástico**, por capas, con la solución de Steinbrenner. Es el mismo cálculo para las dos normas.

### 1. Presión que asienta

La **neta**: la que transmite la zapata sobre el área eficaz menos la tensión efectiva que ya había en ese plano.

```math
q = p - \sigma'_0(D)
```

### 2. Asiento bajo la esquina de un rectángulo

A una profundidad $`z`$ bajo la esquina de un rectángulo $`b\times l`$, con $`b\le l`$, $`m = z/b`$, $`n = l/b`$ y $`t=\sqrt{1+m^2+n^2}`$:

```math
s(z) = \frac{q\,b}{2E}\left[(1-\nu^2)\,\varphi_1 - (1-\nu-2\nu^2)\,\varphi_2\right]
```

```math
\varphi_1 = \frac{1}{\pi}\left[\ln\frac{t+n}{t-n} + n\,\ln\frac{t+1}{t-1}\right] \qquad \varphi_2 = \frac{m}{\pi}\,\mathrm{arctg}\,\frac{n}{m\,t}
```

### 3. Suma por capas y por rectángulos

Cada capa se acorta la diferencia entre su techo $`z_1`$ y su base $`z_2`$, con su propio $`E`$ y $`\nu`$. El asiento de un punto suma los cuatro rectángulos que tienen en él una esquina común:

```math
s = \sum_{capas}\;\sum_{j=1}^{4}\left[s_j(z_1) - s_j(z_2)\right]
```

| Punto | Situación respecto al centro | Qué representa |
|---|---|---|
| Centro | 0 y 0 | Máximo de la zapata flexible |
| Esquina | $`B^*/2`$ y $`L^*/2`$ | Mínimo de la zapata flexible |
| Característico | $`0{,}37\,B^*`$ y $`0{,}37\,L^*`$ | **Zapata rígida**: ahí la flexible asienta lo mismo que ella |

Por defecto se compara el de la zapata rígida con el admisible. En la corrida, los puntos se toman en la sección central, y sin largo dado se usa $`L = 200\,B^*`$.

### 4. Profundidad que se cuenta

Hasta donde el aumento de tensión bajo el centro, $`\Delta\sigma_z`$, baja al menor de dos valores (CTE, 4.4), o hasta la base rígida si está antes:

```math
\Delta\sigma_z = \min\left(0{,}10\,q,\;\; 0{,}05\,\sigma'_0\right)
```

$`\Delta\sigma_z`$ es el de Boussinesq bajo una carga rectangular: cuatro veces el de la esquina de un rectángulo $`b\times l = B^*/2\times L^*/2`$.

```math
\Delta\sigma_{esq} = \frac{q}{2\pi}\left[\,\mathrm{arctg}\,\frac{b\,l}{z\,R} + \frac{b\,l\,z}{R}\left(\frac{1}{b^2+z^2}+\frac{1}{l^2+z^2}\right)\right] \qquad R=\sqrt{b^2+l^2+z^2}
```

### 5. Presión admisible por asiento

Se busca por tanteo la presión neta $`q`$ que da justo el asiento admisible, y se le suma $`\sigma'_0(D)`$. La profundidad que se cuenta se recalcula en cada paso.

El método vale para arenas y arcillas sobreconsolidadas, con el módulo $`E`$ y el $`\nu`$ drenados. No calcula la consolidación de arcillas blandas ni la fluencia.

## Coeficientes exigidos y otras diferencias

| | CTE DB-SE-C: persistente · extraordinaria | Guía: casi permanente · característica · accidental |
|---|---|---|
| Hundimiento | 3 · 2 | 3 · 2,6 · 2,2 |
| Deslizamiento | 1,5 · 1,1 con tg(¾ φ), sin cohesión | 1,5 · 1,3 · 1,1 con 0,8 tg φ y cohesión |
| Vuelco | 2 · 1,33 (0,9 frente a 1,8 o 1,2) | Rígido, 2 · 1,8 · 1,5; plástico, 1,5 · 1,3 · 1,1 |

## Hipótesis que conviene tener presentes

- **Presión admisible.** La menor de la de hundimiento y la que da el asiento admisible. Efectiva y total sobre el área eficaz, no neta.
- **Carga admisible.** Con momentos o fuerzas horizontales, todas las cargas crecen a la vez.
- **Resistencia de las tierras sobre la base** (factores d). Apagada por defecto. En el CTE hacen falta 2 m de profundidad; junto a un talud no se cuenta.
- **Factor d<sub>c</sub> de la Guía.** Es el de la tabla de factores. El texto extraído del PDF llega dañado en esa línea, y conviene cotejarla con el original.
- **Varias capas.** En la zapata ficticia se mantiene la inclinación de la carga de la base.
- **Profundidad que asienta.** Con el criterio del CTE, en zapatas corridas sale bastante profunda y el asiento, algo alto. `criterio: 'diez'` usa solo el 10 %.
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
| UPCT [1], 31, cuadradas de 2, 3,6 y 4 m: hundimiento | 200,4 · 360,8 · 400,9 | 200,4 · 360,8 · 400,9 |
| UPCT [1], 32, carga inclinada: hundimiento | 1.123,6 | 1.123,7 |
| País Vasco [2], 3, losa y zapata: admisible | 545,7 · 134,6 | 545,6 · 134,6 |
| País Vasco [2], 2 y 5, sin drenaje: admisible neta | 61,7 · 50,1 | 61,7 · 50,2 |
| País Vasco [2], 2, asiento en el centro (mm) | 25,2 | 25,1 |
| Sevilla [3], corrida de un muro: hundimiento y coeficiente | 353,0 · 6,14 | 353,0 · 6,14 |

| Eurocódigo 7, pila en arena | Publicado [4] | Este motor |
|---|---|---|
| Ejemplo 4, resistencia de cálculo, combinaciones 1a y 1b (kN) | 32.600 · 32.577 | 32.643 · 32.660 |
| 2a y 2b | 9.857 · 11.451 | 9.892 · 11.461 |
| 3a y 3b | 15.688 · 10.329 | 15.746 · 10.354 |
| 4a y 4b | 29.652 · 27.166 | 29.705 · 27.275 |
| Orr (2008), sin drenaje, valores europeos: acción y resistencia | 2.178,9 · 2.203,6 | 2.178,9 · 2.203,6 |

- **Ejemplo 4.** Se compara la resistencia con las acciones y el área eficaz publicadas, no la comprobación entera: la guía no detalla el reparto de las cargas.
- **De la Guía no se ha encontrado ningún caso publicado.** Se comprueba con los factores de carga de su tabla 4.6 y con la app de [muros](../muros/), que da lo mismo en 2.000 casos al azar con talud, agua e inclinación.
- **Asientos.** Se comparan con la integración directa de las deformaciones de Boussinesq bajo el centro, en tres capas, y con la fórmula de zapata rígida de la Guía, de la que se apartan menos de un 8 %.
- **Asiento del ejercicio 5 del País Vasco**, arcilla de 10 m sobre roca: allí 24,9 mm y aquí 26,3 mm.
- También se comprueban el equilibrio de las presiones con doble excentricidad y que la carga y el ancho buscados sean los justos.

Al cambiar un archivo `.css` o `.js`, sube su `?v=` en `index.html`.

[1] Navarro Carrasco, S. (2022). [Colección de ejercicios de Geotecnia y cimentaciones](https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5). UPCT. [2] [Universidad del País Vasco, tema 7](https://ocw.ehu.eus/file.php/84/tema-7/ejercicios-tema-7.pdf). [3] [Universidad de Sevilla](https://area.us.es/ingterreno/ingterreno/descargas/PDF/P2_4_08_01.pdf). [4] Ministerio de Transportes: [anejo nacional](https://cdn.mitma.gob.es/portal-web-drupal/carreteras/normativa/AN_UNE-EN%201997-1.pdf), [guía de cimentaciones superficiales con Eurocódigo 7](https://cdn.transportes.gob.es/portal-web-transportes/carreteras/normativa_tecnica/21_eurocodigos/guia_cimentaciones_con_ec7._cimentaciones_superficiales.pdf) y [ejemplos](https://cdn.mitma.gob.es/portal-web-drupal/carreteras/normativa/21_3/guia_cimentaciones_con_eurocodigo_7._ejemplos_cimentaciones_superficiales.pdf). Normas: [CTE DB-SE-C, anejo F](https://normatia.com/es/normativa/cte-db-se/c-2019/anejo-f-modelos-de-referencia-para-el-calculo-de-cimentaciones-y-elementos-de-contencion/) y [Guía de cimentaciones](https://cdn.transportes.gob.es/portal-web-transportes/carreteras/normativa_tecnica/08_geologia_geotecnia/0710401.pdf).

## Licencia

[MIT](../LICENSE), © Germán López Pineda. Las fuentes Fira Sans de `../assets/fonts/` llevan la suya, SIL Open Font License.
