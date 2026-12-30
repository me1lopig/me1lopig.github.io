# Fuentes de la web ACDECI (Ampliación de Cálculo de Estructuras y Construcciones Industriales)

Web: <https://me1lopig.github.io/ACDECI/>

Apuntes interactivos en dos bloques: I, cálculo plástico de secciones y vigas, y II, placas. Esta carpeta contiene las **fuentes**, hechas con [Quarto](https://quarto.org); la web renderizada vive en `ACDECI/` (un nivel por encima) y es lo que sirve GitHub Pages. No edites a mano los `.html` de `ACDECI/`: se sobrescriben al publicar.

## Estructura

| Ruta | Qué es |
|---|---|
| `_quarto.yml` | Configuración del sitio: menú, barra lateral, tema y bibliografía |
| `estilos.scss`, `estilos-oscuro.scss` | Estilos propios (los mismos que ERM, con algunos añadidos) y modo oscuro |
| `referencias.bib` | Bibliografía (se cita con `[@clave]`) |
| `index.qmd` | Portada |
| `introduccion.qmd` | Introducción al cálculo plástico |
| `tema1.qmd` … `tema5.qmd` | Tracción y compresión, flexión pura, flexión simple, flexión y compresión compuestas, vigas |
| `placas1.qmd` … | Bloque II, placas: 1, conceptos generales; 2, placas rectangulares I; 3, placas rectangulares II; 4, placas circulares; 5, lecho elástico, Mindlin y diferencias finitas; 6, líneas de rotura |
| `CORRECCIONES.md` | Diferencias entre las diapositivas de placas y la web |
| `prontuario.qmd` | Resumen de fórmulas y calculadora de secciones |
| `bibliografia.qmd` | Fuentes usadas |
| `ojs/secciones.js` | Motor de secciones: propiedades, estado elastoplástico, momento-curvatura, interacción N–M, flexión simple |
| `ojs/vigas.js` | Vigas: mecanismos por trabajos virtuales, comprobación estática, carga de primera plastificación, vigas continuas |
| `ojs/ejercicios.js` | Celosía de tres barras y generadores de ejercicios con datos aleatorios |
| `ojs/dibujo.js` | Dibujos SVG (sección con zonas plásticas, vigas con mecanismo y flectores, celosía) |
| `ojs/placas.js` | Motor de placas delgadas: rigidez, flechas como productos separables, esfuerzos, serie de Navier con cinco tipos de carga y placa triangular, método de Lévy con distintos bordes, círculo de Mohr, reacciones, tensiones y límites de validez |
| `ojs/placas-circulares.js` | Motor de placas circulares: macizas y coronas con distintos bordes, carga lineal y carga puntual descentrada |
| `ojs/placas-ampliacion.js` | Lecho elástico de Winkler, placas gruesas de Mindlin y diferencias finitas con bordes apoyados, empotrados o libres |
| `ojs/lineas-rotura.js` | Líneas de rotura: mecanismos de losas rectangulares y poligonales, trabajos virtuales, cota inferior y sección de losa |
| `ojs/calculadora-placas.js` | Calculadoras y tablas de coeficientes del prontuario de placas |
| `ojs/ejercicios-placas.js` | Generadores de ejercicios de placas |
| `ojs/dibujo-placas.js` | Superficies en perspectiva, mapas de color, diagramas en el espesor y figuras del Tema 1 de placas |
| `ojs/dibujo-placas2.js` | Círculo de Mohr, bordes, reacciones y figuras del Tema 2 de placas |
| `ojs/dibujo-placas3.js` | Figuras del Tema 3 de placas: planteamiento de Lévy e imagen de Nadai |
| `ojs/dibujo-placas4.js` | Superficies y mapas en polares y figuras del Tema 4 de placas |
| `ojs/dibujo-placas5.js` | Figuras del Tema 5 de placas |
| `ojs/dibujo-lineas.js`, `ojs/datos-rotura.js` | Dibujos del Tema 6 de placas y mecanismos calculados por programación lineal |
| `ojs/formato.js`, `ojs/comun.js` | Formato de números en español; plegables, test y botón (igual que ERM) |
| `tests/*.test.mjs` | Pruebas del motor con valores de referencia (`node --test`) |
| `assets/img/favicon.svg` | Icono del sitio y de su tarjeta en la web principal |
| `_freeze/` | Resultados guardados del código Python |

## Publicar cambios

```bash
# Pasa las pruebas, renderiza y copia la web a ACDECI/ (también actualiza sitemap.xml)
ACDECI/_src/publicar.sh

# Comprueba y sube en una rama con su PR, como el resto de la web
python3 generar.py --comprobar && python3 -m pytest -q tests && node --test ACDECI/_src/tests/*.test.mjs
```

Necesitas `quarto`, `node` (para las pruebas) y Python 3 con `jupyter`, `numpy`, `sympy` y `matplotlib`.

## Convenciones

- Tracción positiva; un flector positivo comprime la fibra superior. En el Tema 4 los axiles de compresión se dan en valor absoluto, como en las diapositivas.
- Unidades del motor: mm, N y MPa; en pantalla, kN y kN·m.
- Bloque II (placas): z, carga y flecha positivas hacia abajo; momento positivo si tracciona la cara inferior; espesor `h` y ángulo `θ`; motor en kN y m. Las ecuaciones llevan una P, `\tag{P1.5}`, y las páginas se llaman `placasN.qmd`.
- Ecuaciones numeradas por tema, `\tag{2.4}`; las clave van en `::: {.ec-clave}` y los desarrollos largos en callouts plegados.
- Las correcciones respecto a las diapositivas van en `::: {.errata}`.
- Las figuras se dibujan con OJS dentro de `::: {.figura}`; el último párrafo del bloque es el pie.
- Cada ejercicio aleatorio se resuelve con fórmulas cerradas y se contrasta con el motor numérico (se muestra ✓ o ✗); `tests/ejercicios.test.mjs` lo prueba con 300 semillas.
- Con TeX de KaTeX (en OJS) las unidades se escriben `\text{kN}\cdot\text{m}`: el «·» dentro de `\text{}` da error.
