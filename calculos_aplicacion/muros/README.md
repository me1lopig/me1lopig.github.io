# Comprobación de muros

> **App académica en desarrollo. No debe usarse en cálculos profesionales.**

Deslizamiento, vuelco, hundimiento y estabilidad global de muros de contención de hormigón, de gravedad o en ménsula, con el **Eurocódigo 7** y su anejo nacional o con la *Guía de cimentaciones en obras de carretera* (Ministerio de Fomento, 3.ª edición, 2009). Da también los esfuerzos característicos para armar.

> **La Guía está retirada.** El propio Ministerio avisa de que ya no es de obligado cumplimiento: la Orden Circular 1/2019 obliga a proyectar con Eurocódigos los muros de la Red de Carreteras del Estado, y las verificaciones de los capítulos 4, 5 y 6, con coeficientes globales, no deben aplicarse allí. Aquí sirve solo para aprender. La app permite comparar las dos normas.

**Aplicación web:** <https://me1lopig.github.io/calculos_aplicacion/muros/>. Calcula en el navegador, sin instalar nada y sin enviar datos.

| Archivo | Contenido |
|---|---|
| `index.html`, `assets/` | Aplicación web. `assets/motor.js` es el mismo cálculo en JavaScript y `assets/app.js`, la interfaz |
| `assets/global.js` | Estabilidad global, solo en JavaScript. Usa `../taludes/assets/motor.js` |
| `muros.py` | Motor de cálculo. Solo usa la biblioteca estándar de Python |
| `tests/` | Validación |

## Uso en Python

```python
from muros import Acciones, Cimiento, Muro, Relleno, comprobar, informe

muro = Muro(altura=5.4, coronacion=0.35, base=0.55, canto=0.6, puntera=1.0, talon=2.3)
relleno = [Relleno("Relleno", techo=0, gamma=19, gamma_sat=21, phi=32)]
cimiento = Cimiento(gamma=19.5, gamma_sat=21, phi=34, D=0.8)
r = comprobar(muro, relleno, cimiento, Acciones(sobrecarga=10, agua_fallo=4))

print(informe(r))
print(r.cumple, r.critica("deslizamiento").nombre)
print(r.combinaciones[0].esfuerzos["alzado"]["M"])      # kNm/m
```

Con el Eurocódigo 7: `comprobar(muro, relleno, cimiento, Acciones(...), norma="ec7", obra="otras")`; `obra` es `"otras"` (carreteras) o `"edificacion"`.

kN, m, kPa y grados, por metro de muro. Profundidades desde la coronación. `x` crece desde la arista de la puntera hacia el trasdós.

## Qué se comprueba

| Combinación | Acciones | Deslizamiento | Vuelco rígido | Vuelco plástico | Hundimiento | Global |
|---|---|---|---|---|---|---|
| Casi permanente | G + ψ₂ Q | 1,50 | 2,00 | 1,50 | 3,00 | 1,50 |
| Característica | G + Q | 1,30 | 1,80 | 1,30 | 2,60 | 1,30 |
| Corto plazo, si se da `su` | G + ψ₂ Q, sin drenaje | 1,30 | 1,80 | 1,30 | 2,60 | 1,30 |
| Accidental: fallo del drenaje | G + ψ₁ Q + agua | 1,10 | 1,50 | 1,10 | 2,20 | 1,10 |
| Accidental: sismo | G + ψ₂ Q + sismo | 1,10 | 1,50 | 1,10 | 2,20 | 1,10 |

Son los coeficientes de la tabla 6.9. Con `exigidos="reducidos"` se usan los de la 6.10, solo para obras provisionales o auxiliares, sin riesgo para las personas y con poca importancia económica.

## Eurocódigo 7

Enfoque de proyecto 2, el del anejo nacional [2]: se mayoran las acciones desde el principio y la resistencia se divide por un coeficiente. Resistencia entre acción, las dos de cálculo, ha de ser 1 o más.

| Acción | Vertical desfavorable | Vertical favorable | Accidental |
|---|---|---|---|
| Pesos del muro y de las tierras | 1,35 | 1 | 1 |
| Empuje del terreno y del agua, horizontal | 1,35 | 1,35 | 1 |
| Empuje del terreno y del agua, vertical | 1,35 | 1 | 1 |
| Lo que añade la sobrecarga al empuje, horizontal y vertical | 1,5 | 1,5 y 0 | 1 |
| Sobrecarga sobre el talón | 1,5, si está | 0 | 1, si está |
| Subpresión | 1 | 1,35 | 1 |

| Resistencia | Carreteras y otras obras | Edificación |
|---|---|---|
| Hundimiento, anejo D | 1,85 | 2,15 |
| Deslizamiento | 1,10 | 1,10 |
| Pasivo, si se cuenta | 2 | 2 |
| Estabilidad global, enfoque 3: persistente · accidental | 1,5 · 1,15 | 1,8 · 1,3 |

- **Cada fuerza, como más perjudica.** Es más prudente que tratar el empuje como una sola acción: el agua y la componente vertical llevan coeficientes distintos según la combinación.
- **Enfoque 2, no 2\*.** La excentricidad y la inclinación salen de las acciones mayoradas, como en la guía del Ministerio. Con el 2\*, que mayora al final, el hundimiento sale bastante más holgado.
- **Deslizamiento.** 0,8·tg φ sin cohesión, aunque se dé `c_contacto`. Sin drenaje, `su` por el ancho equivalente y como mucho 0,4 veces la vertical.
- **Sin drenaje,** el hundimiento va en tensiones totales: no se descuenta la subpresión.
- **Peso con agua y talud delante:** los de la guía del Ministerio con Eurocódigo 7, porque el anejo D no los da.
- **Vuelco.** No se comprueba aparte; se avisa si la excentricidad pasa de un tercio del ancho.
- **Estabilidad global.** Sobrecarga por 1,3 y terreno minorado, que es lo mismo que exigir ese coeficiente.
- **Sismo.** Solo orientativo: no se aplica el Eurocódigo 8-5.
- **Esfuerzos.** Siguen sin mayorar.

## Estabilidad global

Bishop simplificado, como admite el apartado 4.4 de la Guía, con el [motor de taludes](../taludes/). El perfil se monta solo con los datos del muro, para cada combinación:

- **Círculos.** Solo los que dejan dentro todas las esquinas de la zapata y del tacón. No cortan el hormigón, que cuenta por su peso y no por su resistencia.
- **Búsqueda.** Tres familias: libres, apoyados en una esquina de la zapata y tangentes a una capa o a la base. Los mejores de cada una se afinan por tanteo.
- **Agua.** Horizontal en el trasdós y, bajo la zapata, en línea recta hasta el lado de la puntera, igual que la subpresión. No sube por encima del terreno de delante.
- **Sobrecarga.** Solo detrás del muro y también encima del talón, y se da el peor caso.
- **Sismo.** `kh` y `kv` en toda la masa que desliza, sin inercia de la sobrecarga.
- **Corto plazo.** Con `su` en el terreno de apoyo y en las capas profundas que la tengan. El relleno sigue con drenaje.
- **Contraste.** Se da también Morgenstern-Price en el mismo círculo.

```js
const P = require('./assets/motor.js'), G = require('./assets/global.js');
const r = P.comprobar(datos);
G.comprobar(r, r.combinaciones[0], {capas: [{nombre: 'Arcilla', prof: 2, gamma: 19, gamma_sat: 20, phi: 25, c: 6}], fondo: 12, baja: 8, sube: 5}, 'normales');
// F, exigido, cumple, circulo [xc, yc, R], mp, rebanadas…
```

`capas` son las que hay por debajo del terreno de apoyo y `prof` y `fondo`, profundidades bajo la zapata. `baja` y `sube` son los desniveles de los taludes de delante y del trasdós; si faltan, dos veces la altura del muro. Todo es opcional.

**No se buscan** superficies no circulares, que pueden dar un coeficiente menor con una capa delgada y débil, ni la rotura de los taludes por sí solos. La Guía permite omitir la comprobación en terreno llano (pendiente de hasta el 10 % en unas cinco veces el ancho) y firme; aquí se calcula siempre.

## Hipótesis que conviene tener presentes

- **Plano de empuje.** Con talón, el vertical por su extremo, con el empuje paralelo al terreno. Sin talón, el trasdós, con δ = 2/3 φ. `delta` lo cambia.
- **Capas y cohesión.** La Guía no trata el trasdós estratificado. Aquí la presión de cada capa es K·σ'v − 2c·√K, sin tracciones. Avisa si la cohesión quita más del 20 % del empuje.
- **Sobrecarga.** Por metro cuadrado de superficie del terreno. Con talón se calcula con ella solo detrás y también encima, y se da el peor resultado. `psi1` y `psi2` valen 1 si no se indican, del lado de la seguridad.
- **Agua.** Hidrostática en el trasdós y subpresión lineal, nula en la puntera. No hay filtración ni agua por encima del plano de apoyo en el lado de la puntera.
- **Sismo.** Mononobe-Okabe con el incremento a 0,6 H e inercia del muro y de las tierras sobre el talón. Sin empuje hidrodinámico. Si el talud no es estable con el sismo, se usa el criterio del Eurocódigo 8-5.
- **Vuelco plástico.** La presión de hundimiento para el retranqueo se calcula con el ancho equivalente de la combinación y la carga horizontal multiplicada por el coeficiente exigido a deslizamiento.
- **Tierras sobre la puntera.** No cuentan como peso; sí como sobrecarga `D` en el hundimiento.
- **Inclinación con cohesión.** No se usa la reducción opcional tg δ* de la Guía, que es favorable.
- **No incluye** asientos, armado, compactación, cargas en faja, zapatas inclinadas o suelo reforzado.

## Validación

```bash
python -m pytest calculos_aplicacion/muros/tests              # desde la raíz del repositorio
node --test calculos_aplicacion/muros/tests/*.test.cjs
python calculos_aplicacion/muros/tests/gen_referencia.py      # tras cambiar muros.py
```

Coulomb y Mononobe-Okabe, con una cuña de tanteo; empujes por capas y pesos, con integración numérica; factores de carga, con la tabla 4.6 de la Guía; talud delante, con la definición de la figura 4.7; esfuerzos de la zapata, con el equilibrio del nudo. **Falta contrastar el hundimiento y la estabilidad global con un muro publicado.**

La estabilidad global se compara, en cinco muros y todas sus combinaciones, con un Bishop escrito aparte que integra el material punto a punto (diferencia menor del 0,4 %); con la solución exacta de un corte vertical en arcilla (0,02 % con 200 rebanadas), y con miles de círculos al azar, ninguno por debajo del mínimo encontrado.

| Caso [1] | Magnitud | Publicado | Este motor |
|---|---|---|---|
| 19, Coulomb con sobrecarga | Empuje horizontal y vertical | 40,54 y 23,40 kN/m | 40,54 y 23,40 |
| 20, Mononobe-Okabe | Empuje sin y con sismo | 72,25 y 97,05 kN/m | 72,25 y 97,05 |
| 21, muro completo | Deslizamiento, vuelco | 1,51 · 5,22 | 1,51 · 5,22 |
| | Tensiones en la base | 129,3 y 70,5 kPa | 129,3 y 70,5 |
| | Flector del alzado y del talón | 166,4 y **301,8** kNm/m | 166,4 y **125,7** |
| 18, dos capas con cohesión | Empuje | **121,8** kN/m | **134,1** |

| Eurocódigo 7: muro en T de 6 m, talud de 20° [3] | Publicado | Este motor |
|---|---|---|
| Empuje horizontal y excentricidad, sin mayorar | 202 kN/m y 0,42 m | 202,8 y 0,42 |
| Horizontal de cálculo y resistencia al deslizamiento | 274,6 y 278,4 kN/m | 275,9 y 276,0 |
| Vertical de cálculo, desfavorable | 716,9 kN/m | 717,4 |
| Presión de hundimiento, con las mismas cargas | 351,1 kPa | 350,7 |

El ejemplo usa el enfoque 2\* y 1,4 al hundimiento, y da un margen de 1,07. Aquí, con el enfoque 2 y 1,85, ese muro no cumple. Solo se contrastan los pasos comunes: **falta un muro publicado con el enfoque 2 y los coeficientes españoles**.

Diferencias, por cuentas del libro:

- **21:** en el talón resta la tensión del terreno donde aumenta y toma mal un brazo.
- **18:** al calcular la tensión en la segunda capa usa 19 y no 23,6 kN/m³. Con 19 el motor da 121,8, lo publicado.
- **16:** el empuje coincide, pero cuenta tierras en el canto de la zapata, y el vuelco publicado, 2,54, no es el cociente de sus momentos, 2,74.
- **20:** la fórmula escrita lleva cos² η; el resultado publicado sale con cos η, que es lo correcto.

El motor de JavaScript se compara con el de Python en doce casos. **Si cambias un cálculo, cámbialo en los dos**, salvo la estabilidad global, y regenera la referencia. Al cambiar un archivo `.css` o `.js`, sube su `?v=` en `index.html`.

[1] Navarro Carrasco, S. (2022). [Colección de ejercicios de Geotecnia y cimentaciones](https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5). UPCT. [2] [Anejo nacional AN/UNE-EN 1997-1](https://cdn.mitma.gob.es/portal-web-drupal/carreteras/normativa/AN_UNE-EN%201997-1.pdf). [3] Bond y otros (2013), [Eurocode 7: worked examples, EUR 26227](https://core.ac.uk/download/38632188.pdf), anejo A.4. Guía: [PDF del Ministerio](https://cdn.transportes.gob.es/portal-web-transportes/carreteras/normativa_tecnica/08_geologia_geotecnia/0710401.pdf).

## Licencia

[MIT](../LICENSE), © Germán López Pineda. Las fuentes Fira Sans de `../assets/fonts/` llevan la suya, SIL Open Font License.
