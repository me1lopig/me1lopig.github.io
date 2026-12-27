# Cálculo de celosías y pórticos planos por el método directo de la rigidez.
# Unidades: kN, m, rad y °C. Los nudos y las barras se numeran desde 1.
# https://me1lopig.github.io/CME/tema7.html
# Licencia MIT. © 2026 Germán López Pineda
using LinearAlgebra

const ALFA = 1.2e-5                                     # dilatación del acero, 1/°C

function matriz_local(EA, EI, L)                        # (2.9)
    n, a, b, r = EA/L, 12EI/L^3, 6EI/L^2, EI/L
    return [ n  0  0 -n  0  0
             0  a  b  0 -a  b
             0  b 4r  0 -b 2r
            -n  0  0  n  0  0
             0 -a -b  0  a -b
             0  b 2r  0 -b 4r]
end

matriz_giro(c, s) = kron([1 0; 0 1], [c -s 0; s c 0; 0 0 1])   # a ejes globales

function empotramiento(EA, EI, L, px, py, Tm, Tg)       # (4.1) y (4.8)
    N, M = EA*ALFA*Tm, EI*ALFA*Tg
    return [-px*L/2 + N, -py*L/2, -py*L^2/12 - M,
            -px*L/2 - N, -py*L/2,  py*L^2/12 + M]
end

function libera(K, P, r)                                # rótula (5.9) y (5.11)
    if K[r,r] > 0
        P = P - K[:,r]*P[r]/K[r,r]
        K = K - K[:,r]*K[r,:]'/K[r,r]
    end
    K[r,:] .= 0;  K[:,r] .= 0;  P[r] = 0                # ceros exactos
    return K, P
end

function calcula(nudos, barras, apoyos; cargas=[], repartidas=[], termicas=[],
                 asientos=[], muelles=[])
    n = 3size(nudos, 1)
    gdl(k) = 3Int(k)-2:3Int(k)                          # filas del nudo k (3.7)

    # 1. Matriz y fuerzas de empotramiento de cada barra, y ensamblaje
    K, F, B = zeros(n, n), zeros(n), []
    for (m, (i, j, EA, EI, rI, rJ)) in enumerate(barras)
        X = nudos[Int(i),:];  d = nudos[Int(j),:] - X;  L = norm(d);  c, s = d/L
        q = sum((f[2:3] for f in repartidas if f[1] == m), init=zeros(2))
        T = sum((f[2:3] for f in termicas if f[1] == m), init=zeros(2))
        px, py = c*q[1] + s*q[2], -s*q[1] + c*q[2]      # carga en ejes locales
        Kl, Pe = matriz_local(EA, EI, L), empotramiento(EA, EI, L, px, py, T...)
        rI == 1 && ((Kl, Pe) = libera(Kl, Pe, 3))
        rJ == 1 && ((Kl, Pe) = libera(Kl, Pe, 6))
        G, g = matriz_giro(c, s), [gdl(i); gdl(j)]
        K[g,g] += G*Kl*G'                               # (3.6)
        F[g] -= G*Pe                                    # (4.10)
        push!(B, (; X, L, c, s, EA, EI, px, py, T, Kl, Pe, G, g))
    end
    for f in cargas;  F[gdl(f[1])] += f[2:4];  end

    # 2. Apoyos: fijos, con asiento y elásticos
    u, fijo, Ks = zeros(n), falses(n), copy(K)
    for f in apoyos;    fijo[gdl(f[1])] = f[2:4] .== 1;  end
    for f in asientos;  u[gdl(f[1])] = f[2:4];  end
    for f in muelles;   Ks[gdl(f[1]),gdl(f[1])] += Diagonal(f[2:4]);  end   # (5.5)
    any(u[.!fijo] .!= 0) && error("Hay un asiento en un movimiento no impedido")

    # 3. Solución. Los giros sin rigidez (nudos de celosía) no se resuelven
    suelto = .!fijo .& (diag(Ks) .== 0)
    any(F[suelto] .!= 0) && error("Hay una carga en un movimiento sin rigidez")
    l, s = findall(.!fijo .& .!suelto), findall(fijo)
    if !isempty(l)
        cond(Ks[l,l]) > 1e14 && error("La estructura es un mecanismo")
        u[l] = Ks[l,l] \ (F[l] - Ks[l,s]*u[s])          # (4.5)
    end

    # 4. Reacciones y fuerzas en los extremos de las barras
    R = K*u - F                                         # (4.12)
    B = map(B) do b
        d = b.G'*u[b.g]
        merge(b, (; d, P = b.Kl*d + b.Pe))              # (4.13)
    end
    tabla(v) = permutedims(reshape(v, 3, :))
    return (; nudos, u=tabla(u), R=tabla(R), F=tabla(F), B, K)
end

# Axil, cortante, flector y movimientos locales a la distancia x del extremo I
function leyes(b, x)
    (; P, L, px, py, EA, EI, T, d) = b
    N = -P[1] - px*x
    V = P[2] + py*x
    M = -P[3] + P[2]*x + py*x^2/2
    u = d[1] - (P[1]*x + px*x^2/2)/EA + ALFA*T[1]*x
    wM(x) = EI > 0 ? (-P[3]*x^2/2 + P[2]*x^3/6 + py*x^4/24)/EI : 0.0
    w(x) = wM(x) - ALFA*T[2]*x^2/2                      # doble integral de la curvatura
    v = d[2] + (d[5] - d[2] - w(L))*x/L + w(x)          # (7.3)
    return N, V, M, u, v
end

# Resultante de las cargas y las reacciones: tiene que ser nula
function comprueba(r)
    Q = r.F + r.R
    x, y = r.nudos[:,1], r.nudos[:,2]
    return [sum(Q[:,1]), sum(Q[:,2]), sum(Q[:,3] + x.*Q[:,2] - y.*Q[:,1])]
end
