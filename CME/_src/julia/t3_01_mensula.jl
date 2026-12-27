using LinearAlgebra, Printf

nudos  = [0.0 3.0; 0.0 0.0; 4.0 0.0]            # x, y (m)
barras = [1 3; 2 3]                             # nudos I y J
EA     = 210e6*10e-4                            # kN

K = zeros(6, 6)
for (i, j) in eachrow(barras)
    d = nudos[j,:] - nudos[i,:];  L = norm(d);  e = d/L
    k = EA/L * [e*e' -e*e'; -e*e' e*e']         # (2.22)
    g = [2i-1, 2i, 2j-1, 2j]                    # filas de los nudos I y J
    K[g,g] += k                                 # (3.6)
end

libres, fijos = [5, 6], [1, 2, 3, 4]
u = zeros(6)
u[libres] = K[libres,libres] \ [0.0, -30.0]     # (3.10)
R = K[fijos,:]*u                                # (3.11)

@printf("Movimientos del nudo 3 (mm): %.3f  %.3f\n", 1000u[libres]...)
@printf("Reacciones (kN): %.1f  %.1f  %.1f  %.1f\n", (R .+ 0.0)...)
for (b, (i, j)) in enumerate(eachrow(barras))
    d = nudos[j,:] - nudos[i,:];  L = norm(d)
    N = EA/L * dot(d/L, u[2j-1:2j] - u[2i-1:2i])
    @printf("Barra %d: N = %.1f kN\n", b, N)
end
