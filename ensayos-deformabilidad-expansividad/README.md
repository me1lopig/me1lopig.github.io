# Ensayos de deformabilidad y expansividad

Simuladores docentes de laboratorio de suelos, con el mismo estilo que el [laboratorio de resistencia](../laboratorio-resistencia/).

| Página | Ensayo |
|---|---|
| `index.html` | Portal: compara los ensayos y ayuda a elegir |
| `edometrico.html` | Edométrico de carga incremental, UNE-EN ISO 17892-5: curva edométrica, σ′p, Cc, Cs, Em, cv y k |
| `hinchamiento-libre.html` | Hinchamiento libre en edómetro, UNE 103601: dos probetas, curva con el tiempo, grado de expansividad y límites del PG-3 |
| `presion-hinchamiento.html` | Presión de hinchamiento en edómetro, UNE 103602: carga hasta el equilibrio, descarga hasta 10 kPa y lectura bajo una cimentación |
| `colapso.html` | Colapso en edómetro, NLT 254 y UNE 103406: carga en seco, inundación, I, Ic, mapa según la compactación y límite del PG-3 |
| `lambe.html` | Ensayo Lambe, UNE 103600: compactación en tres estados de humedad, índice de hinchamiento a las 2 horas y ábaco del cambio potencial de volumen |

## Estructura

```text
ensayos-deformabilidad-expansividad/
├── index.html, edometrico.html, hinchamiento-libre.html, presion-hinchamiento.html, colapso.html, lambe.html
├── tests/              # Pruebas de los motores
└── assets/
    ├── deform.css      # Solo lo propio. La base es ../laboratorio-resistencia/assets/lab.css
    ├── deform.js       # Catálogo de ensayos, navegación, ejes y dibujo de la célula y del aparato Lambe
    ├── edometro.js     # Motor del edométrico, sin interfaz
    ├── hinchamiento.js # Motor del hinchamiento libre, sin interfaz
    ├── presion.js      # Motor de la presión de hinchamiento. Usa los suelos de hinchamiento.js
    ├── colapso.js      # Motor del colapso, sin interfaz
    └── lambe.js        # Motor del ensayo Lambe. Usa los suelos de hinchamiento.js
```

Sin dependencias ni compilación. Necesita la carpeta `laboratorio-resistencia/` al lado, de la que usa estilos, tipografías y utilidades.

Pruebas: `node --test ensayos-deformabilidad-expansividad/tests/*.test.cjs`

Al cambiar un archivo de `assets/`, sube su `?v=` en las páginas HTML y en `laboratorio-virtual/index.html`.

## Alcance

Material didáctico con modelos idealizados. No sustituye un ensayo real ni sirve para dimensionar. De la UNE-EN ISO 17892-5 solo se ha consultado la parte pública, y de las UNE 103600, 103601, 103602 y 103406 y la NLT 254, lo que recogen otras fuentes.
