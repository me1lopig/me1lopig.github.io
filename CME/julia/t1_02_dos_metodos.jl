using Printf

k1, k2, F = 210.0, 140.0, 35.0       # kN/mm, kN

# Método del equilibrio (rigidez): la incógnita es el movimiento u
u  = F / (k1 + k2)
N1, N2 = k1*u, -k2*u

# Método de la compatibilidad (flexibilidad): la incógnita es la reacción X
u0 = F / k1                          # movimiento del extremo liberado
f  = 1/k1 + 1/k2                     # movimiento que produce X = 1
X  = -u0 / f
M1, M2 = F + X, X

@printf("Rigidez:       u = %.3f mm    N1 = %.1f kN   N2 = %.1f kN\n", u, N1, N2)
@printf("Flexibilidad:  X = %.1f kN    N1 = %.1f kN   N2 = %.1f kN\n", X, M1, M2)
