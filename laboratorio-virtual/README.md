# Laboratorio Virtual

Entrada común a los simuladores de ensayos de Mecánica de Suelos: <https://me1lopig.github.io/laboratorio-virtual/>

| Grupo | Carpeta | Ensayos |
|---|---|---|
| Resistencia | [`laboratorio-resistencia/`](../laboratorio-resistencia/) | Compresión simple, compresión confinada, triaxial y corte directo |
| Deformabilidad y expansividad | [`ensayos-deformabilidad-expansividad/`](../ensayos-deformabilidad-expansividad/) | Edométrico, hinchamiento libre, presión de hinchamiento, colapso y Lambe |

Cada grupo conserva su carpeta, su portal y sus direcciones. Esta página solo los reúne.

## Estructura

```text
laboratorio-virtual/
├── index.html          # Portal: los dos grupos y la tabla de parámetros
├── assets/portal.js    # Grupos, y qué ensayo da cada parámetro
├── assets/img/favicon.svg
└── tests/              # Comprueba que los enlaces y los catálogos cuadran
```

Los ensayos se leen de `ENSAYOS`, en `laboratorio-resistencia/assets/lab.js` y en `ensayos-deformabilidad-expansividad/assets/deform.js`. Al añadir uno en su catálogo aparece aquí. Solo hay que sumar a mano:

1. Su parámetro, en `PARAMETROS` (`assets/portal.js`). Las pruebas avisan si falta.
2. Su dibujo, en `DIB` (`index.html`).

Pruebas: `node --test laboratorio-virtual/tests/portal.test.cjs`
