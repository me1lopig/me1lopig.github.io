# Laboratorio Virtual

Aplicación web con catorce simuladores de ensayos de Mecánica de Suelos: <https://me1lopig.github.io/Laboratorio_Virtual/>

| Grupo | Ensayos | Normas |
|---|---|---|
| [`identificacion/`](identificacion/) | Granulometría por tamizado y sedimentación, con clasificación SUCS y AASHTO, y límites de Atterberg | UNE-EN ISO 17892-4 y 17892-12 |
| [`compactacion/`](compactacion/) | Proctor normal y modificado, con grado de compactación en obra, e índice CBR | UNE 103500, UNE 103501 y UNE 103502 |
| [`agua/`](agua/) | Permeabilidad con carga constante, con carga variable y con pared flexible | UNE-EN ISO 17892-11 |
| [`resistencia/`](resistencia/) | Compresión simple, compresión confinada, triaxial UU, CU y CD, y corte directo | UNE-EN ISO 17892-7, 17892-8, 17892-9 y 17892-10 |
| [`deformabilidad/`](deformabilidad/) | Edométrico, hinchamiento libre, presión de hinchamiento, colapso y Lambe | UNE-EN ISO 17892-5, UNE 103601, UNE 103602, NLT 254 y UNE 103406, UNE 103600 |

Es independiente: HTML, CSS y JavaScript sin dependencias ni compilación, y sin archivos de fuera de esta carpeta. Se puede copiar entera a otro servidor, o abrir `index.html` sin conexión.

Enlaces directos a cada modalidad del triaxial: `resistencia/triaxial.html#uu`, `#cu` y `#cd`. A la pared flexible en permeabilidad: `agua/permeabilidad.html#flexible`.

## Manual de uso

[`manual/manual-laboratorio-virtual.pdf`](manual/manual-laboratorio-virtual.pdf), enlazado desde la portada: manejo común, una guía por ensayo, prácticas y solución de problemas.

## Estructura

```text
Laboratorio_Virtual/
├── index.html          # Portal: los cinco grupos y la tabla de parámetros
├── assets/
│   ├── lab.css, fonts/ # Colores, tipografía (Fira Sans, licencia OFL) y componentes comunes
│   ├── lab.js          # Catálogo de resistencia, navegación, prensa, ejes, diálogos y descargas
│   └── portal.js       # Grupos, y qué ensayo da cada parámetro
├── identificacion/     # Páginas de los ensayos
│   └── assets/         # ident.js: catálogo, navegación y dibujos de los equipos
│                       # Motores sin interfaz: granulometria y atterberg
├── compactacion/       # Páginas de los ensayos. assets/: compact.js, con catálogo y dibujos, y los motores proctor y cbr
├── agua/               # Página de la permeabilidad. assets/: agua.js, con catálogo y dibujos, y el motor permeabilidad
├── resistencia/        # Páginas de los ensayos. assets/: motores simple, confinada, triaxial y corte
├── deformabilidad/     # Páginas de los ensayos
│   └── assets/         # deform.js: catálogo, ejes, célula y aparato Lambe. deform.css: estilo propio
│                       # Motores sin interfaz: edometro, hinchamiento, presion, colapso y lambe
├── manual/             # Manual de uso en PDF
└── tests/              # Motores, portal, enlaces, versiones y redirecciones
```

## Pruebas

```bash
node --test Laboratorio_Virtual/tests/*.test.cjs
```

Se ejecutan solas en GitHub en cada cambio. Los catorce ensayos tienen el cálculo en un motor sin interfaz, con sus propias pruebas. El triaxial se contrasta además con fichas de laboratorio publicadas.

## Añadir un ensayo

1. Crea su página en la carpeta del grupo.
2. Añade una entrada a `ENSAYOS`: `identificacion/assets/ident.js` para identificación, `compactacion/assets/compact.js` para compactación, `agua/assets/agua.js` para agua en el suelo, `assets/lab.js` para resistencia, `deformabilidad/assets/deform.js` para deformabilidad. Aparece en el portal, en la navegación y en las tablas.
3. Añade su parámetro en `PARAMETROS` (`assets/portal.js`). Las pruebas avisan si falta.
4. Añade su dibujo en `DIB`, en el `index.html` del grupo y en el del portal.

Al cambiar un archivo `.css` o `.js`, sube su `?v=` en todas las páginas. Las pruebas avisan si alguna se queda atrás.

## Direcciones antiguas

`laboratorio-resistencia/` y `ensayos-deformabilidad-expansividad/` solo contienen redirecciones a esta carpeta, para no romper enlaces ya compartidos.

## Alcance

Material didáctico con modelos idealizados. No sustituye un ensayo real, no certifica cumplimiento de norma y no sirve para dimensionar. Las normas UNE y NLT no se han consultado completas: cada página indica de dónde sale cada dato.
