# Tema 6 · Matriz de flexibilidad, Maxwell-Betti, Clapeyron y Castigliano en una viga biapoyada
using LinearAlgebra

L, EI = 6.0, 20_000.0                       # m, kN·m²

# Flecha en x por carga unidad en a (fórmulas clásicas para x ≤ a y x ≥ a, sin imponer simetría)
function f(x, a)
    b = L - a
    x <= a ? b*x*(L^2 - b^2 - x^2) / (6EI*L) : a*(L - x)*(2L*x - x^2 - a^2) / (6EI*L)
end

xs = [1.5, 3.0, 4.5]                        # puntos de aplicación de las cargas (m)
F = [f(xi, xj) for xi in xs, xj in xs]      # f_ij: flecha en i por carga unidad en j
println("Matriz de flexibilidad [F] (mm/kN):")
show(stdout, "text/plain", round.(F .* 1e3, digits = 5)); println()
println("¿[F] simétrica (Maxwell, 6.36)?  ", isapprox(F, F'; rtol = 1e-12))

P = [20.0, 10.0, 15.0]                      # kN
d = F * P                                   # (6.39)
println("\nDesplazamientos eficaces d = [F]·[P] = ", round.(d .* 1e3, digits = 4), " mm")

W = 0.5 * dot(P, d)                         # Clapeyron (6.7) y (6.41)
println("W_fext = ½ Σ Pi·di = ", round(W * 1e3, digits = 5), " kN·mm")

# El trabajo no depende del orden de aplicación (cargas 1 y 2): (6.33) = (6.34)
W12 = 0.5P[1]*F[1,1]*P[1] + 0.5P[2]*F[2,2]*P[2] + P[1]*F[1,2]*P[2]   # primero P1, luego P2
W21 = 0.5P[2]*F[2,2]*P[2] + 0.5P[1]*F[1,1]*P[1] + P[2]*F[2,1]*P[1]   # primero P2, luego P1
println("Orden 1→2: ", round(W12*1e3, digits = 6), "   orden 2→1: ", round(W21*1e3, digits = 6), " kN·mm")

# Castigliano (6.47): di = ∂U/∂Pi, comprobado por diferencias finitas sobre U(P) = ½ Pᵀ F P
U(P) = 0.5 * dot(P, F * P)
h = 1e-4
dU = [(U(P + h*e) - U(P - h*e)) / 2h for e in eachcol(Matrix(1.0I, 3, 3))]
println("∂U/∂Pi = ", round.(dU .* 1e3, digits = 4), " mm  (coincide con d)")
