# Lema de Cauchy y componentes intrínsecas: σ = [T]·n
using LinearAlgebra

T = [ 50.0  20.0   0.0;
      20.0  20.0   0.0;
       0.0   0.0 -30.0]          # MPa

n = [1.0, 2.0, 2.0] / 3          # normal unitaria (α, β, γ)
@assert norm(n) ≈ 1

σ  = T * n                       # vector tensión (1.24)
σθ = dot(n, σ)                   # componente normal (1.29)
τθ = sqrt(dot(σ, σ) - σθ^2)      # componente tangencial (1.30)
τθ_cruz = norm(cross(σ, n))      # misma tangencial por producto vectorial (1.31)

println("σ  = ", round.(σ, digits = 4), " MPa")
println("σθ = ", round(σθ, digits = 4), " MPa")
println("τθ = ", round(τθ, digits = 4), " MPa  (|σ × n| = ", round(τθ_cruz, digits = 4), ")")
