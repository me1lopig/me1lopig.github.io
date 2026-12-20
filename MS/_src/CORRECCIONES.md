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

## Tema 5 · Resistencia al corte

| Página | En las diapositivas | En la web | Tipo |
|---|---|---|---|
| 122 | UNE 103400, 103401 y 103402 | Se citan las partes 7, 8, 9 y 10 de la UNE-EN ISO 17892 | Norma |
| 116 | Suelos parcialmente saturados: τ = c′ + (σ − u)·tan φ′ + (u − u_a)·tan φ′ | Con el mismo φ′ en los dos términos, u se cancela y la succión no influye. Se usa τ = c′ + (σ − u_a)·tan φ′ + (u_a − u_w)·tan φᵇ | Error |
| 129 | El ensayo UU «no es utilizable en suelos cohesivos con S_r = 100 %» | Es justo el caso en que se usa, y da φ_u = 0 | Error |
| 129 | El UU con medida de u da c′ y φ′ | En suelo saturado no: todos los círculos efectivos coinciden y no se puede trazar la envolvente | Error |

### Contenido no incluido en el tema 5

- Páginas 153 a 155, empuje en reposo. Se tratará con las tensiones naturales, en el tema 3. Los empujes activo y pasivo (páginas 156 a 161) sí están, como ampliación: no figuran en los temas 1 a 4 de la guía docente.
- Páginas 140, 142 y 143, tablas de parámetros de otros autores. Se usa la tabla D.27 del CTE.
