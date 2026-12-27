using LinearAlgebra, Printf

nudos  = [0.0 0.0; 0.0 3.0; 4.0 6.0; 4.0 0.0; 4.0 3.0]    # x, y (m)
barras = [1 2; 2 3; 5 2; 5 3; 5 4]                        # a, b, c, d, e
EA, EI = 210e6*80e-4, 210e6*6000e-8                       # kN, kN·m²
filas(n) = 3n-2:3n

function global_barra(p, q)
    d = q - p;  L = norm(d);  c, s = d/L
    n, a, b, r = EA/L, 12EI/L^3, 6EI/L^2, EI/L
    Kl = [n 0 0 -n 0 0; 0 a b 0 -a b; 0 b 4r 0 -b 2r
          -n 0 0 n 0 0; 0 -a -b 0 a -b; 0 b 2r 0 -b 4r]
    LD = [c -s 0; s c 0; 0 0 1];  Lb = [LD zeros(3,3); zeros(3,3) LD]
    return Lb*Kl*Lb'
end
function ensambla(lista)
    K = zeros(15, 15)
    for k in lista
        i, j = barras[k,:];  g = [filas(i); filas(j)]
        K[g,g] += global_barra(nudos[i,:], nudos[j,:])
    end
    return K
end
F = zeros(15);  F[4] = 30;  F[8] = -60
muestra(n, u) = @printf("%-22s u2 = %.3f mm   u5 = %.3f mm   θ2 = %.3f mrad\n", n, 1000u[4], 1000u[13], 1000u[6])

# 1. Subestructuras: S1 (barras b y d) se condensa en los nudos 2 y 5
K1, K2 = ensambla([2, 4]), ensambla([1, 3, 5])
p, c = [filas(2); filas(5)], collect(filas(3))
Ks = K1[p,p] - K1[p,c]*(K1[c,c]\K1[c,p])                  # (5.9)
Fs = -K1[p,c]*(K1[c,c]\F[c])                              # (5.10)
u = zeros(15)
u[p] = (Ks + K2[p,p]) \ (F[p] + Fs)
u[c] = K1[c,c] \ (F[c] - K1[c,p]*u[p])                    # (5.8)
println("Fuerzas que S1 transmite a los nudos 2 y 5:")
@printf("  nudo 2: %8.2f %8.2f %8.2f\n  nudo 5: %8.2f %8.2f %8.2f\n", Fs...)
@printf("Rango de la matriz condensada de S1: %d de 6\n", rank(Ks, rtol=1e-9))
muestra("Subestructuras", u)

# 2. Apoyo 4 con un muelle de giro en lugar del empotramiento
K = ensambla(1:5);  kθ = 10000.0
Ke = copy(K);  Ke[12,12] += kθ                            # (5.5)
l = setdiff(1:15, [1, 2, 3, 10, 11])
u = zeros(15);  u[l] = Ke[l,l] \ F[l]
muestra("Muelle en 4", u)
@printf("  M1 = %.2f kN·m   M4 = -kθ·θ4 = %.2f kN·m\n", K[3,:]'*u, -kθ*u[12])

# 3. Ligadura u5 = u2 (viga sin alargamiento)
l = [4, 5, 6, 7, 8, 9, 13, 14, 15]
II = [1, 2, 3, 4, 5, 6, 8, 9]                             # se elimina u5, el séptimo de la lista
T = Matrix(1.0I, 9, 9)[:,II];  T[7,1] = 1                 # (5.13)
Kl, Fl = K[l,l], F[l]
u = zeros(15);  u[l] = T*((T'*Kl*T) \ (T'*Fl))            # (5.15)
Q = Kl*u[l] - Fl
muestra("Ligadura u5 = u2", u)
@printf("  Fuerzas de ligadura: %.2f kN en 2 y %.2f kN en 5\n", Q[1], Q[7])
