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
├── repos.json              # ⭐ Única fuente de datos: áreas, repositorios, sitios y excluidos
├── generar.py              # Genera index.html, 404.html y sitemap.xml a partir de repos.json
├── index.html              # Generado: directorio (HTML pre-renderizado)
├── 404.html                # Generado
├── sitemap.xml             # Generado: todas las páginas index.html
├── robots.txt
├── tests/                  # Pruebas del generador (pytest)
├── .github/workflows/
│   ├── comprobar.yml       # En cada push/PR: ficheros al día y pruebas
│   └── actualizar.yml      # Cada lunes: sincroniza con GitHub y abre un PR
├── laberinto-de-falken/    # El laberinto de Falken: guía de herramientas de cálculo científico
├── calculo-estructuras/    # Cálculo de Estructuras: material docente
├── calculos_aplicacion/    # Aplicaciones de cálculo: pantallas, muros de contención, taludes, taludes en roca y zapatas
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

## 📐 Cálculos de aplicación

La carpeta `calculos_aplicacion/` contiene cinco apps académicas de cálculo geotécnico: zapatas, muros de contención, pantallas, taludes y taludes en roca, con portada en <https://me1lopig.github.io/calculos_aplicacion/>. Están en desarrollo y **no deben usarse en cálculos profesionales**. Cada una tiene su propio README.

## 🛠️ Tecnología

HTML, CSS y JavaScript sin dependencias ni compilación. Las tarjetas están en el propio HTML, así que la web funciona y se indexa aunque JavaScript esté desactivado; el script solo añade la búsqueda y los filtros. Los iconos se definen una sola vez (`<symbol>`) y se reutilizan con `<use>`. El generador solo usa la biblioteca estándar de Python. Fuentes Sora y Outfit de Google Fonts.

## 🔄 Actualizar el directorio

`index.html`, `404.html` y `sitemap.xml` **no se editan a mano**: se generan desde `repos.json`.

```bash
python3 generar.py                # regenera los ficheros
python3 generar.py --comprobar    # comprueba que están al día (lo hace también GitHub Actions)
python3 generar.py --actualizar   # sincroniza antes repos.json con GitHub (necesita GITHUB_TOKEN)
python3 -m pytest -q tests        # pruebas
```

Tareas habituales, todas en `repos.json` y seguidas de `python3 generar.py`:

- **Cambiar la descripción, el área o los enlaces de un repositorio**: edita su entrada en `repositorios` (`desc`, `cat`, `demos`, `lenguajes`).
- **Destacar un repositorio**: pon `"destacado": true`.
- **Quitar un repositorio de la web**: borra su entrada y añade su nombre a `excluidos` para que la sincronización no lo vuelva a proponer.
- **Nueva área**: añádela a `areas` con `id`, `nombre`, `descripcion` e `icono` (contenido SVG en una rejilla de 24×24).
- **Nuevo sitio en el dominio**: añádelo a `sitios`. Sus páginas `index.html` entran solas en el sitemap.

Los recuentos (repositorios, áreas, lenguajes, año de inicio) se calculan solos.

### Sincronización automática

Cada lunes, `actualizar.yml` consulta la API de GitHub y, si hay cambios:

- actualiza la fecha del último push y si el repositorio es un fork;
- quita los repositorios que se han borrado o han pasado a privados;
- añade los nuevos a `pendientes`, que **no se publican** hasta que les asignes área y descripción y los muevas a `repositorios` (o los añadas a `excluidos`).

Después regenera la web, pasa `--comprobar` y las pruebas y, si todo va bien, **sube los cambios directamente a `main`** y pide a GitHub Pages que publique. Salvaguardas:

- Si se quitarían más de 3 repositorios de una vez (por ejemplo, por un fallo de la API), no publica: abre un pull request para revisarlo.
- Si aparecen repositorios nuevos, abre una incidencia (*issue*) «Repositorios nuevos pendientes de clasificar» para avisar.

El resumen de cada ejecución se ve en la pestaña *Actions*, donde también se puede lanzar a mano (*Run workflow*).

## 👤 Autor

**Germán López Pineda** · [GitHub @me1lopig](https://github.com/me1lopig)
