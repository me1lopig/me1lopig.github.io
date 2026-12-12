# Tema 7 · Criterios de agotamiento: tensiones equivalentes de los cinco criterios
using LinearAlgebra

ν = 0.30
σe = 275.0                                    # MPa (acero S275)

# Estado tensional general (MPa)
T = [120.0  60.0  0.0;
      60.0 -40.0 30.0;
       0.0  30.0 50.0]

σ = sort(eigvals(Symmetric(T)), rev = true)   # σ1 ≥ σ2 ≥ σ3
s1, s2, s3 = σ

equivalentes = Dict(
    "Rankine-Lamé"     => maximum(abs.(σ)),
    "Saint-Venant"     => maximum(abs.([s1 - ν*(s2 + s3), s2 - ν*(s1 + s3), s3 - ν*(s1 + s2)])),
    "Tresca-Guest"     => s1 - s3,
    "Beltrami-Haigh"   => sqrt(s1^2 + s2^2 + s3^2 - 2ν*(s1*s2 + s2*s3 + s1*s3)),
    "Von Mises-Hencky" => sqrt(((s1 - s2)^2 + (s2 - s3)^2 + (s3 - s1)^2) / 2),
)

println("Tensiones principales (MPa): ", round.(σ, digits = 3))
println("\nCriterio              σeq (MPa)   coef. seguridad σe/σeq")
for k in ["Rankine-Lamé", "Saint-Venant", "Tresca-Guest", "Beltrami-Haigh", "Von Mises-Hencky"]
    println(rpad(k, 20), lpad(round(equivalentes[k], digits = 2), 10), lpad(round(σe / equivalentes[k], digits = 3), 14))
end

# Von Mises con las componentes cartesianas (7.53) y con el invariante I2 del desviador (7.50)
I1 = tr(T); I2 = (I1^2 - tr(T * T)) / 2
I2d = I2 - I1^2 / 3
vm_xyz = sqrt(((T[1,1]-T[2,2])^2 + (T[2,2]-T[3,3])^2 + (T[3,3]-T[1,1])^2 + 6*(T[1,2]^2 + T[1,3]^2 + T[2,3]^2)) / 2)
println("\nVon Mises con (7.53): ", round(vm_xyz, digits = 6), "   con √(−3·I2d): ", round(sqrt(-3I2d), digits = 6))

# Una presión hidrostática no cambia Tresca ni Von Mises
p = -500.0
σp = σ .+ p
println("Con σ + p·I (p = $p): Tresca = ", round(σp[1] - σp[3], digits = 6),
        "   Von Mises = ", round(sqrt(((σp[1]-σp[2])^2 + (σp[2]-σp[3])^2 + (σp[3]-σp[1])^2) / 2), digits = 6))

# Cortadura pura: τ de agotamiento en unidades de σe (ensayos de Lode: ≈ 0,56)
println("\nCortadura pura τ/σe:  Rankine = 1.000   Saint-Venant = ", round(1 / (1 + ν), digits = 3),
        "   Tresca = 0.500   Beltrami = ", round(1 / sqrt(2(1 + ν)), digits = 3),
        "   Von Mises = ", round(1 / sqrt(3), digits = 3))
