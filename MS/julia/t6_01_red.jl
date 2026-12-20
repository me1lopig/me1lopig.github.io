# Tema 6 · Filtración bajo una tablestaca: diferencias finitas y solución exacta
function caudal(s, T; n = 20, ancho = 4)               # q/(k·H); n divisiones en el espesor
    Δ = T / n; nx = ancho * n; id(i, j) = (j - 1) * (nx + 1) + i
    A = zeros(id(nx + 1, n + 1), id(nx + 1, n + 1)); b = zeros(size(A, 1))
    for j in 1:n+1, i in 1:nx+1                        # i: distancia a la pantalla; j: profundidad
        f = id(i, j); A[f, f] = 1
        if j == 1                                      # superficie aguas abajo, h = 0
        elseif i == 1 && (j - 1) * Δ > s + 1e-9        # eje bajo la pantalla, h = H/2
            b[f] = 0.5
        else                                           # Laplace, con simetría en los bordes impermeables
            for (p, q) in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1))
                p = p < 1 ? 2 : p > nx + 1 ? nx : p; q = q > n + 1 ? n : q
                A[f, id(p, q)] -= 0.25
            end
        end
    end
    h = A \ b                                          # caudal que sale por la superficie
    sum((i in (1, nx + 1) ? 0.5 : 1.0) * h[id(i, 2)] for i in 1:nx+1)
end
K(k) = (a = 1.0; b = sqrt(1 - k^2); for _ in 1:20; a, b = (a + b) / 2, sqrt(a * b); end; π / 2a)
exacto(s, T) = (m = sinpi(s / 2T); K(sqrt(1 - m^2)) / 2K(m))
for s in (3.0, 5.0, 7.0)
    println("s/T = $(s / 10)   q/(kH): dif. finitas = $(round(caudal(s, 10.0), digits = 3))   exacto = $(round(exacto(s, 10.0), digits = 3))")
end
