# Fuentes de la web ERM (Elasticidad y Resistencia de Materiales)

Web: <https://me1lopig.github.io/ERM/>

Esta carpeta contiene las **fuentes** de la web, hechas con [Quarto](https://quarto.org). La web ya renderizada vive en `ERM/` (un nivel por encima) y es lo que sirve GitHub Pages. No edites a mano los `.html` de `ERM/`: se sobrescriben al publicar.

## Estructura

| Ruta | Qué es |
|---|---|
| `_quarto.yml` | Configuración del sitio: menú, barra lateral, tema |
| `estilos.scss` | Estilos propios (colores, tarjetas, cajas de interactivos) |
| `estilos-oscuro.scss` | Colores del modo oscuro (se aplica encima de `estilos.scss`) |
| `index.qmd` | Portada con los siete temas |
| `licencia.qmd`, `LICENSE.txt` | Licencia (apuntes CC BY-SA 4.0, código MIT) y cómo citar |
| `tema1.qmd` | Tema 1 completo: teoría, interactivos (OJS), código Python ejecutado y cuestionarios |
| `ojs/erm.js` | Funciones JavaScript de los interactivos y de los ejercicios con datos aleatorios (autovalores por Jacobi, componentes intrínsecas, generadores…) |
| `julia/*.jl` | Scripts de Julia que se muestran en la pestaña «Julia» |
| `julia/salidas/*.txt` | Salida real de esos scripts (se muestra bajo el código) |
| `figuras/` | Figuras recortadas de los apuntes originales |
| `_freeze/` | Resultados guardados del código Python (Quarto solo re-ejecuta si cambia el `.qmd`) |

## Publicar cambios

```bash
# 1. Si has tocado algún script de Julia, regenera sus salidas
ERM/_src/julia/ejecutar.sh

# 2. Renderiza y copia la web a ERM/ (también actualiza sitemap.xml)
ERM/_src/publicar.sh

# 3. Comprueba y sube en una rama con su PR, como el resto de la web
python3 generar.py --comprobar && python3 -m pytest -q tests
```

Necesitas `quarto`, Python 3 con `jupyter`, `numpy` y `sympy`, y `julia` (solo usa la biblioteca estándar `LinearAlgebra`).

## Añadir un tema nuevo

1. Copia `tema1.qmd` como `temaN.qmd` y cambia el contenido. Conviene que todo el tema esté en **un único `.qmd`**: con ficheros incluidos (`{{< include >}}`), Quarto no detecta los cambios en el código Python y deja resultados antiguos.
2. Añade `temaN.qmd` en `_quarto.yml` (en `render`, en la barra de navegación y en la barra lateral).
3. En `index.qmd`, cambia la tarjeta del tema de `pendiente` a `activo` y enlázala.
4. Nombra los scripts de Julia con un prefijo por tema si hay muchos (por ejemplo `julia/t2_01_*.jl`).

## Convenciones

- Numeración de ecuaciones igual que en los apuntes: `\tag{1.23}`.
- Las ecuaciones clave van en `::: {.ec-clave}`; los desarrollos largos, en callouts plegados.
- El tensor del interactivo 1 (`T`) se comparte con los interactivos 2, 3 y 4 del mismo tema.
- Gráficos 3D con el eje **Y vertical**, como en las figuras de los apuntes.
- Los ejercicios aleatorios se generan en `ojs/erm.js` y cada resolución se contrasta con un cálculo numérico independiente (se muestra ✓ o ✗).
- En modo oscuro, los gráficos y figuras se muestran sobre fondo blanco. Las reglas de color de `estilos-oscuro.scss` usan valores literales porque las variables de `estilos.scss` tienen prioridad.
