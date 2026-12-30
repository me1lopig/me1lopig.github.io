# 📘 ACDECI

> **Ampliación de Cálculo de Estructuras y Construcciones Industriales**

[![Sitio web](https://img.shields.io/badge/Ver-sitio%20web-2563eb?style=for-the-badge&logo=github-pages&logoColor=white)](https://me1lopig.github.io/ACDECI/)
[![Tecnología](https://img.shields.io/badge/Hecho%20con-Quarto-75aadb?style=for-the-badge&logo=quarto&logoColor=white)](https://quarto.org/)
[![Lenguaje](https://img.shields.io/badge/Contenido-español-dc2626?style=for-the-badge)](./)

## 🎯 Descripción

**ACDECI** reúne los apuntes interactivos de Ampliación de Cálculo de Estructuras y Construcciones Industriales. El contenido transforma las diapositivas de la asignatura en una web de estudio organizada en dos grandes bloques:

- **Cálculo plástico** de secciones y vigas.
- **Teoría de placas** y análisis límite de losas.

Cada tema combina explicaciones graduadas, desarrollos matemáticos, figuras interactivas, código ejecutable y ejercicios de autoevaluación.

---

## 🌐 Contenido disponible

### 🧱 Bloque I · Cálculo plástico

| Tema | Contenido |
|---|---|
| [Introducción](https://me1lopig.github.io/ACDECI/introduccion.html) | Material elastoplástico, modelos de comportamiento, hipótesis, plastificación y contexto normativo |
| [Tema 1 · Tracción y compresión](https://me1lopig.github.io/ACDECI/tema1.html) | Comportamiento axil, carga de plastificación y redistribución en celosías |
| [Tema 2 · Flexión pura](https://me1lopig.github.io/ACDECI/tema2.html) | Momentos elástico y plástico, sección elastoplástica y curva momento-curvatura |
| [Tema 3 · Flexión simple](https://me1lopig.github.io/ACDECI/tema3.html) | Tensión de Von Mises y interacción plástica entre flector y cortante |
| [Tema 4 · Flexión y compresión compuestas](https://me1lopig.github.io/ACDECI/tema4.html) | Núcleo central, periodos elastoplástico y plástico y diagramas de interacción N–M |
| [Tema 5 · Vigas y mecanismos](https://me1lopig.github.io/ACDECI/tema5.html) | Rótulas plásticas, teoremas de cálculo plástico y métodos estático y cinemático |
| [Prontuario](https://me1lopig.github.io/ACDECI/prontuario.html) | Fórmulas y calculadora de propiedades plásticas de secciones |

### 🏗️ Bloque II · Teoría de placas

| Tema | Contenido |
|---|---|
| [Tema 1 · Conceptos generales](https://me1lopig.github.io/ACDECI/placas1.html) | Hipótesis de Kirchhoff, movimientos, tensiones, momentos, equilibrio y ecuación de la deformada |
| [Tema 2 · Placas rectangulares I](https://me1lopig.github.io/ACDECI/placas2.html) | Momentos principales, condiciones de contorno, reacciones y flexión pura |
| [Tema 3 · Placas rectangulares II](https://me1lopig.github.io/ACDECI/placas3.html) | Serie doble, método de Navier, carga puntual, método de Lévy y solución de Nadai |
| [Tema 4 · Placas circulares](https://me1lopig.github.io/ACDECI/placas4.html) | Ecuaciones polares, placas macizas y coronas, cargas axisimétricas y descentradas |
| [Tema 5 · Modelos avanzados](https://me1lopig.github.io/ACDECI/placas5.html) | Lecho elástico de Winkler, teoría de Mindlin y diferencias finitas |
| [Tema 6 · Líneas de rotura](https://me1lopig.github.io/ACDECI/placas6.html) | Cálculo plástico de losas, trabajos virtuales, mecanismos, cotas y análisis automático |
| [Prontuario de placas](https://me1lopig.github.io/ACDECI/prontuario-placas.html) | Fórmulas, tablas y calculadoras para placas y losas |

También se incluye una [bibliografía](https://me1lopig.github.io/ACDECI/bibliografia.html) de las fuentes utilizadas.

---

## ✨ Características

- 📈 **Desarrollos paso a paso** con demostraciones largas plegadas.
- 🧮 **Calculadoras y visualizaciones interactivas** basadas en JavaScript y Observable JS.
- 🐍 **Ejemplos en Python** con NumPy, SciPy, SymPy y Matplotlib.
- 🧩 **Ejercicios aleatorios** y cuestionarios resueltos.
- ✅ **Tests automáticos** de los motores de cálculo.
- 🌙 **Temas claro y oscuro**.
- 🔍 **Navegación, índice lateral y búsqueda integrada**.

---

## 📁 Estructura de la carpeta

```text
ACDECI/
├── index.html                 # Página publicada de inicio
├── introduccion.html
├── tema1.html … tema5.html
├── placas1.html … placas6.html
├── prontuario*.html
├── bibliografia.html
├── assets/                    # Recursos comunes
├── ojs/                       # Motores JavaScript publicados
├── site_libs/                 # Librerías de Quarto
└── _src/                      # Fuentes editables del sitio
    ├── *.qmd                  # Contenido en Quarto
    ├── ojs/*.js               # Motores y visualizaciones
    ├── assets/                # Iconos e imágenes fuente
    ├── tests/*.test.mjs       # Pruebas de cálculo
    ├── _quarto.yml            # Configuración del sitio
    ├── referencias.bib         # Bibliografía
    ├── estilos*.scss           # Estilos claro y oscuro
    └── publicar.sh             # Renderizado y publicación
```

> ⚠️ Los archivos HTML de `ACDECI/` son producto generado. El contenido debe editarse en `ACDECI/_src/*.qmd`.

---

## 🛠️ Construcción local

### Requisitos

- [Quarto](https://quarto.org/docs/get-started/)
- Node.js
- Python 3
- Paquetes Python: `jupyter`, `numpy`, `sympy`, `matplotlib` y `scipy`

### Pruebas y publicación

Desde la raíz del repositorio:

```bash
# Ejecutar las pruebas de los motores
node --test ACDECI/_src/tests/*.test.mjs

# Renderizar y publicar ACDECI/
ACDECI/_src/publicar.sh
```

Las pruebas se ejecutan automáticamente antes del renderizado. El script utiliza `_src/.site` como salida temporal, copia el resultado a `ACDECI/` y elimina la salida temporal al finalizar.

---

## 📐 Convenciones

- **Bloque I:** dimensiones en mm, tensiones en MPa, axiles en kN y momentos en kN·m.
- **Tracciones positivas y compresiones negativas** en el Bloque I.
- **Bloque II:** `z`, carga y flecha positivas hacia abajo; el momento es positivo si tracciona la cara inferior.
- El motor del Bloque II utiliza kN y m para cargas, dimensiones y unidades derivadas.
- Las ecuaciones se numeran por tema, por ejemplo `\tag{2.4}`.
- Las figuras se crean con Observable JS dentro de bloques de figura.
- Las unidades en KaTeX deben escribirse como `\text{kN}\cdot\text{m}`.

---

## 🧪 Tecnologías

- **Quarto** para la generación del sitio.
- **HTML, SCSS y JavaScript** para la presentación y los interactivos.
- **Observable JS** para motores, calculadoras y gráficos.
- **Python** con NumPy, SciPy, SymPy y Matplotlib para cálculos y demostraciones.
- **Node.js** para las pruebas automatizadas.
- **GitHub Pages** para el alojamiento.

---

## © Licencia y autoría

Contenido desarrollado por **Germán López Pineda** para la asignatura de Ampliación de Cálculo de Estructuras y Construcciones Industriales.

El sitio se publica en [me1lopig.github.io/ACDECI](https://me1lopig.github.io/ACDECI/) y su código fuente forma parte del repositorio [me1lopig/me1lopig.github.io](https://github.com/me1lopig/me1lopig.github.io/tree/main/ACDECI).
