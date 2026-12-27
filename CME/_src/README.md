# Fuentes de la web CME (Cálculo Matricial de Estructuras)

Web: <https://me1lopig.github.io/CME/>

Hecha con [Quarto](https://quarto.org), con la misma estructura que [MR](../../MR/_src/README.md). La web renderizada vive en `CME/`. No edites a mano sus `.html`: se sobrescriben al publicar.

| Ruta | Qué es |
|---|---|
| `_quarto.yml` | Menú, barra lateral y tema. **Cada tema nuevo se añade aquí en tres sitios**: `render`, `navbar` y `sidebar` |
| `index.qmd`, `bibliografia.qmd`, `licencia.qmd`, `temaN.qmd` | Portada, fuentes, licencia y temas |
| `LICENSE.txt` | Licencia MIT del código. Los apuntes llevan CC BY-SA 4.0 (`licencia.qmd`) |
| `ampliar.html` | Se añade al final de cada página: figuras ampliables y plegables que funcionan con el teclado |
| `estilos.scss`, `estilos-oscuro.scss` | Los de MR más un bloque final, «Ajustes propios de CME» |
| `ojs/barras.js` | Motor de cálculo del tema 1 y formato de números, con pruebas en `tests/` |
| `ojs/matrices.js` | Matrices elementales, giros y esfuerzos de una barra (tema 2). Lo usarán los temas siguientes |
| `ojs/estructuras.js` | Método directo de la rigidez para estructuras planas: ensamblaje, apoyos, reacciones, esfuerzos y numeración (tema 3) |
| `ojs/cargas.js` | Fuerzas de empotramiento, movimientos de los apoyos, temperatura y leyes de esfuerzos (tema 4) |
| `ojs/tecnicas.js` | Apoyos inclinados y elásticos, condensación, rótulas, subestructuras y ligaduras (tema 5) |
| `ojs/indirectos.js` | Matrices estática y cinemática, y métodos indirectos de la rigidez y de la flexibilidad (tema 6) |
| `ojs/programa.js` | El programa del tema 7 en JavaScript: calculadora, errores del interactivo 1 y coste de la solución |
| `ojs/dibujos.js`, `ojs/dibujos2.js`… `ojs/dibujos7.js` | Gráficos SVG de los interactivos de cada tema |
| `ojs/controles.js`, `ojs/comun.js` | Paneles, test y plegables. Como en MR, más la opción `ejemplos` de los paneles, que usa la calculadora |
| `julia/*.jl`, `octave/*.m` y sus `salidas/` | Scripts y su salida real. Los `.m` sirven para MATLAB y Octave |
| `python/cme.py`, `julia/programa/`, `octave/programa/` | El programa del tema 7 en los tres lenguajes. `tema7.qmd` contiene el código de `cme.py` por partes: si cambia uno, hay que cambiar el otro (lo comprueba `tests/programa.test.mjs`) |
| `python/cme_calfem.py`, `python/t8_*.py` | Funciones de apoyo y problemas del tema 8, con CALFEM. `tema8.qmd` contiene su código (lo comprueba `tests/problemas.test.mjs`) |
| `tests/problemas8.mjs` | Los mismos problemas en el formato de la calculadora: sirven para comprobarlos con `programa.js` y para los enlaces «Abrir este problema en la calculadora» |
| `figuras/generar_figuras.py` | Dibuja las figuras. Lienzo de 460 de ancho y letra de 15, para que se lean en el móvil |
| `CORRECCIONES.md` | Cambios respecto a las diapositivas (ninguna página lo enlaza) |

## Publicar cambios

```bash
python3 CME/_src/figuras/generar_figuras.py   # si cambian las figuras
CME/_src/julia/ejecutar.sh                    # si cambian los scripts de Julia
CME/_src/octave/ejecutar.sh                   # si cambian los de MATLAB / Octave
CME/_src/publicar.sh                          # pruebas, render y copia a CME/
python3 generar.py --comprobar && python3 -m pytest -q tests
```

## Plan de temas

1. Conceptos básicos (hecho).
2. Coordenadas y matrices elementales, con la transformación de coordenadas (hecho).
3. El método directo de la rigidez (hecho).
4. Problemas particulares de carga y apoyo (hecho).
5. Técnicas complementarias (hecho).
6. Métodos matriciales indirectos (hecho).
7. Programación del método, que no está en las diapositivas (hecho).
8. Problemas resueltos con CALFEM, que no está en las diapositivas (hecho). Para volver a ejecutarlo hacen falta `calfem-python`, `PyNiteFEA` y `anastruct` (con `pip install`).

## Convenciones

- Notación de las diapositivas: **F**, **u**, **K** y **A** para la estructura, y la prima (′) para los ejes locales de la barra. Axil positivo en tracción.
- Azul para lo relativo a la rigidez (equilibrio) y ocre para la flexibilidad (compatibilidad).
- El pórtico de cinco nudos de la figura 1.5 es el ejemplo común a varios temas.
