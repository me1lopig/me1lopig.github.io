# Tema 4 · Tensión natural e incremento bajo el centro de una zapata
function esquina(B, L, z)                       # factor de influencia de la esquina
    m, n = B / z, L / z
    V, V1 = m^2 + n^2 + 1, (m * n)^2
    a = 2m * n * √V
    (a / (V + V1) * (V + 1) / V + atan(a, V - V1)) / 4π
end
γ, γsat, γw, zw = 18.0, 20.0, 9.81, 2.0         # kN/m³, m
B, L, q = 2.0, 3.0, 150.0                       # m, kPa
for z in (1.0, 2.0, 4.0, 6.0)
    σv0 = γ * min(z, zw) + (γsat - γw) * max(0, z - zw)
    Δσ = 4q * esquina(B / 2, L / 2, z)
    println("z = $z m   σ'v0 = $(round(σv0, digits = 1)) kPa   Δσ = $(round(Δσ, digits = 1)) kPa")
end
