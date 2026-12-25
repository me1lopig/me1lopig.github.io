# 🪨 Mecánica de Rocas

Apuntes interactivos de **Mecánica de Rocas**, continuación de [Mecánica de Suelos](https://me1lopig.github.io/MS/). El sitio reúne explicaciones, recursos gráficos y herramientas de cálculo para estudiar la roca intacta, las discontinuidades y el comportamiento del macizo rocoso.

🌐 **Sitio publicado:** [me1lopig.github.io/MR](https://me1lopig.github.io/MR/) · 📚 [Bibliografía](bibliografia.html)

## 📖 Contenidos

| Tema | Contenido |
|---|---|
| [1 · La matriz rocosa](tema1.html) | Propiedades físicas, durabilidad, resistencia y deformabilidad; ensayos de laboratorio. |
| [2 · Discontinuidades y macizo](tema2.html) | Tipos, orientación, proyección estereográfica, espaciado, bloques, persistencia y meteorización. |
| [3 · Criterios de rotura](tema3.html) | Mohr–Coulomb y Hoek–Brown, ajuste de ensayos triaxiales y anisotropía. |
| [4 · Resistencia de las juntas](tema4.html) | Corte directo, modelo de Patton, criterio de Barton, escala, rellenos y agua. |
| [5 · Clasificaciones geomecánicas I](tema5.html) | Terzaghi, Protodyakonov, Lauffer, RQD, RMR y SMR. |
| [6 · Clasificaciones geomecánicas II](tema6.html) | Índice Q de Barton, GSI, relaciones entre índices y sus limitaciones. |
| [7 · El macizo rocoso](tema7.html) | Hoek–Brown generalizado, parámetros equivalentes de Mohr–Coulomb y módulo de deformación. |

## ⚙️ Recursos de aprendizaje

- 🧮 **Calculadoras y gráficos interactivos** que permiten modificar datos y explorar sus resultados directamente en el navegador.
- 📝 **Cuestionarios resueltos, ejercicios con datos variables y tests** para practicar cada tema.
- 💻 **Código y cálculos reproducibles** con ejemplos en Python y scripts auxiliares en Julia.
- 🔎 **Búsqueda integrada**, navegación entre temas y bibliografía de referencia.

No es necesario instalar nada para consultar los interactivos publicados. Las magnitudes se expresan principalmente en MPa, GPa, kN y mm; la convención de signos y las unidades particulares se indican en los apuntes.

## 🗂️ Estructura de la carpeta

| Ruta | Descripción |
|---|---|
| `index.html` | Portada y acceso al temario. |
| `tema1.html` – `tema7.html` | Apuntes publicados de los siete temas. |
| `bibliografia.html` | Fuentes y referencias utilizadas. |
| `_src/` | Fuentes editables de Quarto (`.qmd`), configuración, estilos, pruebas y scripts de publicación. |
| `figuras/` | Figuras organizadas por tema. |
| `ojs/` | JavaScript de los cálculos, controles y gráficos interactivos. |
| `julia/` | Scripts de cálculo en Julia. |
| `site_libs/` | Bibliotecas de soporte generadas para el sitio. |
| `search.json` | Índice usado por la búsqueda del sitio. |

## 🛠️ Edición y publicación

Los documentos fuente están en [`_src/`]( _src/README.md). Edita allí los archivos `.qmd`; los HTML de esta carpeta son la versión publicada y se regeneran al renderizar, por lo que no conviene modificarlos manualmente. Las instrucciones y pruebas de publicación se describen en [`_src/README.md`](_src/README.md).

---

Hecho con [Quarto](https://quarto.org). 🪨