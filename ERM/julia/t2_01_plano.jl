# Tema 2 · Estado plano de tensiones: componentes intrínsecas, principales y Mohr
σx, σy, τxy = 50.0, 20.0, 20.0          # MPa

# Componentes intrínsecas (2.7) y (2.8) para varios planos
σθ(θ) = σx*cosd(θ)^2 + τxy*sind(2θ) + σy*sind(θ)^2
τθ(θ) = (σy - σx)/2*sind(2θ) + τxy*cosd(2θ)

println(" θ (°)    σθ (MPa)   τθ (MPa)")
for θ in (0, 30, 45, 60, 90)
    println(lpad(θ, 5), lpad(round(σθ(θ), digits = 3), 11), lpad(round(τθ(θ), digits = 3), 11))
end

# Tensiones principales (2.19) y dirección de σ1 (2.21)
C = (σx + σy)/2
R = sqrt(((σx - σy)/2)^2 + τxy^2)
σ1, σ2 = C + R, C - R
θ1 = atand(2τxy, σx - σy)/2           # atan de dos argumentos: elige la raíz de σ1
println("\nCentro C = $C MPa, radio R = $R MPa")
println("σ1 = $σ1 MPa, σ2 = $σ2 MPa, θ1 = $(round(θ1, digits = 3))°, τmax = R = $R MPa")

# Comprobación con el sistema homogéneo (2.17): ([T] − σ1 I)·n = 0
n = [cosd(θ1), sind(θ1)]
T = [σx τxy; τxy σy]
println("Residuo |([T] − σ1 I) n| = ", round(sqrt(sum(abs2, (T - σ1*[1 0; 0 1]) * n)), sigdigits = 3))

# Cualquier plano cumple la ecuación de la circunferencia de Mohr (2.25)
θ = 30
println("(σθ − C)² + τθ² − R² en θ = 30°: ", round((σθ(θ) - C)^2 + τθ(θ)^2 - R^2, digits = 10) + 0.0)
