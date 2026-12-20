# Correcciones a los apuntes de Mecánica de Suelos

Diferencias entre las diapositivas originales (`Apuntes_de_Mecanica_de_Suelos.pdf`) y la web. La página es la del PDF. Ninguna página de la web enlaza este archivo.

## Documento completo

- El PDF tiene 550 páginas, pero desde la 291 repite el contenido desde el principio.

## Tema 1 · Constitución y propiedades físicas

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 271 | Límites de tamaño atribuidos al USGS | La serie 0,002 – 0,06 – 2 – 60 mm es la del MIT y las normas británicas, y también la de la tabla D.1 del CTE DB SE-C | Atribución |
| 272 | S = r_máx / r_mín | Subíndices completos: r_máx es el mayor círculo **inscrito** y r_mín el menor **circunscrito**. Leída como «radio mayor entre radio menor» daría valores superiores a 1 | Aclaración |
| 278 | Compacidad definida como «relación entre el volumen de las partículas sólidas y el volumen aparente» | Esa definición no corresponde a la fórmula que la acompaña, (e_máx − e)/(e_máx − e_mín), que es la densidad relativa y la que se usa | Error |
| 285 | S_r = w·γ_s/e = w·γ_d/n | Solo vale con pesos específicos relativos al del agua. En kN/m³ hay que dividir por γ_w | Aclaración |
| 286 | UNE 103 300 | Sustituida por UNE-EN ISO 17892-1 | Norma |
| 287 | ASTM D2922 y D3017 | Sustituidas por ASTM D6938. Se añade UNE 103900 | Norma |
| 288 | «Cesio-173» | **Cesio-137** | Error |

## Tema 2 · Identificación y clasificación

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 3, 21, 24 | UNE 103101, 103102, 103103 y 103104 | Se citan las partes 4 y 12 de la UNE-EN ISO 17892. El CTE sigue citando las antiguas | Norma |
| 4 | Ley de Stokes: la velocidad de caída es «proporcional a su diámetro» | Es proporcional al **cuadrado** del diámetro, como indica la fórmula de la página 8 | Error |
| 23 | Cono de la BS 1377 de 60 g y 60° | La BS 1377 usa un cono de **80 g y 30°** con 20 mm de penetración. El de 60 g y 60° es el escandinavo, con 10 mm. La ISO 17892-12 admite los dos | Error |
| 26 – 27 | Dos tablas de consistencia según el índice de fluidez con límites distintos | Una sola tabla, coherente con I_F + I_C = 1. Se usan los límites de I_C | Coherencia |
| 35 | Límite líquido alto (> 50) → L; bajo (< 50) → H | Están **intercambiados**: alto → **H**, bajo → **L**, como en la página 36 | Error |
| 126 | S_t = q_u(remoldeado)/q_u(inalterado) | Está **invertida**: S_t = q_u(inalterado)/q_u(amasado), como dice el texto de la misma página | Error |

### Contenido no incluido en el tema 2

- Páginas 44 a 46, clasificaciones francesa y alemana. Solo se mencionan.

## Tema 3 · Compactación

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 66 | E_i = (Δp/Δs)·D, y con una placa de 300 mm, E_i = 30/Δs | Falta el factor **0,75**: E_v = 0,75·D·Δp/Δs, es decir, 22,5/Δs. Sin él se obtiene un módulo un 33 % mayor | Error |
| 66 | Relación E2/E1 entre 2,2 y 2,5 en suelos | El artículo 330 del PG-3 exige K ≤ **2,2** en terraplenes | Norma |

El índice CBR no aparece en las diapositivas y sí en la guía docente. Se ha redactado con otras fuentes.

## Tema 4 · Tensiones en el terreno

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 154 | K₀ es la «relación de tensiones vertical/horizontal» | Es la relación **horizontal/vertical**, como indica la fórmula que la acompaña | Error |
| 155 | Mayne y Kulhawy, 1987 | El artículo es de **1982** | Referencia |
| 236 | «Cuando m y n son pequeños, el argumento de tan⁻¹ es negativo» | Ocurre cuando son **grandes** (m²n² > m² + n² + 1), es decir, cerca de la superficie | Error |
| 236 | En ese caso, tan⁻¹(π − …) | El π se suma **fuera** del arcotangente: π + arctan(…) | Error |
| 238 | Expresión del terraplén | Da el efecto de **medio** terraplén. Bajo el eje de uno completo se multiplica por 2 | Aclaración |

## Tema 5 · Consolidación y asientos

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 171 – 174 | UNE 103405 | UNE-EN ISO 17892-5 | Norma |
| 184 | C_c = 0,009·(LL − 7) | 0,009·(LL − **10**), de Terzaghi y Peck. El 7 corresponde a la expresión de 0,007, para arcillas remoldeadas | Error |
| 196 | (k/m_v·γ_w)·∂²u/∂z² **+** ∂u/∂t = 0 | El signo es **negativo**: ∂u/∂t = c_v·∂²u/∂z², como en la página 197 | Error |
| 198 | sen(M·z/H_c), con H_c el espesor de la capa, y m = 1, 2… | Se divide por **H**, el recorrido de drenaje (H_c = 2H), y m empieza en **0** | Error |
| 216 | Techo drenado y base impermeable con u(D) = 0 y ∂u/∂z(0) = 0 | Están **intercambiadas**: u(0) = 0 y ∂u/∂z(D) = 0, que es lo que cumple la serie de senos de la misma página | Error |

### Contenido no incluido en el tema 5

- Páginas 179, 183, 185 y 205, ábacos y correlaciones de preconsolidación, C_c y c_v de otros autores.
- Páginas 211 a 213, sobrepresiones iniciales no uniformes. Se indica que se resuelven por diferencias finitas.
- Página 225, ábaco de drenes. Se usan las fórmulas de las que procede.

## Tema 6 · El agua en el suelo

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 84 | UNE 103403:1999 | UNE-EN ISO 17892-11 | Norma |
| 100 | Tercer término de la ecuación de continuidad: ∂/∂**x**(k_z·∂h/∂z) | Es ∂/∂**z**(k_z·∂h/∂z) | Error |
| 100 | v_n = k_n·∂h/∂n | Lleva signo **menos**: v = −k·∂h/∂n. El agua va hacia donde disminuye h. No afecta a la ecuación final | Error |
| 108 | El gradiente crítico es aquel en que las tensiones intersticiales igualan a las tensiones **efectivas** | Igualan a las **totales**, y por eso la tensión efectiva se anula | Error |

### Contenido no incluido en el tema 6

- Páginas 75 y 76, principio de Terzaghi. Está en el tema 4.
- Página 95, expresión del ensayo de Haefeli. Solo se describe el ensayo.
- Página 98, clasificación de macizos según unidades Lugeon.
- Página 107, otras expresiones para la filtración en presas (L. Casagrande, Kozeny).
- Páginas 110 a 114, ábacos de Harr para excavaciones entre dos pantallas. En su lugar se da la solución exacta para una sola pantalla.

## Tema 7 · Resistencia al corte

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 122 | UNE 103400, 103401 y 103402 | Se citan las partes 7, 8, 9 y 10 de la UNE-EN ISO 17892 | Norma |
| 116 | Suelos parcialmente saturados: τ = c′ + (σ − u)·tan φ′ + (u − u_a)·tan φ′ | Con el mismo φ′ en los dos términos, u se cancela y la succión no influye. Se usa τ = c′ + (σ − u_a)·tan φ′ + (u_a − u_w)·tan φᵇ | Error |
| 129 | El ensayo UU «no es utilizable en suelos cohesivos con S_r = 100 %» | Es justo el caso en que se usa, y da φ_u = 0 | Error |
| 129 | El UU con medida de u da c′ y φ′ | En suelo saturado no: todos los círculos efectivos coinciden y no se puede trazar la envolvente | Error |

### Contenido no incluido en el tema 7

- Páginas 153 a 155, empuje en reposo. Se trata con las tensiones naturales, en el tema 4. Los empujes activo y pasivo (páginas 156 a 161) sí están, como ampliación: no figuran en los temas 1 a 4 de la guía docente.
- Páginas 140, 142 y 143, tablas de parámetros de otros autores. Se usa la tabla D.27 del CTE.
