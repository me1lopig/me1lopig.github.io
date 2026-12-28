# 🧪 Laboratorio de resistencia

Portal docente con simuladores de ensayos de resistencia de suelos, publicado en:

🌐 **[me1lopig.github.io/laboratorio-resistencia](https://me1lopig.github.io/laboratorio-resistencia/)**

## ✨ Contenido

| Página | Ensayo |
|---|---|
| `index.html` | Portal: compara las probetas y ayuda a elegir ensayo |
| `compresion-simple.html` | Compresión simple con perfil frágil, intermedio o dúctil |
| `compresion-confinada.html` | Compresión simple confinada, comparable con la misma probeta sin confinar |
| `corte-directo.html` | Corte directo consolidado y drenado (CD) en caja, para suelos arcillosos o con alto contenido de finos, con velocidad máxima de corte, dilatancia y ajuste de c′ y φ′ |
| `triaxial.html` | Triaxial UU, CU y CD: simulación, interpretación de lecturas propias y casos publicados |

Enlaces directos a cada modalidad: `triaxial.html#uu`, `triaxial.html#cu` y `triaxial.html#cd`.

## 🗂️ Estructura

```text
laboratorio-resistencia/
├── index.html, compresion-simple.html, compresion-confinada.html, triaxial.html, corte-directo.html
├── tests/          # Pruebas del motor de corte directo
└── assets/
    ├── lab.css     # Colores, tipografía y componentes comunes
    ├── corte.js    # Motor de cálculo del corte directo, sin interfaz
    ├── lab.js      # Catálogo de ensayos, navegación, prensa, ejes, diálogos y descargas
    └── fonts/      # Fira Sans (licencia OFL)
```

HTML, CSS y JavaScript sin dependencias ni compilación. Funciona sin conexión abriendo `index.html`.

Pruebas: `node --test laboratorio-resistencia/tests/corte.test.cjs`

## 🔄 Al cambiar `lab.css`, `lab.js` o `corte.js`

Sube el número de versión (ahora `lab.js?v=5` y `?v=4` en los demás) en **todas** las páginas HTML, incluidas las de `ensayos-deformabilidad-expansividad/` y `laboratorio-virtual/`. Así los navegadores no mezclan páginas nuevas con archivos antiguos guardados en caché.

## ➕ Añadir un ensayo

1. Crea su página enlazando `assets/lab.css` y `assets/lab.js`.
2. Añade una entrada a `ENSAYOS` en `assets/lab.js`: aparece en la navegación, las tarjetas y la tabla.
3. Si quieres su dibujo animado en el portal, defínelo en `DIB`, dentro de `index.html`.

## ⚠️ Alcance

Material didáctico con modelos idealizados. No sustituye un ensayo real, no certifica cumplimiento de norma y no sirve para dimensionar.
