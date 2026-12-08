# 📚 me1lopig.github.io

Directorio de los repositorios públicos de **Germán López Pineda**, clasificados por área temática.

🌐 **Web:** <https://me1lopig.github.io>

## ✨ Qué incluye

- 🗂️ **61 repositorios públicos** agrupados en 9 áreas: geotecnia y cimentaciones, taludes, datos del terreno y cartografía, estructuras y MEF, matemáticas, ciencia de datos e IA, desarrollo web, C++ y cursos.
- 📝 Descripción de cada repositorio basada en su `README.md`.
- ⭐ Selección de proyectos destacados.
- 🔎 Buscador sin distinción de tildes, filtros por área y lenguaje, orden por área, fecha o nombre, y opción para ocultar forks.
- 🔗 Enlaces al código y, cuando existen, a las aplicaciones en línea.
- 🧭 Sección «Otros sitios» con enlaces a Cálculo de Estructuras y El laberinto de Falken.

## 🗂️ Estructura

```text
.
├── index.html              # Directorio (HTML pre-renderizado)
├── 404.html
├── repos.json              # Datos de los repositorios en JSON
├── sitemap.xml             # Mapa del sitio (las 15 páginas)
├── robots.txt
├── laberinto-de-falken/    # El laberinto de Falken: guía de herramientas de cálculo científico
├── calculo-estructuras/    # Cálculo de Estructuras: material docente
├── assets/
│   ├── css/style.css
│   ├── js/directorio.js    # Búsqueda y filtros
│   └── img/                # favicon.svg, og.png
└── .nojekyll               # Publica los archivos tal cual en GitHub Pages
```

## 🧭 El laberinto de Falken

La carpeta `laberinto-de-falken/` contiene una guía de herramientas para el cálculo científico (antes en Google Sites), publicada en <https://me1lopig.github.io/laberinto-de-falken/>. Tiene su propio [README](laberinto-de-falken/README.md).

## 🏗️ Cálculo de Estructuras

La carpeta `calculo-estructuras/` contiene el material docente de cálculo de estructuras y geotecnia (antes en Google Sites), publicado en <https://me1lopig.github.io/calculo-estructuras/>. Tiene su propio [README](calculo-estructuras/README.md).

## 🛠️ Tecnología

HTML, CSS y JavaScript sin dependencias ni compilación. Las tarjetas están en el propio HTML, así que la web funciona y se indexa aunque JavaScript esté desactivado; el script solo añade la búsqueda y los filtros. Fuentes Sora y Outfit de Google Fonts.

## 🔄 Actualizar el directorio

Las fichas se generan a partir de los repositorios y sus README. Para añadir o cambiar uno a mano, edita en `index.html` la tarjeta (`<article class="tarjeta">`) del área correspondiente y su entrada en `repos.json`. Si añades una página nueva, añádela también a `sitemap.xml`.

## 👤 Autor

**Germán López Pineda** · [GitHub @me1lopig](https://github.com/me1lopig)
