# Fuentes de la web MS (Mecánica de Suelos)

Web: <https://me1lopig.github.io/MS/>

Fuentes de la web, hechas con [Quarto](https://quarto.org). La web renderizada vive en `MS/` (un nivel por encima). No edites a mano los `.html` de `MS/`: se sobrescriben al publicar.

| Ruta | Qué es |
|---|---|
| `_quarto.yml` | Configuración del sitio: menú, barra lateral, tema |
| `index.qmd`, `bibliografia.qmd` | Portada y fuentes usadas |
| `licencia.qmd`, `LICENSE.txt` | Licencia (apuntes CC BY-SA 4.0, código MIT) y cómo citar |
| `temaN.qmd` | Un tema completo: teoría, interactivos (OJS), código, cuestionario, ejercicios y test |
| `ojs/suelos.js` | Motor de cálculo y generadores de ejercicios, con pruebas en `tests/` |
| `ojs/dibujos.js` | Dibujos SVG de los interactivos |
| `ojs/clasificacion.js`, `ojs/corte.js` | Cálculo de los temas 2 y 7 |
| `ojs/empujes.js` | Empujes de Rankine (tema 7) |
| `ojs/dibujos2.js` | Dibujos de los temas 2 y 7 |
| `ojs/compactacion.js`, `ojs/tensiones.js`, `ojs/consolidacion.js` | Cálculo de los temas 3, 4 y 5 |
| `ojs/filtracion.js`, `ojs/dibujos6.js` | Cálculo y dibujos del tema 6, con la solución exacta de la tablestaca |
| `ojs/grafico.js` | Gráfico de líneas de los temas 3 a 5 |
| `ojs/controles.js` | Panel de los interactivos: validación, decimales, restablecer, enlace con datos y descargas |
| `ampliar.html` | Visor para ampliar las figuras (se incluye en todas las páginas) |
| `ojs/comun.js` | Test, plegables y botones (igual que en ERM) |
| `CORRECCIONES.md` | Cambios respecto a las diapositivas originales (ninguna página lo enlaza) |
| `julia/*.jl`, `julia/salidas/` | Scripts de Julia y su salida real |
| `figuras/generar_figuras.py` | Dibuja las figuras SVG de `figuras/` |

## Publicar cambios

```bash
python3 MS/_src/figuras/generar_figuras.py   # si cambian las figuras
MS/_src/julia/ejecutar.sh                    # si cambian los scripts de Julia
MS/_src/publicar.sh                          # pruebas, render y copia a MS/
python3 generar.py --comprobar && python3 -m pytest -q tests
```

Hacen falta `quarto`, `node`, `julia` y Python 3 con `jupyter`, `numpy`, `sympy` y `matplotlib`.

## Añadir o cambiar un interactivo

- Los controles se crean con `panel("t7-mohr", {campo: rango([mín, máx], {step, value, label, si})}, {validar})`. El identificador forma parte de los enlaces copiados: no conviene cambiarlo, ni tampoco el nombre de los campos o el orden de las opciones.
- El valor solo cambia si todos los datos son válidos. `validar` sirve para condiciones entre varios campos y devuelve el aviso, o `null`.
- Cada interactivo termina con un plegable «Hipótesis y límites», y cada figura lleva su `fig-alt`.

## Plan de temas

1. Constitución y propiedades físicas (publicado).
2. Identificación y clasificación (publicado).
3. Compactación: Proctor, CBR y control en obra (publicado).
4. Tensiones en el terreno: tensiones naturales, tensión efectiva y empuje en reposo. Ampliación: tensiones por cargas (publicado).
5. Consolidación y asientos: edómetro y teoría de Terzaghi. Ampliación: drenes verticales, asientos elásticos y movimientos admisibles (publicado).
6. El agua en el suelo: permeabilidad, redes de flujo y sifonamiento, sin estabilidad de taludes. Ampliación: presas de tierra (publicado).
7. Resistencia al corte: criterio de Coulomb, círculo de Mohr y corte directo. Ampliación: compresión simple, triaxial y empujes activo y pasivo (publicado).

Correspondencia con la guía docente: los temas 3, 4 y 5 son su tema 3; el 6, su tema 4 (el principio de Terzaghi se explica en el 4); y el 7 forma parte de su tema 2. La resistencia va al final para que llegue después de la tensión efectiva y la consolidación.
