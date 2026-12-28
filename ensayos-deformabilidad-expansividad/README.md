# Ensayos de deformabilidad y expansividad

Simuladores docentes de laboratorio de suelos, con el mismo estilo que el [laboratorio de resistencia](../laboratorio-resistencia/).

| Página | Ensayo |
|---|---|
| `index.html` | Abre el edométrico. Será el portal cuando haya más ensayos |
| `edometrico.html` | Edométrico de carga incremental, UNE-EN ISO 17892-5: curva edométrica, σ′p, Cc, Cs, Em, cv y k |

## Estructura

```text
ensayos-deformabilidad-expansividad/
├── index.html, edometrico.html
├── tests/              # Pruebas del motor
└── assets/
    ├── deform.css      # Solo lo propio. La base es ../laboratorio-resistencia/assets/lab.css
    ├── deform.js       # Navegación, ejes y dibujo de la célula
    └── edometro.js     # Motor de cálculo, sin interfaz
```

Sin dependencias ni compilación. Necesita la carpeta `laboratorio-resistencia/` al lado, de la que usa estilos, tipografías y utilidades.

Pruebas: `node --test ensayos-deformabilidad-expansividad/tests/edometro.test.cjs`

Al cambiar un archivo de `assets/`, sube su `?v=` en las páginas HTML.

## Alcance

Material didáctico con modelos idealizados. No sustituye un ensayo real ni sirve para dimensionar. De la norma solo se ha consultado la parte pública: equipo, dimensiones y definiciones.
