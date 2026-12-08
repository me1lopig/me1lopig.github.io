# 🧭 El laberinto de Falken

Guía de herramientas para el cálculo científico: entornos de programación, sistemas de cálculo, computación cuántica y distribuciones Linux. Cada herramienta tiene una ficha breve con qué es, qué licencia tiene, cuándo conviene usarla y un enlace a su web oficial.

🌐 **Web:** <https://me1lopig.github.io/laberinto-de-falken/>

## 🗂️ Estructura

```text
.
├── index.html                      # Inicio: secciones y conceptos básicos
├── entornos-de-programacion/       # IDE, entornos científicos y lenguajes
├── sistemas-de-computacion/        # MATLAB, Mathematica y alternativas libres
├── computacion-cuantica/           # Qiskit, QDK, Cirq, PennyLane, pyQuil, ProjectQ
├── distribuciones-linux/           # AIMS Desktop, Fedora Scientific/Astronomy, CAELinux
├── acerca-de/                      # Propósito del sitio, autor y contacto
└── assets/
    ├── css/style.css
    ├── js/main.js                  # Menú móvil y correo protegido
    └── img/                        # favicon.svg, laberinto.svg
```

## 🛠️ Tecnología

HTML, CSS y JavaScript sin dependencias ni compilación, con la misma línea visual que [me1lopig.github.io](https://me1lopig.github.io/). Vive en la carpeta `laberinto-de-falken/` del repositorio de la web personal. Todos los enlaces internos son relativos, así que funciona igual en local o si algún día se mueve a un repositorio propio.

## ✏️ Añadir o editar una herramienta

Cada herramienta es un bloque `<article class="ficha">` dentro de la página de su sección. Copia una ficha existente y cambia el nombre, las etiquetas (`insignia-libre`, `insignia-pago`, `insignia-inactiva`), la descripción, el «Cuándo usarlo» y los enlaces. Si una herramienta deja de mantenerse, añade la clase `ficha-inactiva` y un aviso `ficha-aviso` en lugar de borrarla.

Al revisar el contenido, actualiza la fecha «Contenido revisado en…» del pie de cada página.

## 👤 Autor

**Germán López Pineda** · [GitHub @me1lopig](https://github.com/me1lopig)

Sustituye al antiguo sitio de Google Sites `sites.google.com/view/laberintodefalken`.
