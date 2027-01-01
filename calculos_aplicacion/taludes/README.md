# Estabilidad de taludes

> **App académica en desarrollo. No debe usarse en cálculos profesionales.**

Coeficiente de seguridad de un talud por equilibrio límite, con superficies circulares y rebanadas, por cinco métodos: Fellenius, Bishop simplificado, Janbu simplificado, Spencer y Morgenstern-Price.

**Aplicación web:** <https://me1lopig.github.io/calculos_aplicacion/taludes/>. Calcula en el navegador, sin instalar nada y sin enviar datos.

| Archivo | Contenido |
|---|---|
| `index.html`, `assets/app.js`, `assets/taludes.css` | Aplicación web |
| `assets/motor.js` | Motor de cálculo, sin dependencias. Funciona también en Node |
| `tests/` | Validación |

Los convenios y los criterios para admitir un círculo están tomados de [xslope](https://xslope.org), de Norman L. Jones (licencia Apache 2.0). El código es propio; xslope se usa para comprobarlo.

## Uso del motor

```js
const T = require('./assets/motor.js');

const m = T.crearModelo({
  terreno: [[0, 10], [20, 10], [42, 21], [70, 21]],
  capas: [{nombre: 'Arcilla arenosa', gamma: 19.5, gamma_sat: 20.5, c: 14, phi: 26},
          {nombre: 'Arcilla margosa', gamma: 20.5, gamma_sat: 21.5, c: 35, phi: 28, techo: [[0, 5], [70, 8]]}],
  agua: [[0, 10], [20, 10], [42, 15.5], [70, 17]], fondo: 0
});
const r = T.buscar(m, 'bishop');                       // F, circulo [xc, yc, R], rebanadas, N…
T.evalua(m, r.circulo, 'spencer').F;                   // el mismo círculo con otro método
```

Una capa puede llevar `envolvente: sigma => [c, tangente]` en lugar de `c` y `phi`, para una resistencia que no sea una recta. Lo usa la app de [taludes en roca](../taludes_roca/) con el criterio de Hoek-Brown.

kN, m, kPa y grados, por metro de ancho. Las líneas son puntos `[x, y]` con x creciente.

## Hipótesis que conviene tener presentes

- **Capas.** Cada una llega desde su techo hasta el techo que tenga debajo. La primera empieza en el terreno.
- **Agua.** Hidrostática bajo la línea freática, o rᵤ por capa. Por encima del terreno, agua libre que pesa y empuja. No calcula filtraciones.
- **Sismo.** kₕ hacia fuera del talud y kᵥ en el sentido peor.
- **Grieta.** El círculo acaba en su fondo; el agua de la grieta empuja con ½ γw h².
- **Círculos descartados.** m_α < 0,05, más de la mitad de las bases en tracción, menos del espesor mínimo (5 % de la altura si no se indica) o con el arco por debajo de la base del modelo. Solo cuenta el arco que corta el terreno, no el círculo entero.
- **Varias soluciones en Spencer y Morgenstern-Price.** Se toma la que menos tracción exige entre rebanadas, y se rechaza si la hay en el pie.
- **φ = 0.** Si las fuerzas no cierran, se da el coeficiente por momentos (`soloMomentos`). xslope descarta esos círculos, y su mínimo puede ser más alto.
- **Taludes muy inclinados con cohesión.** Spencer y Morgenstern-Price pueden no tener solución en el círculo crítico. La aplicación lo compara con Bishop y no da ese resultado por bueno.
- **No incluye** superficies no circulares, anclajes, bulones, desembalse rápido, filtraciones ni cálculo probabilista.

## Búsqueda del círculo crítico

1. Círculos por parejas de puntos del terreno, con nueve flechas cada una.
2. Círculos tangentes a la base del modelo y a las cotas de los techos de capa. Sin ellos se pierde el mínimo cuando se apoya en una capa más resistente.
3. Los mejores de las dos familias se afinan por patrón, con 20 rebanadas, y se recalculan con todas.

## Validación

```bash
node --test calculos_aplicacion/taludes/tests/*.test.cjs      # desde la raíz del repositorio
```

- **xslope 1.2.2, círculo dado:** 24 modelos y cinco métodos, con diferencias menores del 0,2 %.
- **xslope 1.2.2, búsqueda:** mínimo igual o menor que el que declara su documentación, con un margen del 0,55 %.
- **Soluciones exactas:** número de estabilidad de Taylor, arco con φ = 0, arena seca (tg φ / tg β), talud sumergido, equilibrio de cada rebanada y simetría.

| Caso | Método | Publicado | Este motor |
|---|---|---|---|
| Fredlund y Krahn (1977), seco | Bishop · Spencer | 2,080 · 2,073 | 2,076 · 2,073 |
| Fredlund y Krahn (1977), rᵤ = 0,25 | Bishop · Spencer | 1,766 · 1,761 | 1,760 · 1,758 |
| Fredlund y Krahn (1977), freático | Bishop · Spencer | 1,834 · 1,830 | 1,830 · 1,828 |
| ACADS 1(a), Giam y Donald (1989) | Bishop | 1,00 | 0,985 |
| ACADS 1(c), tres capas | Bishop · Spencer | 1,39 | 1,403 · 1,372 |
| ACADS 1(d), con sismo | Bishop · Spencer | 1,00 | 1,013 · 0,989 |
| Arai y Tagyo (1985), ejemplo 1 | Bishop | 1,451 | 1,404 |
| Yamagami y Ueta (1988) | Fellenius · Bishop | 1,282 · 1,348 | 1,276 · 1,343 |

Los valores publicados se han tomado de la [documentación de xslope](https://github.com/njones61/xslope/blob/main/docs/verification/rocscience.md), no de los artículos originales.

`tests/referencia.json` se genera con `tests/gen_referencia.py`, que necesita xslope y una copia de su repositorio. No se ejecuta en GitHub. Al cambiar un archivo `.css` o `.js`, sube su `?v=` en `index.html`.

## Licencia

[MIT](../LICENSE), © Germán López Pineda. Las fuentes Fira Sans de `../assets/fonts/` llevan la suya, SIL Open Font License.
