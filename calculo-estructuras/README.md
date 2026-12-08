# 🏗️ Cálculo de Estructuras

Material docente de **Germán López Pineda** (Área de Mecánica de los Medios Continuos y Teoría de Estructuras, Departamento de Mecánica, Universidad de Córdoba): docencia, apuntes, vídeos, software y normativa de estructuras e ingeniería del terreno.

🌐 **Web:** <https://me1lopig.github.io/calculo-estructuras/>

## 🗂️ Estructura

```text
.
├── index.html        # Inicio: qué es la ingeniería estructural y secciones
├── docencia/         # Asignaturas por curso con guía docente y Moodle
├── apuntes/          # Apuntes propios, herramientas MATLAB y prontuarios
├── videos/           # Vídeos de conceptos estructurales, Ansys, APDL y MATLAB
├── software/         # Programas comerciales y libres de cálculo
├── normativa/        # Código Estructural, CTE, NCSE-02 y guías de geotecnia
├── enlaces/          # Universidades, sociedades y recursos
├── sobre-mi/         # Trayectoria, publicaciones y contacto
└── assets/
    ├── css/style.css
    ├── js/main.js    # Menú móvil, correo protegido y vídeos con carga diferida
    └── img/          # favicon.svg, celosia.svg y fotos de la portada
```

## 🛠️ Tecnología

HTML, CSS y JavaScript sin dependencias, con la misma línea visual que [me1lopig.github.io](https://me1lopig.github.io/) y [El laberinto de Falken](https://me1lopig.github.io/laberinto-de-falken/). Los vídeos de YouTube solo se cargan al pulsar reproducir, desde `youtube-nocookie.com`.

## ✏️ Mantenimiento

- **Nuevo curso:** en `docencia/index.html`, copia un bloque `<article class="curso-anio">`, cambia el año y los enlaces a las guías y mueve la clase `actual` y la insignia «Curso actual» al nuevo curso.
- **Nuevo vídeo:** copia un `<article class="video">` y sustituye el identificador de YouTube en los tres sitios donde aparece (miniatura, `data-video` y enlace).
- **Normativa:** revisa periódicamente que los documentos siguen vigentes y actualiza la fecha «Revisado en…» del pie.

Sustituye al antiguo sitio de Google Sites `sites.google.com/view/calculoestructuras`.
