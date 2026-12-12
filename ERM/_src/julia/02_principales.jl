# Tensiones y direcciones principales, invariantes y cambio de base
using LinearAlgebra

T = [ 50.0  20.0   0.0;
      20.0  20.0   0.0;
       0.0   0.0 -30.0]          # MPa

# Invariantes del polinomio característico (1.35)
I1 = tr(T)
I2 = T[1,1]*T[2,2] + T[1,1]*T[3,3] + T[2,2]*T[3,3] - T[1,2]^2 - T[1,3]^2 - T[2,3]^2
I3 = det(T)
println("I1 = $I1   I2 = $I2   I3 = $(round(I3, digits = 6))")

# Autovalores y autovectores (matriz simétrica → eigen devuelve una base ortonormal)
F = eigen(Symmetric(T))
orden = sortperm(F.values, rev = true)       # σ1 ≥ σ2 ≥ σ3
σp = F.values[orden]
U  = F.vectors[:, orden]                     # columnas: u1, u2, u3

# El signo de un autovector es arbitrario: primera componente no nula positiva
for i in 1:3
    k = findfirst(x -> abs(x) > 1e-9, U[:, i])
    U[k, i] < 0 && (U[:, i] .*= -1)
end

println("σ1, σ2, σ3 = ", round.(σp, digits = 4), " MPa")
for i in 1:3
    println("u$i = ", round.(U[:, i], digits = 4) .+ 0.0)
end

# Comprobación con los invariantes en ejes principales
println("σ1+σ2+σ3 = ", round(sum(σp), digits = 6),
        "   σ1σ2+σ1σ3+σ2σ3 = ", round(σp[1]σp[2] + σp[1]σp[3] + σp[2]σp[3], digits = 6),
        "   σ1σ2σ3 = ", round(prod(σp), digits = 6))

# Cambio de base (1.51): [T*] = [C][T][C]ᵀ con los autovectores por FILAS en [C]
C = U'
Tstar = map(x -> abs(x) < 1e-10 ? 0.0 : x, C * T * C')   # limpia el ruido de redondeo
println("[T*] =")
show(stdout, "text/plain", Tstar); println()
println("¿C ortogonal?  ", C * C' ≈ I)
