using LinearAlgebra, Printf

nudos  = [0.0 0.0; 0.0 3.0; 4.0 6.0; 4.0 0.0; 4.0 3.0]    # x, y (m)
barras = [1 2; 2 3; 5 2; 5 3; 5 4]                        # a, b, c, d, e
EA, EI = 210e6*80e-4, 210e6*6000e-8                       # kN, kN·m²

function barra(p, q)
    d = q - p;  L = norm(d);  c, s = d/L
    n, a, b, r = EA/L, 12EI/L^3, 6EI/L^2, EI/L
    Kl = [n 0 0 -n 0 0; 0 a b 0 -a b; 0 b 4r 0 -b 2r
          -n 0 0 n 0 0; 0 -a -b 0 a -b; 0 b 2r 0 -b 4r]   # (2.9)
    LD = [c -s 0; s c 0; 0 0 1]
    return Kl, [LD zeros(3,3); zeros(3,3) LD], L
end
filas(n) = 3n-2:3n                                        # (3.7)

K = zeros(15, 15)
for (i, j) in eachrow(barras)
    Kl, Lb, _ = barra(nudos[i,:], nudos[j,:])
    g = [filas(i); filas(j)]
    K[g,g] += Lb*Kl*Lb'                                   # (3.6)
end

F = zeros(15);  F[4] = 30;  F[8] = -60                    # kN
fijos  = [filas(1); filas(4)]
libres = setdiff(1:15, fijos)
u = zeros(15)
u[libres] = K[libres,libres] \ F[libres]                  # (3.10)
R = K[fijos,:]*u - F[fijos]                               # (3.11)

@printf("Rango de K: %d de 15\n", rank(K, rtol=1e-9))
@printf("Menor autovalor de Kll: %.1f\n", eigmin(Symmetric(K[libres,libres])))
println("Nudo   u (mm)   v (mm)  giro (mrad)")
for n in (2, 3, 5)
    @printf("%4d %8.3f %8.3f %8.3f\n", n, 1000u[filas(n)]...)
end
println("Reacciones (kN, kN·m)")
@printf("   1 %8.2f %8.2f %8.2f\n", R[1:3]...)
@printf("   4 %8.2f %8.2f %8.2f\n", R[4:6]...)
println("Barra      N        V       M_I      M_J")
for (k, (i, j)) in enumerate(eachrow(barras))
    Kl, Lb, _ = barra(nudos[i,:], nudos[j,:])
    P = Kl*Lb'*u[[filas(i); filas(j)]]                    # (3.14)
    @printf("  %s %9.2f %8.2f %8.2f %8.2f\n", "abcde"[k], P[4], P[2], -P[3], P[6])
end
