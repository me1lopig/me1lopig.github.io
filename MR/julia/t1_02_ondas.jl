using Printf

# ρ en kg/m³ y velocidades en m/s: los módulos salen en Pa
function dinamico(ρ, Vp, Vs)
    G = ρ*Vs^2
    ν = (Vp^2 - 2Vs^2) / (2*(Vp^2 - Vs^2))      # (1.15)
    (; ν, G, E = 2G*(1 + ν))
end

for (nombre, ρ, Vp, Vs) in (("granito sano", 2650, 5000, 2900),
                            ("granito alterado", 2400, 2500, 1500))
    r = dinamico(ρ, Vp, Vs)
    @printf("%-17s ν = %.2f   G = %4.1f GPa   E = %4.1f GPa\n", nombre, r.ν, r.G/1e9, r.E/1e9)
end
