# Tema 5 · Parámetros resistentes a partir de ensayos
# Corte directo: recta τ = c + σ·tanφ por mínimos cuadrados (operador \)
σ = [100.0, 200.0, 300.0]; τ = [68.0, 121.0, 177.0]     # kPa
c, m = [ones(3) σ] \ τ
println("Corte directo:  c' = $(round(c, digits = 1)) kPa   φ' = $(round(atand(m), digits = 1))°")

# Triaxial CD: dos círculos en rotura (σ3, σ1)
(a3, a1), (b3, b1) = (50.0, 189.0), (150.0, 435.0)
senφ = ((b1 - b3) - (a1 - a3)) / ((b1 + b3) - (a1 + a3))
c = ((a1 - a3) / 2 - (a1 + a3) / 2 * senφ) / sqrt(1 - senφ^2)
println("Triaxial CD:    c' = $(round(c, digits = 1)) kPa   φ' = $(round(asind(senφ), digits = 1))°")
