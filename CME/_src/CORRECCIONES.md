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

## Detectadas en los demás temas (se aplicarán al hacer cada uno)

| Tema y página | En las diapositivas | Corrección | Tipo |
|---|---|---|---|
| 2, p. 22 | En la matriz de la barra espacial, 12I/L³, 6I/L², 4I/L y 2I/L | Falta E en todos los términos de flexión | Error |
| 2, p. 2 | El índice anuncia el apartado 2.4, Transformación de coordenadas | No tiene diapositivas. Se desarrollará | Omisión |
| 4 (II), p. 7 | T = (Ts + Ti)/2 + y (Ts + Ti)/h | El gradiente es (Ts **−** Ti)/h | Error |
| 5 (II), p. 7 | C_II de r × (n − 1) | De r × (n − **r**) | Errata |
| 5 (II), p. 9 | Primer bloque de K: K_I,II | K_I,I | Errata |
| 6 (II), p. 5 | Matriz estática del ejemplo | No cumple el equilibrio con los sentidos del dibujo: un momento en la esquina debe llegar al empotramiento | Error |
| 6 (II), p. 6 | La matriz estática se usa en el método de la rigidez y la cinemática en el de la flexibilidad | Es al revés, según las propias fórmulas de las páginas 15 y 19 | Error |
| 6 (II), p. 8 y 9 | «Multiplicando por la derecha por F⁻¹» y por u⁻¹ | Un vector no tiene inversa. La igualdad se cumple para cualquier F y cualquier u | Error |
