# Tema 5 · Ley de Hooke generalizada en forma matricial y ecuaciones de Lamé
using LinearAlgebra

E, ν = 210_000.0, 0.30          # acero, MPa
G = E / (2(1 + ν))              # (5.10)
λ = ν*E / ((1 + ν)*(1 - 2ν))    # (5.12)
println("G = $(round(G, digits = 1)) MPa,  λ = $(round(λ, digits = 1)) MPa,  E/(1+ν) = 2G = $(round(2G, digits = 1)) MPa")

# Matriz de flexibilidad S (Hooke, 5.3) en el orden (σx, σy, σz, τxy, τxz, τyz)
S = zeros(6, 6)
S[1:3, 1:3] = (1/E) .* [1 -ν -ν; -ν 1 -ν; -ν -ν 1]
S[4:6, 4:6] = (1/G) .* I(3)

# Matriz de rigidez de Lamé (5.13): σ = C ε
C = zeros(6, 6)
C[1:3, 1:3] = λ .* ones(3, 3) + 2G .* I(3)
C[4:6, 4:6] = G .* I(3)

println("¿C = S⁻¹?  ", isapprox(C, inv(S); rtol = 1e-12))

# Ejemplo: tensiones en MPa → deformaciones en µε
σ = [100.0, -40.0, 20.0, 30.0, 0.0, 0.0]
ε = S * σ
println("\nε = ", round.(ε .* 1e6, digits = 2), " µε   (εx, εy, εz, γxy, γxz, γyz)")
println("e_v = ", round(sum(ε[1:3]) * 1e6, digits = 2), " µε  =  (1−2ν)/E·(σx+σy+σz) = ",
        round((1 - 2ν)/E * sum(σ[1:3]) * 1e6, digits = 2), " µε")
println("Vuelta con Lamé: σ = ", round.(C * ε, digits = 8))

# Tensión plana frente a deformación plana con σx = 100, σy = −40, τxy = 30 MPa
σx, σy = 100.0, -40.0
εz_tp = -ν/E * (σx + σy)                              # (5.29)
σz_dp = ν * (σx + σy)                                 # (5.18)
εx_tp = (σx - ν*σy) / E
εx_dp = (σx*(1 - ν) - ν*σy) / (2G)                    # (5.21)
println("\nTensión plana:      σz = 0,  εz = $(round(εz_tp*1e6, digits = 2)) µε,  εx = $(round(εx_tp*1e6, digits = 2)) µε")
println("Deformación plana:  εz = 0,  σz = $(round(σz_dp, digits = 2)) MPa,  εx = $(round(εx_dp*1e6, digits = 2)) µε")
