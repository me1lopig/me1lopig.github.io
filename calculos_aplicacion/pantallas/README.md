# Cálculo de pantallas

> **App académica en desarrollo. No debe usarse en cálculos profesionales.**

Esfuerzos, deformada de la pantalla y movimientos del terreno por fases de excavación. No dimensiona el armado.

La pantalla es una viga entre dos terrenos formados por muelles elastoplásticos: el empuje cambia con el movimiento según el balasto horizontal, siempre entre el activo y el pasivo. Cada fase parte de los empujes y movimientos de la anterior.

**Aplicación web:** <https://me1lopig.github.io/calculos_aplicacion/pantallas/>. Calcula en el navegador, sin instalar nada y sin enviar datos.

| Archivo | Contenido |
|---|---|
| `index.html`, `assets/` | Aplicación web. `assets/motor.js` es el mismo cálculo en JavaScript y `assets/app.js`, la interfaz |
| `pantallas.py` | Motor de cálculo, sin gráficos ni interfaz |
| `movimientos.py` | Asientos del trasdós, levantamiento del fondo y movimiento vertical de la pantalla |
| `graficos.py` | Figuras de una fase, de envolventes y de movimientos |
| `ejemplo.py` | Muro de 18 m con un anclaje y un puntal; guarda tres figuras en PNG |
| `tests/` | Validación |

## Uso en Python

```bash
pip install -r requirements.txt
python ejemplo.py
python -m pytest
```

```python
from pantallas import Apoyo, Calculo, Estrato, Fase, Pantalla

pantalla = Pantalla.continua(longitud=12, canto=0.45, E=20e6)
estratos = [Estrato("Arena", techo=0, gamma=18, gamma_sat=20, phi=32, c=0, kh=20e3)]
fases = [
    Fase("Excavación a 2 m", 2.0, sobrecarga=10, instalar=[Apoyo("Puntal", z=1.5, k=100e3)]),
    Fase("Excavación a 6 m", 6.0),
]
res = Calculo(pantalla, estratos, fases, agua_inicial=7).calcular()

lo, hi = res.envolvente("M")          # kNm/m
print(lo.min(), hi.max(), res.carga_maxima_apoyos())
```

En cada fase **primero se excava y después se colocan los apoyos**. Si un apoyo tiene pretensión, el tesado se calcula como una fase más.

## Signos y unidades

kN y m, por metro de pantalla. Profundidad `z` hacia abajo desde la cabeza; movimiento positivo hacia la excavación; flector positivo si tracciona la cara de la excavación.

## Movimientos

```python
from movimientos import asientos_trasdos, levantamiento_fondo, movimiento_vertical

calc = Calculo(pantalla, estratos, fases, agua_inicial=7)
res = calc.calcular()
a = asientos_trasdos(res, relacion=1.0)
print(a.envolvente.max(), a.edificio(3, 13))      # asientos (m) y distorsión angular
f = levantamiento_fondo(calc, ancho=20, modulos={"Arena": 90e3})
v = movimiento_vertical(calc, res, area=0.45, E=20e6, fuste={"Arena": (10e3, 50)}, punta=(50e3, 2000))
```

| Cálculo | Método | Datos que hay que añadir |
|---|---|---|
| Asientos del trasdós | Perfil empírico de Hsieh y Ou (1998), con el máximo igual a `relacion` por el movimiento horizontal máximo | `relacion`: normalmente entre 0,5 y 1,0 |
| Levantamiento del fondo | Descarga de Boussinesq en una planta rectangular y deformación edométrica | Módulo de **descarga** de cada estrato y planta de la excavación |
| Movimiento vertical | Barra sobre muelles elastoplásticos de fuste y punta, con el peso y el tiro de los anclajes | Rigidez y resistencia de fuste y punta |

- **Los tres son independientes.** El levantamiento no mueve la pantalla ni reduce los asientos, y el descenso de la pantalla no aumenta los asientos del trasdós.
- **Asientos:** no incluyen los de ejecutar la pantalla, rebajar el freático o las vibraciones. El perfil sale de casos en su mayoría en arcillas blandas.
- **Levantamiento:** es una estimación alta y está medido desde el inicio de la obra; lo que se mide en el fondo ya excavado es menor. La rotura del fondo se estima aparte.
- **Vertical:** no incluye rozamiento negativo.

## Validación

| Prueba | Referencia | Tolerancia |
|---|---|---|
| Viga sobre lecho elástico | Hetényi | 0,5 % |
| Voladizo elastoplástico | Ecuación diferencial resuelta con SciPy | 0,5 % |
| Empotramiento límite en voladizo | Equilibrio límite | 1 % |
| Empotramiento límite con un apoyo en cabeza, carga del apoyo y flector | Equilibrio límite, pie libre | 1 % |
| Levantamiento de una capa y tensiones de Boussinesq | Edométrica, Fadum y banda indefinida | 0,1 % |
| Movimiento vertical elástico | Solución cerrada de un pilote en medio elástico | 0,1 % |
| Hundimiento de la pantalla | Fuste más punta | 1 % |
| Empujes con estratos, agua, sobrecarga y filtración | A mano | Exacta |

### Casos publicados

`tests/test_casos_publicados.py`. La aplicación web muestra la misma comparación y permite cargar los casos.

| Caso | Magnitud | Publicado | Este motor |
|---|---|---|---|
| Voladizo de 5 m, empotrado 6 m, con Rido [1] | Movimiento, flector, pasivo | 22,1 mm · 327 kNm/m · 47 % | 21,9 · 328 · 47 % |
| El mismo, empotrado 5,2 m [1] | Movimiento, flector, pasivo | 74,3 mm · 327 kNm/m · 64 % | 72,2 · 328 · 64 % |
| Un apoyo, 5 m, con Rido [1] | Movimiento, flector, carga del apoyo | 0,396 mm · 68,6 kNm/m · 35,8 kN/m | 0,393 · 68,5 · 37,6 |
| Un tirante, 8 m, sin agua [2] | Movimiento, flector, tirante | 21 mm · 176 kNm/m · 97 kN/m | 21 · 174 · 96 |
| Un tirante, 8 m, con agua [2] | Movimiento, flector, tirante | 22 mm · 440 kNm/m · 175 kN/m | 23 · 436 · 171 |
| Metro de Sevilla, Blas Infante, 7 m, con Rido [3] | Movimiento en cabeza | 16,9 mm (medido: 12,0) | 17,0 |
| UPCT 23a, voladizo de 4 m [4] | Flector | 343,9 kNm/m | 343,9 |
| UPCT 23b, anclaje a 1 m, base libre [4] | Clava límite, flector, anclaje | 3,30 m · 73,0 kNm/m · 49,9 kN/m | 3,29 · 73,0 · 49,9 |
| UPCT 23c, el mismo con el pie empotrado [4] | Flector, anclaje | 52,5 kNm/m · 41,8 kN/m | 63,1 · 46,1 |
| UPCT 26, anclaje a 1,5 m, agua y sobrecarga [4] | Clava límite, anclaje | 6,45 m · 176,3 kN/m | 6,42 · 176,6 |

Hipótesis para los datos que las fuentes no publican: en [2], Ka = 0,259 y Kp = 5,8 (Kérisel y Absi, interpolados) y 2,5 m de excavación previa al tirante; en [3], δ = φ/3, agua a 5 m y E = 30 GPa; en [4], EI = 540.000 kNm²/m, kh = 40 MN/m³ y anclajes de 20 MN/m.

Los casos de [4] se resuelven a mano por equilibrio límite, con Rankine y el pasivo reducido al 60 %, que aquí se da en `kp`. Al leerlos:

- **23:** el enunciado dice φ = 30°, pero la solución usa 25°. Se ha usado 25°.
- **23c:** el método manual fija el punto de momento nulo donde el empuje neto es cero. Aquí depende de la rigidez de la pantalla, del terreno y del anclaje, y no coincide. Con un anclaje de 10 MN/m salen 56,7 kNm/m y 43,6 kN/m.
- **24:** la clava publicada, 7,20 m, no cumple la ecuación del propio libro, cuya solución es 11,76 m. Con los 8,65 m finales el motor no encuentra equilibrio: el mínimo es 12,20 m.
- **25:** el libro da 461,8 kNm/m y el motor 280,4. El libro reparte la cohesión en triángulos que se anulan en superficie; con las leyes de Rankine completas, la estática también da 280,4.
- **26:** el libro lo llama empotrado, pero su equilibrio, sin reacción en el pie, es el de base libre. Con un anclaje de 50 MN/m la carga sube a 185,7 kN/m, porque la cabeza empuja hacia el terreno.

[1] [Sanhueza (2008), tesis UPM](https://oa.upm.es/1167/1/CAROLA_XIMENA_SANHUEZA_PLAZA.pdf). [2] [Cuira y Simon (2014), Terrasol](https://www.cfmr-roches.org/sites/default/files/jngg/175.pdf). [3] [Informes de la Construcción 67, 538 (2015)](https://informesdelaconstruccion.revistas.csic.es/index.php/informesdelaconstruccion/article/download/4224/4878). [4] [Navarro Carrasco (2022), Colección de ejercicios de Geotecnia y cimentaciones, UPCT](https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5), problemas 23 a 26.

**Coincidir con otro programa no es acertar:** en Blas Infante, el movimiento calculado, con Rido o con este motor, es entre 1,4 y 2,1 veces el medido en las tres últimas fases. Falta contrastar con medidas una pantalla con varios apoyos.

El motor de JavaScript se compara con el de Python en ocho casos, con una diferencia admitida de 0,001 %. **Si cambias un cálculo, cámbialo en los dos** y regenera la referencia:

```bash
python tests/gen_referencia.py                               # resultados de Python en tests/referencia.json
node --test calculos_aplicacion/pantallas/tests/*.test.cjs   # desde la raíz del repositorio
```

Al cambiar un archivo `.css` o `.js`, sube su `?v=` en `index.html`. `../assets/` es una copia del estilo del Laboratorio Virtual.

## Hipótesis que conviene tener presentes

- **Valores característicos.** No se aplica ningún coeficiente de seguridad.
- **Balasto horizontal.** Es el dato más incierto: calcula siempre con un valor bajo y otro alto.
- **Rozamiento muro-terreno.** `delta_a` y `delta_p` valen 0 si no se indican. Coulomb sobrestima el pasivo con `delta_p` grande; no conviene pasar de un tercio de `phi`.
- **Agua.** Hidrostática a cada lado si no se indica nada, válido si el pie está en terreno impermeable. En terreno permeable usa `filtracion=True`: el flujo reduce el pasivo.
- **Arcillas a corto plazo.** Con `drenado=False` el empuje activo puede ser nulo en los primeros metros. Usa `k_min` para fijar un mínimo.
- **Pilotes separados.** El terreno se trata como continuo entre pilotes.
- **Rotura del fondo** (`fondo`). Solo con el pie en terreno sin drenaje: 5,14·su entre la diferencia de tensión total a los dos lados, al nivel del pie. Sin adherencia, dimensiones de la excavación ni capas de debajo del pie.
- **Sifonamiento** (`sifonamiento`). Solo con `filtracion=True`: peso sumergido entre la presión del flujo, con el gradiente medio del recorrido.
- **Avisos.** Con un coeficiente menor de 1,5 en los dos anteriores, o con más de dos tercios del pasivo movilizados y la mitad de lo que quedaba desde el reposo.
- **Clava** (`clava_justa`). Repite el cálculo con la clava dividida por 1,2 y dice si se pierde el equilibrio. En voladizo es lo que avisa: con un 19 % más de clava que la límite, el pasivo movilizado no llega al 50 %, porque el pie gira y trabaja hacia los dos lados.
- **No incluye** armado, estabilidad global, subpresión sobre una capa impermeable ni sobrecargas en faja.

## Licencia

[MIT](../LICENSE), © Germán López Pineda. Las fuentes Fira Sans de `../assets/fonts/` llevan la suya, SIL Open Font License.
