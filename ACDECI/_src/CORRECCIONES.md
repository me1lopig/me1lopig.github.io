# Correcciones a los apuntes de placas (Bloque II)

Diferencias entre las diapositivas originales (`Bloque_II_Placas.pdf`, 115 páginas) y la web. La página es la del PDF. Ninguna página de la web enlaza este archivo. Se completa con cada tema que se publica.

## Convenios

- Un único sentido para z, la carga y la flecha: positivos hacia abajo. Las diapositivas usan z hacia abajo en los Temas 1 y 2 y hacia arriba en parte del 3 y del 4.
- Espesor siempre `h` (en las diapositivas, `t` y `h`).

## Tema 1 · Conceptos generales

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 14 | En la figura, el incremento de Q_y es (∂Q_y/∂x)·dx | Es (∂Q_y/**∂y**)·**dy** | Errata |
| 20 | En ε_y, el término de membrana es ∂v₀/∂x en la segunda igualdad | Es ∂v₀/**∂y** | Errata |
| 20 | γ_xy = … + 2z·[−∂w/∂x∂y] | Es la derivada **segunda**: −∂²w/∂x∂y | Errata |
| 27 | La teoría es aplicable si la deformada es una superficie desarrollable | También vale con superficies no desarrollables si la flecha es pequeña frente al espesor | Error |

## Tema 2 · Placas rectangulares I

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 32, 33, 48 | M_nt = (M_x − M_y)/2 · sen 2α | −(M_x − M_y)/2 · sen 2α + M_xy · cos 2α: caso general, con t girado 90° de n en el sentido de x a y. Las diapositivas toman t en el sentido contrario | Convenio |
| 41 | V_x = D[…], V_y = D[…] | **−**D[…], coherente con Q_x = −D ∂(Δw)/∂x | Error |
| 43 | V_x = k·w | V_x = **−**k·w en x = a. El resultado final es correcto porque se compensa con el signo de la página 41 | Error |
| 43, 44 | «= 0» al final de las dos condiciones enmarcadas | Sobra | Errata |
| 44 | ∂w/∂x igualado a derivadas terceras de w (las del cortante) | Derivadas **segundas** (las del momento) y signo menos | Error |
| 45 | Viga de borde: EI ∂⁴w/∂x⁴ | EI ∂⁴w/∂**y**⁴, porque la viga va a lo largo del borde x = a | Error |
| 49 | ∂²w/∂x² = f''(y) | f''(**x**) | Errata |

## Tema 3 · Placas rectangulares II

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 57 | Título «Representación mediante el círculo de Mohr» | Corresponde a las series de Fourier | Errata |
| 60 | q_mn = 4/(ab)·∬q dx dy | Faltan sen(mπx/a)·sen(nπy/b) dentro de la integral | Error |
| 61 | cos(nπy/b) en los dos miembros de la ecuación de w_mn | sen(nπy/b) | Errata |
| 61 | sen(mπy/b) en la expresión final de la flecha | sen(**n**πy/b) | Errata |
| 62 | M_xy positivo | Signo **menos**, según la definición de la página 26 | Error |
| 65 | q_mn = 0 si m y n son pares | Basta con que lo sea **uno** de los dos | Error |
| 68 | Q_x y Q_y máximos en las esquinas | Máximos en el **centro de los bordes**; en las esquinas son nulos | Error |
| 71 | Carga puntual: q_mn = 4P/(π⁴ab)·… | 4P/(ab)·… El π⁴ pertenece a la flecha | Error |
| 74, 76, 78 | Sumas de Lévy en todos los valores de m | Solo m **impar** con carga uniforme | Error |

Los pies de página de este tema dicen «Tema 2».

## Tema 4 · Placas circulares

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 82 | El índice anuncia «4.8 Placas circulares bajo carga no axisimétrica» y no hay ninguna diapositiva | Apartado 4.8 redactado de nuevo | Contenido |
| 84, 97 – 101 | Ángulo φ | θ en todo el tema | Convenio |
| 90, 93 | ∂M_rθ/∂r∂θ | ∂**²**M_rθ/∂r∂θ | Errata |
| 101 | Q_φ = −D ∂(Δw)/∂φ | −(D/**r**) ∂(Δw)/∂θ. En la página 96 está bien | Error |
| 103 | Apoyo elástico: +(1−ν)/r²·(…) | Signo **menos**, como el otro término de V_r | Error |
| 106 – 110 | Título «Cargas circulares con flexión axisimétrica» | **Placas** circulares | Errata |
| 111 – 115 | Flecha y z hacia arriba (p = −p₀) | Hacia abajo; cambian los signos de w, M y σ | Convenio |

## Tema 5 · Lecho elástico, placas gruesas y diferencias finitas

Tema nuevo, sin diapositivas originales. Fuentes: Timoshenko y Woinowsky-Krieger, Ventsel y Krauthammer, Westergaard (1926), Terzaghi (1955), Reissner (1945) y Mindlin (1951).

## Tema 6 · Líneas de rotura

Tema nuevo, sin diapositivas originales. Fuentes: Johansen (1962), Hillerborg (1996), Fox (1974), Kennedy y Goodchild (2004), Gilbert y otros (2014) y EN 1992-1-1, 5.6.2.
