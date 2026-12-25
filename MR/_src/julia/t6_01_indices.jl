using Printf

# Índice Q                                                (6.1)
RQD, Jn, Jr, Ja, Jw, SRF = 70, 9, 1.5, 2, 0.66, 1
Q = RQD/Jn * Jr/Ja * Jw/SRF
@printf("Q = %.2f × %.2f × %.2f = %.1f\n", RQD/Jn, Jr/Ja, Jw/SRF, Q)

# Vano sin sostenimiento, túnel de carretera              (6.4)
B, ESR = 10, 1.0
@printf("Vano sin sostenimiento: %.1f m, y el túnel tiene %d m\n", 2ESR*Q^0.4, B)

# RMR básico de 1989 y el que correspondería a Q          (6.9)
estado = 2 + 4 + 5 + 6 + 5
RMR = 12 + 13 + 10 + estado + 7
@printf("RMR = %d   desde Q: %.0f\n", RMR, 9log(Q) + 44)

# GSI por tres caminos
Qp = RQD/Jn * Jr/Ja                                     # (6.6)
gsi = [1.5estado + RQD/2,                               # (6.5)
       12 + 13 + 10 + estado + 15 - 5,                  # (6.7)
       9log(Qp) + 44]                                   # (6.8)
@printf("GSI = %.0f (RQD y juntas), %.0f (RMR'), %.0f (Q')\n", gsi...)

# Si en cada parámetro se elige la clase vecina
peor, mejor = 60/12 * 1/3 * 0.5/1, 80/6 * 2/1 * 1/1
@printf("Q entre %.1f y %.0f\n", peor, mejor)
