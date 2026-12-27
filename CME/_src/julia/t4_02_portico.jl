using LinearAlgebra, Printf

nudos  = [0.0 0.0; 0.0 3.0; 4.0 6.0; 4.0 0.0; 4.0 3.0]    # x, y (m)
barras = [1 2; 2 3; 5 2; 5 3; 5 4]                        # a, b, c, d, e
EA, EI, α = 210e6*80e-4, 210e6*6000e-8, 1.2e-5            # kN, kN·m², 1/°C
filas(n) = 3n-2:3n

function barra(p, q)
    d = q - p;  L = norm(d);  c, s = d/L
    n, a, b, r = EA/L, 12EI/L^3, 6EI/L^2, EI/L
    Kl = [n 0 0 -n 0 0; 0 a b 0 -a b; 0 b 4r 0 -b 2r
          -n 0 0 n 0 0; 0 -a -b 0 a -b; 0 b 2r 0 -b 4r]
    LD = [c -s 0; s c 0; 0 0 1]
    return Kl, [LD zeros(3,3); zeros(3,3) LD]
end
bs = [barra(nudos[i,:], nudos[j,:]) for (i, j) in eachrow(barras)]
gs = [[filas(i); filas(j)] for (i, j) in eachrow(barras)]
K = zeros(15, 15)
for ((Kl, Lb), g) in zip(bs, gs);  K[g,g] += Lb*Kl*Lb';  end
fijos = [filas(1); filas(4)];  libres = setdiff(1:15, fijos)

# Pe: fuerzas de empotramiento de cada barra, en locales;  us: movimientos de los apoyos
function resuelve(Pe, us)
    F = zeros(15);  u = zeros(15);  u[fijos] = us
    for ((_, Lb), g, P) in zip(bs, gs, Pe);  F[g] -= Lb*P;  end                # (4.10)
    u[libres] = K[libres,libres] \ (F[libres] - K[libres,fijos]*us)            # (4.5)
    R = K[fijos,:]*u - F[fijos]                                                # (4.12)
    P = [Kl*Lb'*u[g] + Pb for ((Kl, Lb), g, Pb) in zip(bs, gs, Pe)]            # (4.13)
    return [R[[1, 2, 3, 4, 5, 6]]; reduce(vcat, [[-p[3], p[6]] for p in P])], P
end

nada() = [zeros(6) for _ in 1:5]
q, Lc = 20.0, 4.0
H1 = nada();  H1[3] = [0, -q*Lc/2, -q*Lc^2/12, 0, -q*Lc/2, q*Lc^2/12]          # (4.1): y' de c, hacia abajo
H3 = nada();  H3[2] = EA*α*30*[1, 0, 0, -1, 0, 0]                              # (4.8)

r1, _  = resuelve(H1, zeros(6))
r2, _  = resuelve(nada(), [0, 0, 0, 0, -0.010, 0])
r3, P3 = resuelve(H3, zeros(6))

nombres = ["R1x", "R1y", "M1", "R4x", "R4y", "M4", "a M_I", "a M_J", "b M_I", "b M_J",
           "c M_I", "c M_J", "d M_I", "d M_J", "e M_I", "e M_J"]
println("             H1       H2       H3     suma")
for (n, x, y, z) in zip(nombres, r1, r2, r3)
    @printf("%-6s %8.2f %8.2f %8.2f %8.2f\n", n, x, y, z, x+y+z)
end
@printf("Axil de b en H3: %.2f kN (con los nudos bloqueados, %.1f kN)\n", P3[2][4], H3[2][4])
