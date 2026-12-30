# 📐 Cálculo Matricial de Estructuras

[![Sitio web](https://img.shields.io/badge/Sitio-web-blue?style=for-the-badge)](https://me1lopig.github.io/CME/)
[![Quarto](https://img.shields.io/badge/Hecho%20con-Quarto-39729E?style=for-the-badge&logo=quarto&logoColor=white)](https://quarto.org/)
[![Licencia CC BY-SA 4.0](https://img.shields.io/badge/Apuntes-CC%20BY--SA%204.0-green?style=for-the-badge)](https://creativecommons.org/licenses/by-sa/4.0/deed.es)
[![Licencia MIT](https://img.shields.io/badge/C%C3%B3digo-MIT-yellow?style=for-the-badge)](LICENSE.txt)

**Apuntes interactivos de cálculo matricial de estructuras de barras**, desde los conceptos fundamentales hasta la programación del método directo de la rigidez.

🌐 **[Consultar la web](https://me1lopig.github.io/CME/)**

---

## ✨ Contenido

Los materiales cubren ocho temas con explicaciones paso a paso, ejemplos, figuras, gráficos interactivos, ejercicios y código.

| Tema | Contenido |
|---:|---|
| **1** | Conceptos básicos, grados de libertad y matrices de rigidez y flexibilidad |
| **2** | Coordenadas locales y globales y matrices elementales |
| **3** | Método directo de la rigidez: ensamblaje, apoyos y esfuerzos |
| **4** | Cargas en barras, movimientos de apoyos y efectos térmicos |
| **5** | Apoyos inclinados y elásticos, condensación, rótulas y ligaduras |
| **6** | Métodos indirectos de rigidez y flexibilidad |
| **7** | Programación del método en Python, Julia y MATLAB/Octave |
| **8** | Problemas resueltos con CALFEM para vigas, celosías y pórticos |

## 🧰 Herramientas incluidas

- 📊 **Interactivos de navegador** realizados con JavaScript y Observable JS.
- 🐍 **Ejemplos en Python**, incluidos programas propios y problemas con CALFEM.
- 🔴 **Ejemplos en Julia** para ejecutar y comparar con MATLAB/Octave.
- 📈 **Figuras y resultados reproducibles** generados desde los archivos fuente.
- 🔍 **Cuestionarios y ejercicios** con datos aleatorios y comprobación automática.
- 🌙 **Temas claro y oscuro**, navegación lateral, índice y búsqueda.

## 🗂️ Estructura del directorio

```text
CME/
├── index.html                 # Versión renderizada de la portada
├── tema1.html … tema8.html    # Páginas renderizadas de los temas
├── bibliografia.html          # Bibliografía
├── licencia.html              # Licencia y forma de citar
├── search.json                # Índice de búsqueda
├── _src/                      # Fuentes editables del proyecto Quarto
│   ├── *.qmd                  # Contenido escrito de cada página
│   ├── _quarto.yml            # Configuración y navegación del sitio
│   ├── ojs/                   # Motores, gráficos y componentes interactivos
│   ├── python/                # Código Python y ejemplos
│   ├── julia/                 # Código Julia
│   ├── octave/                # Código MATLAB/Octave
│   ├── figuras/               # Generador de figuras
│   ├── tests/                 # Pruebas de JavaScript
│   └── publicar.sh            # Renderizado y publicación
├── figuras/                   # Recursos gráficos publicados
├── python/                    # Copias publicadas de los scripts Python
├── julia/                     # Copias publicadas de los scripts Julia
├── octave/                    # Copias publicadas de los scripts MATLAB/Octave
└── LICENSE.txt                # Licencia MIT del código
```

> [!IMPORTANT]
> Edita los archivos de `_src/` y los recursos fuente. Los `.html` publicados se generan automáticamente y no conviene modificarlos a mano.

## 🚀 Uso

No es necesario instalar dependencias para consultar los apuntes:

1. Abre [me1lopig.github.io/CME](https://me1lopig.github.io/CME/).
2. Selecciona un tema en el menú o la barra lateral.
3. Usa los deslizadores y botones de los interactivos para modificar los datos.
4. Amplía las figuras o descarga gráficos y resultados cuando esté disponible.

### 🌐 Visualización local

Los archivos renderizados pueden abrirse directamente desde `CME/`, aunque se recomienda servir el directorio para evitar restricciones del navegador:

```bash
python3 -m http.server 8000 --directory CME
```

Abre <http://localhost:8000/>.

## 🛠️ Desarrollo

El sitio se construye con [Quarto](https://quarto.org/). Los requisitos principales son **Quarto**, **Node.js**, **Python 3**, Jupyter y NumPy.

Desde la raíz del repositorio:

```bash
# Regenera las figuras
python3 CME/_src/figuras/generar_figuras.py

# Ejecuta los scripts de Julia
CME/_src/julia/ejecutar.sh

# Ejecuta los scripts de MATLAB/Octave
CME/_src/octave/ejecutar.sh

# Ejecuta las pruebas, renderiza el sitio y actualiza CME/
CME/_src/publicar.sh
```

Las pruebas del motor interactivo también pueden ejecutarse por separado:

```bash
cd CME/_src
node --test tests/*.test.mjs
```

## 📦 Tecnologías

- **Quarto** y HTML para la publicación.
- **JavaScript / Observable JS** para el cálculo y los interactivos.
- **Python** para ejemplos y generación de figuras.
- **Julia**, **MATLAB / Octave** para programas equivalentes.
- **MathJax** para la notación matemática.
- **Node.js** para las pruebas automatizadas.

## ⚖️ Licencia

- **Textos, figuras, ejercicios y problemas:** [Creative Commons Atribución-CompartirIgual 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es).
- **Código:** [MIT](LICENSE.txt).

Consúltese [licencia.html](https://me1lopig.github.io/CME/licencia.html) para las condiciones completas y el formato de citación.

## 👤 Autor

**Germán López Pineda**

Los apuntes parten de las transparencias del autor y han sido elaborados con apoyo de inteligencia artificial.
