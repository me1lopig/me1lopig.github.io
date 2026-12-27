using LinearAlgebra, Printf

h, L, EI, H = 3.0, 4.0, 12600.0, 30.0          # m, kN·m², kN

# Coordenadas generales: u2, θ2, v3, θ3. Elementales: pilar (1, 2) y viga (2, 3)
α = [1/h 0 0 0; 1/h 1 0 0; 0 1 -1/L 0; 0 0 -1/L 1]        # cinemática (6.7)
b = [h -1 -L -1; 0 1 L 1; 0 0 -L -1; 0 0 0 1]             # estática (6.9)
println("αᵀb = I: ", α'*b ≈ I)

k(L) = EI/L*[4 2; 2 4]                                    # (6.4)
O  = zeros(2, 2)
KD = [k(h) O; O k(L)]
AD = inv(KD)
muestra(n, P, u, R) = @printf("%-12s P = %.2f  %.2f  %.2f  %.2f kN·m   u2 = %.3f mm   R3 = %.3f kN\n", n, (P .+ 0.0)..., 1000u, R)

# 1. Método indirecto de la rigidez: v3 = 0
K = α'*KD*α                                               # (6.13)
l = [1, 2, 4]
u = zeros(4);  u[l] = K[l,l] \ [H, 0, 0]
P = KD*(α*u)                                              # (6.14)
muestra("Rigidez", round.(P, digits=9), u[1], K[3,:]'*u)

# 2. Método indirecto de la flexibilidad: la hiperestática es la reacción en 3
b0, bH = b[:,1], b[:,3]
AHH, AH0 = bH'*AD*bH, bH'*AD*b0                           # (6.20)
X = -AH0*H/AHH                                            # (6.21)
P = b0*H + bH*X
muestra("Flexibilidad", P, b0'*AD*P, X)
