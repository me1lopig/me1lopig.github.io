# Tema 7 · Empuje activo de Rankine con cohesión y sobrecarga
H, γ, c, φ, q = 6.0, 19.0, 5.0, 28.0, 10.0              # m, kN/m³, kPa, °, kPa
Ka = tand(45 - φ / 2)^2
σa(z) = Ka * (q + γ * z) - 2c * √Ka                     # kPa
z0 = max(0, (2c / √Ka - q) / γ)                         # fin de la zona de tracción
Ea = σa(H) * (H - z0) / 2                               # triángulo entre z0 y H
println("Ka = $(round(Ka, digits = 3))   z0 = $(round(z0, digits = 2)) m   σa(H) = $(round(σa(H), digits = 1)) kPa")
println("Ea = $(round(Ea, digits = 1)) kN/m, a $(round((H - z0) / 3, digits = 2)) m del pie")
