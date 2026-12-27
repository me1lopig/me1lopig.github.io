# Correcciones a las diapositivas de Cálculo de Estructuras

Diferencias entre las diapositivas originales y la web. El número es el de la página del PDF. Ninguna página de la web enlaza este archivo.

## Todo el documento

- Las figuras se han dibujado de nuevo y los textos se han redactado otra vez. No se reproducen las imágenes escaneadas ni las fotografías.

## Tema 1 · Conceptos básicos

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 3 y 9 | Estructuras «de barras, bidimensionales y tridimensionales» en una, y elementos «lineales, superficiales y volumétricos» en la otra | Se usa solo la segunda. Un pórtico espacial también es de barras, y la primera se presta a confusión | Coherencia |
| 5 | La lista de nudos rígidos no incluye los pórticos espaciales, que sí salen en la página 7 | Se añaden | Coherencia |
| 11 | «Materiales elásticos» | Material elástico **y lineal**: es lo que permite superponer | Precisión |
| 11 | «Pequeñas deformaciones» | **Movimientos** pequeños: el equilibrio se plantea en la geometría sin deformar | Precisión |
| 19 | «número de esfuerzos que definen el estado de cada fuerza» | El de cada **barra**. No se incluye la frase | Errata |
| 29 | K y A se presentan juntas, sin condiciones | Se advierte de que A solo existe si la estructura está bien sujeta | Precisión |
| 31 | Falta la ecuación matricial de K, que se anuncia en el texto | Se añade | Omisión |

Se han añadido el recuento de grados de libertad y de hiperestaticidad, el mismo ejemplo resuelto por los dos métodos, la explicación de por qué K es singular sin apoyos y un ejemplo numérico completo.

## Tema 2 · Coordenadas y matrices elementales

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 2 | El índice anuncia el apartado 2.4, Transformación de coordenadas, que no tiene diapositivas | Se desarrolla completo | Omisión |
| 13 | El pie dice «Articulado-Rígido» en la barra Rígido-Articulada | Se nombra cada barra por el extremo articulado | Errata |
| 15 | «Fuerzas en el extremo i» también para el extremo j | Extremos I y J | Errata |
| 17 | Las fuerzas se llaman H, V y M, y en otras páginas N, V y M | P′x, P′y y M para las fuerzas en los extremos. N, V y M se reservan para los esfuerzos | Coherencia |
| 20 y 23 a 25 | «Locales» en matrices de barras horizontales y verticales escritas con símbolos globales | Se separan: locales en 2.3 y globales en 2.4 | Coherencia |
| 21, 24 y 25 | Δ_IX repetido en el vector de movimientos | El segundo es Δ_IY | Errata |
| 22 | En la matriz de la barra espacial, 12I/L³, 6I/L², 4I/L y 2I/L | Falta E en todos los términos de flexión | Error |

Se han añadido la deducción de la matriz desde la flexibilidad del voladizo, la condición de extremo articulado, el efecto del cortante, la barra espacial inclinada y un ejemplo numérico completo.

El símbolo α se usa en las diapositivas para el ángulo, el coeficiente térmico y la matriz cinemática. En la web es el ángulo, y en el tema 4, avisándolo, el coeficiente de dilatación.

## Tema 3 · El método directo de la rigidez

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 4 | «matriz de rigidea» | Rigidez | Errata |
| 5 | k_jj en minúscula en la ecuación de la barra | K_jj | Errata |
| 9 y 10 | El superíndice i es la barra en la página 9, y el subíndice i es un nudo en la 10 | La barra es siempre e, y los nudos, i y j | Coherencia |
| 18 | Se explica cómo agrupar las ecuaciones, pero falta el sistema partido en bloques | Se añade, con las cargas aplicadas sobre los apoyos | Omisión |
| 21 | «El conjunto de la estructura es indeformable» como significado de definida positiva | La estructura sí se deforma: lo que no puede es moverse **sin deformarse** | Precisión |
| 21 | Diagonal dominante como propiedad, aunque avisa de que no siempre se cumple | Se explica aparte: en pórticos no se cumple en general, y en el ejemplo se ve | Precisión |
| 21 | La singularidad se enuncia sin distinguir antes y después de poner los apoyos | Singular sin apoyos, definida positiva con ellos | Precisión |
| 22 | Faltan las ecuaciones de las reacciones y de los esfuerzos | Se añaden | Omisión |

Se han añadido la fórmula del semiancho de banda, una ménsula resuelta a mano, el pórtico de cinco nudos resuelto entero, las comprobaciones de un resultado y las formas de introducir los apoyos en un programa.

## Tema 4 · Cargas y apoyos particulares

| PDF y página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| I, p. 4 | «colocación de un nodo en el punto donde se sitúa el nudo» | Donde se sitúa la **carga** | Errata |
| I, p. 10 | P′ y P se describen como «fuerzas que actúan en las barras» | Son las **fuerzas de empotramiento**, en locales y en globales | Precisión |
| I, p. 12 | «En este estado sólo actúan los movimientos en los nudos» | En los **apoyos** | Errata |
| I, p. 14 | Título «Cargas aplicadas en apoyos» | Movimientos de los apoyos | Errata |
| II, p. 3 | No hay esfuerzos si la temperatura varía linealmente «a lo largo del elemento» | La variación tiene que ser lineal **en el canto** | Precisión |
| II, p. 7 | T = (Ts + Ti)/2 + y (Ts + Ti)/h | El gradiente es (Ts **−** Ti)/h | Error |

Los vectores térmicos de la página 8 del segundo PDF son correctos y se han comprobado con el motor de cálculo.

Se han añadido los valores de las fuerzas de empotramiento con carga repartida y puntual, que las diapositivas dejan a la Resistencia de Materiales, las barras articuladas con carga, las cargas sobre barras inclinadas, una viga resuelta a mano y el pórtico con tres hipótesis.

## Tema 5 · Técnicas complementarias

| PDF y página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| I, p. 13 | En el sistema partido en bloques hay un signo «=» entre K y u | Es un producto | Errata |
| I, p. 16 | Nudos con «un mismo grado de libertad», y «coincidas nudos con barras» | El mismo **número** de grados de libertad. Se redacta de nuevo | Errata |
| I, p. 17 | «en los extremos de los nudos existen rótulas» | En los extremos de las **barras** | Errata |
| II, p. 7 | C_II de r × (n − 1) | De r × (n − **r**) | Errata |
| II, p. 8 | «Suponiendo C_I⁻¹ h = h_I y T_I,II obtenemos» | Falta la definición: T_I,II = −C_I⁻¹ C_II | Omisión |
| II, p. 9 | Primer bloque de K: K_I,II | K_I,I | Errata |

Se han añadido la relación con el módulo de balasto, la matriz de la barra con deslizadera, los multiplicadores de Lagrange, el reparto de una fuerza horizontal entre pilares y el pórtico de cinco nudos resuelto por subestructuras, con un apoyo elástico y con una ligadura.

## Tema 6 · Métodos indirectos

| PDF y página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| I, p. 14 | Con los giros en los extremos, el método de la rigidez solo sirve si no hay desplazamiento transversal | Eso ocurre con giros absolutos. Con los de la página 13, medidos respecto a la cuerda, sirve para cualquier barra | Precisión |
| II, p. 3 a 9 | Título «Matrices estática y **dinámica**», y «estática y dinámica» en el texto de la p. 7 | Estática y **cinemática** | Errata |
| II, p. 5 | Matriz estática del ejemplo: tercera columna (0, 0, 1, −1) | (−1, 1, 0, 0). Un momento en la esquina baja por el pilar hasta el empotramiento y no pasa por la viga | Error |
| II, p. 5 | Segunda columna (1, −1, 1, −1) | (−1, 1, −1, 1), con todos los momentos antihorarios, como en el dibujo de la p. 4 | Error |
| II, p. 6 | La matriz estática se usa en el método de la rigidez y la cinemática en el de la flexibilidad | Al revés, según las fórmulas de las páginas 15 y 19 | Error |
| II, p. 5 y 6 | La estática se escribe con giros en los dos extremos del pilar y la cinemática, con el desplazamiento de la base y un giro. Las coordenadas generales también cambian | Las mismas coordenadas en las dos, para que se cumpla αᵀb = I | Coherencia |
| II, p. 8 y 9 | «Multiplicando por la derecha por F⁻¹» y por u⁻¹ | Un vector no tiene inversa. La igualdad se cumple para cualquier F y cualquier u | Error |
| II, p. 10 | «Contragradencia» | Contragradiencia, como en el índice | Errata |
| II, p. 14 | θ₃ y θ₄ con el superíndice de la barra a | Son de la barra b | Errata |
| II, p. 16 | P* son «las fuerzas equivalentes en los nudos» | Son las **fuerzas de empotramiento**, con el signo del tema 4. Además, faltan las reacciones de la barra biapoyada, que no están en las coordenadas elementales | Precisión |

La primera columna de la matriz de la página 5 y las matrices elementales de la parte I son correctas y se han comprobado.

Se han añadido la comprobación αᵀb = I, el pilar y la viga resueltos por los dos métodos, el asiento de un vínculo, la comparación entre hiperestáticas y su número de condición, la matriz cinemática de una barra con alargamiento y el pórtico de cinco nudos resuelto por los dos métodos.

## Tema 7 · Programación del método

No está en las diapositivas, y todo su contenido es nuevo. El programa se ha comprobado con ocho casos de los temas 3 a 6.

## Tema 8 · Problemas resueltos

No está en las diapositivas. Los enunciados son propios. Los resultados se han comprobado a mano, con el programa del tema 7 y, el código, con diez resultados publicados por otros autores.
