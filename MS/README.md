# 📐 Mecánica de Suelos

Sitio web docente con apuntes interactivos de **Mecánica de Suelos**, publicado en:

🌐 **[me1lopig.github.io/MS](https://me1lopig.github.io/MS/)**

## ✨ Contenido

El material reúne teoría, cálculos, figuras y recursos de autoevaluación organizados en siete temas:

| Tema | Contenido |
|---|---|
| **1 · Constitución y propiedades físicas** | Origen y estructura del suelo, modelo de tres fases, relaciones entre parámetros, densidad relativa y ensayos |
| **2 · Identificación y clasificación** | Granulometría, límites de Atterberg, plasticidad y clasificación SUCS/AASHTO |
| **3 · Compactación** | Ensayos Proctor, curva de compactación, índice CBR y control de compactación en obra |
| **4 · Tensiones en el terreno** | Tensiones totales y efectivas, empuje en reposo y tensiones por cargas superficiales |
| **5 · Consolidación y asientos** | Ensayo edométrico, preconsolidación, asiento, teoría de Terzaghi, drenes verticales y movimientos admisibles |
| **6 · El agua en el suelo** | Permeabilidad, ley de Darcy, redes de flujo, sifonamiento y filtración en presas de tierra |
| **7 · Resistencia al corte** | Criterio de Coulomb, círculo de Mohr, corte directo, ensayos triaxiales y empujes activo y pasivo |

Cada tema incluye desarrollos paso a paso, fórmulas con notación coherente, cuestionarios resueltos, ejercicios con datos aleatorios y tests de autoevaluación.

## 🧮 Recursos interactivos

- 📊 Gráficos y calculadoras ejecutadas en el navegador.
- 🔗 Validación de datos, enlace compartible con los parámetros y descarga de resultados.
- 🖼️ Figuras ampliables y representación SVG de resultados.
- 🐍 Ejemplos ejecutables en Python.
- 🟣 Ejemplos verificables en Julia.
- 🌙 Temas visuales claro y oscuro.
- 🔎 Búsqueda integrada y navegación lateral entre temas.

## 🗂️ Estructura del proyecto

```text
MS/
├── index.html              # Página principal publicada
├── tema1.html … tema7.html # Temas publicados
├── bibliografia.html       # Referencias y normas citadas
├── search.json             # Índice de búsqueda
├── figuras/                # Figuras del sitio
├── julia/                  # Scripts y resultados de Julia
├── ojs/                    # Recursos observables generados
├── site_libs/              # Dependencias web de Quarto
└── _src/                   # Código fuente editable
    ├── index.qmd
    ├── tema1.qmd … tema7.qmd
    ├── bibliografia.qmd
    ├── _quarto.yml
    ├── ojs/                # Calculadoras, gráficos y controles
    ├── julia/              # Scripts fuente y resultados
    ├── figuras/            # Generador de figuras SVG
    └── tests/              # Pruebas de los motores de cálculo
```

> Los archivos `.html` de `MS/` son producto de Quarto y no se deben editar directamente. Las modificaciones se realizan en `_src/`.

## 🛠️ Tecnología

- **[Quarto](https://quarto.org/)** para generar el sitio desde documentos `.qmd`.
- **HTML, CSS y JavaScript** para la presentación y los interactivos.
- **Observable JS** para controles, cálculos y gráficos dinámicos.
- **Python** con NumPy, SymPy, Matplotlib y Jupyter para verificaciones y generación de figuras.
- **Julia** para cálculos independientes.
- **Node.js** para las pruebas de JavaScript.

## 🔄 Publicación

Los requisitos principales son:

- Quarto
- Node.js
- Julia
- Python 3
- Paquetes Python: Jupyter, NumPy, SymPy y Matplotlib

Desde la raíz del repositorio, el despliegue completo se ejecuta con:

```bash
MS/_src/publicar.sh
```

El script:

1. Ejecuta las pruebas de los motores de cálculo.
2. Renderiza el sitio con Quarto.
3. Copia el resultado generado a `MS/`.
4. Actualiza los metadatos necesarios de la web principal.

Para trabajar sobre el contenido, edita los archivos `_src/*.qmd` y los módulos de `_src/ojs/`. Después ejecuta el script de publicación y revisa los cambios generados.

## ✅ Comprobaciones

```bash
# Pruebas de los módulos JavaScript
cd MS/_src
node --test tests/*.test.mjs

# Pruebas del repositorio principal
cd ../..
python3 generar.py --comprobar
python3 -m pytest -q tests
```

## 📚 Referencias

La bibliografía completa y las normas de ensayo citadas están disponibles en la página de [Bibliografía](https://me1lopig.github.io/MS/bibliografia.html).

## 👤 Autor

**Germán López Pineda** · [GitHub @me1lopig](https://github.com/me1lopig)
