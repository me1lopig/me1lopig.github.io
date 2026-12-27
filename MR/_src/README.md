# Fuentes de la web MR (Mecánica de Rocas)

Web: <https://me1lopig.github.io/MR/>

Hecha con [Quarto](https://quarto.org), con la misma estructura que [MS](../../MS/_src/README.md). La web renderizada vive en `MR/`. No edites a mano sus `.html`: se sobrescriben al publicar.

| Ruta | Qué es |
|---|---|
| `_quarto.yml` | Menú, barra lateral y tema. **Cada tema nuevo se añade aquí en tres sitios**: `render`, `navbar` y `sidebar` |
| `index.qmd`, `bibliografia.qmd`, `temaN.qmd` | Portada, fuentes y temas |
| `licencia.qmd`, `LICENSE.txt` | Licencia (apuntes CC BY-SA 4.0, código MIT) y cómo citar |
| `estilos.scss`, `estilos-oscuro.scss` | Los de MS más un bloque final, «Ajustes propios de MR» |
| `ojs/rocas.js` | Motor de cálculo del tema 1 y formato de números, con pruebas en `tests/` |
| `ojs/discontinuidades.js` | Motor del tema 2: orientación, espaciado y tamaño de bloque |
| `ojs/rotura.js` | Motor del tema 3: Mohr-Coulomb, Hoek-Brown, ajustes y plano débil |
| `ojs/juntas.js` | Motor del tema 4: corte directo, Patton, Barton, escala y losa |
| `ojs/clasificaciones.js` | Motor del tema 5: RQD, RMR, SMR y carga sobre el sostenimiento |
| `ojs/indices.js` | Motor del tema 6: Q, GSI y relaciones entre índices |
| `ojs/macizo.js` | Motor del tema 7: Hoek-Brown generalizado, c y φ equivalentes y módulos |
| `ojs/dibujos.js` a `ojs/dibujos7.js` | Gráficos SVG, red estereográfica, diagrama de Mohr, perfiles de rugosidad y dibujos de las clasificaciones |
| `ojs/controles.js`, `ojs/comun.js` | Paneles, test y plegables (iguales que en MS) |
| `julia/*.jl`, `julia/salidas/` | Scripts de Julia y su salida real |
| `figuras/generar_figuras.py` | Dibuja las figuras. Lienzo de 460 de ancho y letra de 15, para que se lean en el móvil |
| `CORRECCIONES.md` | Cambios respecto a las diapositivas (ninguna página lo enlaza) |

## Publicar cambios

```bash
python3 MR/_src/figuras/generar_figuras.py   # si cambian las figuras
MR/_src/julia/ejecutar.sh                    # si cambian los scripts de Julia
MR/_src/publicar.sh                          # pruebas, render y copia a MR/
python3 generar.py --comprobar && python3 -m pytest -q tests
```

## Plan de temas

1. La matriz rocosa: propiedades y ensayos (hecho).
2. Discontinuidades y descripción del macizo, con la meteorización (hecho).
3. Criterios de rotura de la matriz: Mohr-Coulomb y Hoek-Brown (hecho).
4. Resistencia al corte de las discontinuidades (hecho).
5. Clasificaciones geomecánicas I: Terzaghi, Protodyakonov, Lauffer, RQD, RMR y SMR (hecho).
6. Clasificaciones geomecánicas II: Q, GSI y limitaciones (hecho).
7. Resistencia y deformabilidad del macizo (hecho).

El macizo va al final porque Hoek-Brown generalizado necesita el GSI. Los taludes, los túneles y las cimentaciones irán en un bloque de aplicaciones aparte.
