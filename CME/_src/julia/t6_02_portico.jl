using LinearAlgebra, Printf

nudos  = [0.0 0.0; 0.0 3.0; 4.0 6.0; 4.0 0.0; 4.0 3.0; 4.0 6.0]   # el 6 es el extremo cortado de la barra b
barras = [1 2; 2 3; 5 2; 5 3; 5 4]                                # a, b, c, d, e
EA, EI = 210e6*80e-4, 210e6*6000e-8                               # kN, kN·m²
filas(n) = 3n-2:3n

# Matriz cinemática y rigidez desacoplada. Elementales de cada barra: N, M_I, M_J
function matrices(barras)
    α, KD = zeros(15, 18), zeros(15, 15)
    for e in 1:5
        i, j = barras[e,:];  d = nudos[j,:] - nudos[i,:];  L = norm(d);  c, s = d/L;  f = filas(e)
        α[f, filas(i)] = [-c -s 0; -s/L c/L 1; -s/L c/L 0]        # (6.23)
        α[f, filas(j)] = [c s 0; s/L -c/L 0; s/L -c/L 1]
        KD[f, f] = [EA/L 0 0; 0 4EI/L 2EI/L; 0 2EI/L 4EI/L]
    end
    return α, KD
end

# 1. Rigidez: movimientos de los nudos 2, 3 y 5
α, KD = matrices(barras)
l  = [filas(2); filas(3); filas(5)]
αl = α[:,l]
K  = αl'*KD*αl
F  = zeros(9);  F[1] = 30;  F[5] = -60
u  = K \ F
Pr = KD*αl*u

# 2. Flexibilidad: sin el apoyo 4 y con la barra b cortada junto al nudo 3
base = copy(barras);  base[2,2] = 6
α, KD = matrices(base)
b  = inv(α[:,4:18]')                                              # (6.11)
g(n, k) = 3n - 6 + k                                              # columna de la fuerza k en el nudo n
b0 = b[:, [g(2,1), g(3,2)]]
bH = hcat(b[:, g(4,1):g(4,3)], b[:, g(6,1):g(6,3)] - b[:, g(3,1):g(3,3)])
A(p, q) = p'*(KD\q)
F0 = [30.0, -60.0]
X  = -A(bH, bH) \ (A(bH, b0)*F0)                                  # (6.21)
P  = b0*F0 + bH*X
u0 = A(b0, P)

@printf("Ecuaciones: %d por rigidez y %d por flexibilidad\n", length(u), length(X))
println("Barra      N       M_I       M_J   (flexibilidad)")
for e in 1:5
    @printf("  %s  %8.2f  %8.2f  %8.2f\n", "abcde"[e], P[filas(e)]...)
end
@printf("Mayor diferencia entre los dos métodos: %s\n", maximum(abs.(P - Pr)) < 1e-6 ? "menor que 1e-6" : "¡revisar!")
@printf("Reacciones en 4: %.2f kN, %.2f kN y %.2f kN·m\n", X[1:3]...)
@printf("u2 = %.3f mm (rigidez) y %.3f mm (flexibilidad)\n", 1000u[1], 1000u0[1])
@printf("Número de condición: %.0f (K) y %.0f (A)\n", cond(K), cond(A(bH, bH)))
