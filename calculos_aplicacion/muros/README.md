# Comprobación de muros

Deslizamiento, vuelco y hundimiento de muros de contención de hormigón, de gravedad o en ménsula, según la *Guía de cimentaciones en obras de carretera* (Ministerio de Fomento, 3.ª edición, 2009). Da también los esfuerzos característicos para armar.

> **La Guía está retirada.** El propio Ministerio avisa de que ya no es de obligado cumplimiento: la Orden Circular 1/2019 obliga a proyectar con Eurocódigos los muros de la Red de Carreteras del Estado, y las verificaciones de los capítulos 4, 5 y 6, con coeficientes globales, no deben aplicarse allí. Sirve para revisar muros existentes, predimensionar o aprender. Las acciones y las verificaciones están separadas, para poder añadir el Eurocódigo 7.

**Aplicación web:** <https://me1lopig.github.io/calculos_aplicacion/muros/>. Calcula en el navegador, sin instalar nada y sin enviar datos.

| Archivo | Contenido |
|---|---|
| `index.html`, `assets/` | Aplicación web. `assets/motor.js` es el mismo cálculo en JavaScript y `assets/app.js`, la interfaz |
| `muros.py` | Motor de cálculo. Solo usa la biblioteca estándar de Python |
| `tests/` | Validación |

## Uso en Python

```python
from muros import Acciones, Cimiento, Muro, Relleno, comprobar, informe

muro = Muro(altura=5.4, coronacion=0.35, base=0.55, canto=0.6, puntera=1.0, talon=2.3)
relleno = [Relleno("Relleno", techo=0, gamma=19, gamma_sat=21, phi=32)]
cimiento = Cimiento(gamma=19.5, gamma_sat=21, phi=34, D=0.8)
r = comprobar(muro, relleno, cimiento, Acciones(sobrecarga=10, agua_fallo=4))

print(informe(r))
print(r.cumple, r.critica("deslizamiento").nombre)
print(r.combinaciones[0].esfuerzos["alzado"]["M"])      # kNm/m
```

kN, m, kPa y grados, por metro de muro. Profundidades desde la coronación. `x` crece desde la arista de la puntera hacia el trasdós.

## Qué se comprueba

| Combinación | Acciones | Deslizamiento | Vuelco rígido | Vuelco plástico | Hundimiento |
|---|---|---|---|---|---|
| Casi permanente | G + ψ₂ Q | 1,50 | 2,00 | 1,50 | 3,00 |
| Característica | G + Q | 1,30 | 1,80 | 1,30 | 2,60 |
| Corto plazo, si se da `su` | G + ψ₂ Q, sin drenaje | 1,30 | 1,80 | 1,30 | 2,60 |
| Accidental: fallo del drenaje | G + ψ₁ Q + agua | 1,10 | 1,50 | 1,10 | 2,20 |
| Accidental: sismo | G + ψ₂ Q + sismo | 1,10 | 1,50 | 1,10 | 2,20 |

Son los coeficientes de la tabla 6.9. Con `exigidos="reducidos"` se usan los de la 6.10, solo para obras provisionales o auxiliares, sin riesgo para las personas y con poca importancia económica.

## Hipótesis que conviene tener presentes

- **Plano de empuje.** Con talón, el vertical por su extremo, con el empuje paralelo al terreno. Sin talón, el trasdós, con δ = 2/3 φ. `delta` lo cambia.
- **Capas y cohesión.** La Guía no trata el trasdós estratificado. Aquí la presión de cada capa es K·σ'v − 2c·√K, sin tracciones.
- **Sobrecarga.** Por metro cuadrado de superficie del terreno. Con talón se calcula con ella solo detrás y también encima, y se da el peor resultado. `psi1` y `psi2` valen 1 si no se indican, del lado de la seguridad.
- **Agua.** Hidrostática en el trasdós y subpresión lineal, nula en la puntera. No hay filtración ni agua por encima del plano de apoyo en el lado de la puntera.
- **Sismo.** Mononobe-Okabe con el incremento a 0,6 H e inercia del muro y de las tierras sobre el talón. Sin empuje hidrodinámico. Si el talud no es estable con el sismo, se usa el criterio del Eurocódigo 8-5.
- **Vuelco plástico.** La presión de hundimiento para el retranqueo se calcula con el ancho equivalente de la combinación y la carga horizontal multiplicada por el coeficiente exigido a deslizamiento.
- **Tierras sobre la puntera.** No cuentan como peso; sí como sobrecarga `D` en el hundimiento.
- **Inclinación con cohesión.** No se usa la reducción opcional tg δ* de la Guía, que es favorable.
- **No incluye** estabilidad global, que la Guía exige salvo en terreno llano y firme, ni asientos, armado, compactación, cargas en faja, zapatas inclinadas o suelo reforzado.

## Validación

```bash
python -m pytest calculos_aplicacion/muros/tests              # desde la raíz del repositorio
node --test calculos_aplicacion/muros/tests/*.test.cjs
python calculos_aplicacion/muros/tests/gen_referencia.py      # tras cambiar muros.py
```

Coulomb y Mononobe-Okabe, con una cuña de tanteo; empujes por capas y pesos, con integración numérica; factores de carga, con la tabla 4.6 de la Guía; talud delante, con la definición de la figura 4.7; esfuerzos de la zapata, con el equilibrio del nudo. **Falta contrastar el hundimiento con un caso publicado.**

| Caso [1] | Magnitud | Publicado | Este motor |
|---|---|---|---|
| 19, Coulomb con sobrecarga | Empuje horizontal y vertical | 40,54 y 23,40 kN/m | 40,54 y 23,40 |
| 20, Mononobe-Okabe | Empuje sin y con sismo | 72,25 y 97,05 kN/m | 72,25 y 97,05 |
| 21, muro completo | Deslizamiento, vuelco | 1,51 · 5,22 | 1,51 · 5,22 |
| | Tensiones en la base | 129,3 y 70,5 kPa | 129,3 y 70,5 |
| | Flector del alzado y del talón | 166,4 y **301,8** kNm/m | 166,4 y **125,7** |
| 18, dos capas con cohesión | Empuje | **121,8** kN/m | **134,1** |

Diferencias, por cuentas del libro:

- **21:** en el talón resta la tensión del terreno donde aumenta y toma mal un brazo.
- **18:** al calcular la tensión en la segunda capa usa 19 y no 23,6 kN/m³. Con 19 el motor da 121,8, lo publicado.
- **16:** el empuje coincide, pero cuenta tierras en el canto de la zapata, y el vuelco publicado, 2,54, no es el cociente de sus momentos, 2,74.
- **20:** la fórmula escrita lleva cos² η; el resultado publicado sale con cos η, que es lo correcto.

El motor de JavaScript se compara con el de Python en seis casos. **Si cambias un cálculo, cámbialo en los dos** y regenera la referencia. Al cambiar un archivo `.css` o `.js`, sube su `?v=` en `index.html`.

[1] Navarro Carrasco, S. (2022). [Colección de ejercicios de Geotecnia y cimentaciones](https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5). UPCT. Guía: [PDF del Ministerio](https://cdn.transportes.gob.es/portal-web-transportes/carreteras/normativa_tecnica/08_geologia_geotecnia/0710401.pdf).
