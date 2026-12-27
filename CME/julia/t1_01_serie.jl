using LinearAlgebra, Printf

E = 210.0                        # kN/mm² (GPa)
A = [2000.0, 1000.0]             # mm²
L = [2000.0, 1500.0]             # mm
F = [35.0, 70.0]                 # kN, en los nudos 1 y 2

k = E .* A ./ L                  # kN/mm
n = length(k)

# Matriz de rigidez con los tres nudos: cada barra suma en sus dos nudos
Kc = zeros(n+1, n+1)
for e in 1:n
    Kc[e:e+1, e:e+1] += k[e] * [1 -1; -1 1]
end
K = Kc[2:end, 2:end]             # sin la fila y la columna del apoyo

Af = [sum(1 ./ k[1:min(i, j)]) for i in 1:n, j in 1:n]   # flexibilidad

u = K \ F
N = k .* diff([0; u])            # axiles

@printf("k = %.0f y %.0f kN/mm\n", k...)
@printf("u = %.3f y %.3f mm   (con A: %.3f y %.3f)\n", u..., (Af*F)...)
@printf("N = %.0f y %.0f kN\n", N...)
@printf("K·A = I: %s   rango de la matriz completa: %d de %d\n",
        K*Af ≈ I ? "sí" : "no", rank(Kc), n+1)
