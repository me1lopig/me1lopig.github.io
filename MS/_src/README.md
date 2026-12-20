# Fuentes de la web MS (Mecánica de Suelos)

Web: <https://me1lopig.github.io/MS/>

Fuentes de la web, hechas con [Quarto](https://quarto.org). La web renderizada vive en `MS/` (un nivel por encima). No edites a mano los `.html` de `MS/`: se sobrescriben al publicar.

| Ruta | Qué es |
|---|---|
| `_quarto.yml` | Configuración del sitio: menú, barra lateral, tema |
| `index.qmd`, `bibliografia.qmd` | Portada y fuentes usadas |
| `temaN.qmd` | Un tema completo: teoría, interactivos (OJS), código, cuestionario, ejercicios y test |
| `ojs/suelos.js` | Motor de cálculo y generadores de ejercicios, con pruebas en `tests/` |
| `ojs/dibujos.js` | Dibujos SVG de los interactivos |
| `ojs/clasificacion.js`, `ojs/corte.js` | Cálculo de los temas 2 y 5 |
| `ojs/empujes.js` | Empujes de Rankine (tema 5) |
| `ojs/dibujos2.js` | Dibujos de los temas 2 y 5 |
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

## Plan de temas

1. Constitución y propiedades físicas (publicado).
2. Identificación y clasificación (publicado).
3. Compactación, CBR, tensiones naturales, consolidación y edómetro, con un repaso previo de tensión efectiva. Ampliación: tensiones por cargas, asientos elásticos y límites, drenes y consolidación radial.
4. Permeabilidad e influencia del agua y principio de Terzaghi, sin estabilidad de taludes.
5. Resistencia al corte: criterio de Coulomb, círculo de Mohr y corte directo. Ampliación: compresión simple, triaxial y empujes activo y pasivo (publicado).

En la guía docente la resistencia al corte forma parte del tema 2. Aquí tiene un tema propio, al final, para que llegue después de la tensión efectiva y la consolidación.
