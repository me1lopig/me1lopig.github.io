# me1lopig.github.io

Web personal de **Germán López Pineda**: ingeniería geotécnica, herramientas de cálculo en Python/Streamlit, datos e IA.

Publicada en <https://me1lopig.github.io> con GitHub Pages.

## Tecnología

HTML, CSS y JavaScript sin compilación ni dependencias locales. El archivo `.nojekyll` indica a GitHub Pages que publique los archivos tal cual, sin pasar por Jekyll.

Recursos externos:

- Fuentes [Sora y Outfit](https://fonts.google.com) (Google Fonts).
- [marked](https://marked.js.org) y [DOMPurify](https://github.com/cure53/DOMPurify) (jsDelivr), solo en la página de artículo, para convertir el Markdown de los posts de forma segura.
- API pública de GitHub para la lista de repositorios (sin autenticación, 60 peticiones/hora por visitante; la respuesta se guarda 10 minutos en la sesión del navegador).

## Estructura

```text
.
├── index.html               # Inicio
├── proyectos/index.html     # Catálogo de apps + todos los repos (API de GitHub)
├── blog/
│   ├── index.html           # Lista de artículos
│   ├── articulo.html        # Plantilla que muestra un artículo (?a=slug)
│   ├── articulos.json       # Índice de artículos
│   └── posts/*.md           # Artículos en Markdown
├── investigacion/index.html # Líneas de trabajo, publicaciones y charlas
├── 404.html
├── data/
│   ├── proyectos.json       # Catálogo de proyectos
│   └── investigacion.json   # Publicaciones y charlas
└── assets/
    ├── css/style.css
    ├── js/app.js
    └── img/                 # favicon.svg, og.png (imagen para redes)
```

## Cómo actualizar el contenido

### Añadir un proyecto

Añade un objeto a `data/proyectos.json`:

```json
{
  "nombre": "Nombre de la app",
  "categoria": "Cimentaciones",
  "descripcion": "Qué hace, en una o dos frases.",
  "tecnologias": ["Python", "Streamlit"],
  "repo": "https://github.com/me1lopig/...",
  "demo": "https://....streamlit.app",
  "destacado": true
}
```

- `demo` vacío (`""`) oculta el botón de la app.
- `destacado: true` lo muestra también en la portada (conviene que sean 6).
- `texto_demo` (opcional) cambia el texto del botón, por ejemplo `"Ver la web"`.
- Las categorías de los filtros se crean solas a partir del campo `categoria`.

### Publicar un artículo

1. Escribe el artículo en Markdown en `blog/posts/mi-articulo.md` (sin título: se toma del índice).
2. Añádelo al principio de `blog/articulos.json`:

```json
{
  "slug": "mi-articulo",
  "titulo": "Título del artículo",
  "fecha": "2027-01-15",
  "resumen": "Una o dos frases.",
  "etiquetas": ["Geotecnia"]
}
```

El `slug` solo puede tener minúsculas, números y guiones, y debe coincidir con el nombre del archivo `.md`.

### Publicaciones y charlas

Rellena `data/investigacion.json`. Mientras una lista esté vacía, su apartado no aparece en la web.

```json
{
  "publicaciones": [
    {
      "titulo": "Título",
      "autores": "G. López Pineda, ...",
      "medio": "Revista o congreso",
      "anio": 2027,
      "doi": "https://doi.org/...",
      "resumen": "Opcional"
    }
  ],
  "charlas": [
    { "titulo": "Título", "evento": "Evento", "fecha": "2027-03-10", "enlace": "" }
  ]
}
```

### Cabecera y pie

La cabecera, el menú y el pie se repiten en cada página HTML. Si cambias el menú, cámbialo en las seis páginas (`index.html`, `proyectos/`, `blog/index.html`, `blog/articulo.html`, `investigacion/`, `404.html`).

## Probar en local

Los datos se cargan con `fetch`, así que hace falta un servidor (abrir el archivo con doble clic no funciona):

```bash
python3 -m http.server 8000
```

y abre <http://localhost:8000>.
