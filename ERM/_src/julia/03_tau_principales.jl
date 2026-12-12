# Componentes intrínsecas en ejes principales: (1.39), (1.41) y (1.43)
σ1, σ2, σ3 = 60.0, 10.0, -30.0      # MPa (tensiones principales del ejemplo)

# Direcciones principales del ejemplo (por filas) y normal n = (1,2,2)/3 en ejes XYZ
C = [2/√5  1/√5  0;
     1/√5 -2/√5  0;
     0     0     1]
n = C * ([1.0, 2.0, 2.0] / 3)        # cosenos directores respecto a los ejes 1, 2, 3
α, β, γ = n
println("n en ejes principales = ", round.(n, digits = 4), "   |n| = ", round(sqrt(sum(n.^2)), digits = 12))

σθ  = σ1*α^2 + σ2*β^2 + σ3*γ^2                                   # (1.39)
τ41 = sqrt(α^2*β^2*(σ1-σ2)^2 + α^2*γ^2*(σ3-σ1)^2 + β^2*γ^2*(σ2-σ3)^2)   # (1.41)
τ40 = sqrt((σ1*α)^2 + (σ2*β)^2 + (σ3*γ)^2 - σθ^2)                # (1.40)

println("σθ = $(round(σθ, digits = 4)) MPa")
println("τθ (1.40) = $(round(τ40, digits = 4)) MPa   τθ (1.41) = $(round(τ41, digits = 4)) MPa")

# Barrido de normales: la máxima tangencial está a 45° entre los ejes 1 y 3
τmax = maximum(
    begin
        a, b, c = sin(t)*cos(f), sin(t)*sin(f), cos(t)
        sqrt(a^2*b^2*(σ1-σ2)^2 + a^2*c^2*(σ3-σ1)^2 + b^2*c^2*(σ2-σ3)^2)
    end
    for t in range(0, π, length = 361), f in range(0, 2π, length = 721))
println("τθ máxima en el barrido = $(round(τmax, digits = 4)) MPa;  (σ1 − σ3)/2 = $((σ1 - σ3)/2) MPa")
