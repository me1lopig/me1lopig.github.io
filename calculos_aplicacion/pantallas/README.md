# Cálculo de pantallas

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
- **Levantamiento:** es una estimación alta y está medido desde el inicio de la obra; lo que se mide en el fondo ya excavado es menor. No comprueba la rotura del fondo.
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

Falta compararlo con un caso real o con un programa comercial.

El motor de JavaScript se compara con el de Python en cinco casos, con una diferencia admitida de 0,001 %. **Si cambias un cálculo, cámbialo en los dos** y regenera la referencia:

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
- **No incluye** armado, estabilidad global, rotura del fondo ni sobrecargas en faja.
