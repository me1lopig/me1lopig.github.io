# Tema 4 · Deformaciones principales, variación de volumen y deformación angular γ12
using LinearAlgebra

# Matriz de deformación [D] (4.32) en µε (1 µε = 1e-6)
εx, εy, εz = 800.0, -200.0, 300.0
γxy, γxz, γyz = 600.0, 0.0, -400.0
D = [εx      γxy/2   γxz/2;
     γxy/2   εy      γyz/2;
     γxz/2   γyz/2   εz] .* 1e-6

# Deformaciones y direcciones principales (4.5)-(4.8)
F = eigen(Symmetric(D))
orden = sortperm(F.values, rev = true)
ε = F.values[orden]; U = F.vectors[:, orden]
println("ε1, ε2, ε3 = ", round.(ε .* 1e6, digits = 2), " µε")
I1 = tr(D)
println("I1 = e_v = ", round(I1 * 1e6, digits = 2), " µε   (ε1+ε2+ε3 = ", round(sum(ε) * 1e6, digits = 2), ")")

# Variación de volumen (4.31): exacta frente a la lineal
ev_exacta = prod(1 .+ ε) - 1
println("e_v exacta (1+ε1)(1+ε2)(1+ε3) − 1 = ", round(ev_exacta * 1e6, digits = 4), " µε  → error relativo ",
        round(abs(ev_exacta - I1) / abs(I1) * 100, sigdigits = 2), " %")

# Matriz esférica y desviadora (4.34)-(4.36)
εm = I1 / 3
De = εm * I(3)
Dd = D - De
println("εm = ", round(εm * 1e6, digits = 2), " µε;  traza de la desviadora = ", round(tr(Dd), digits = 18) + 0.0)

# Deformación angular de dos direcciones NO perpendiculares (fórmula de γ12)
u1 = normalize([1.0, 0.0, 0.0])
u2 = normalize([1.0, 1.0, 0.0])                 # φ12 = 45°
φ = acos(dot(u1, u2))
εn(u) = dot(u, D * u)                            # (4.14)
γ12 = (2 * dot(u1, D * u2) - (εn(u1) + εn(u2)) * cos(φ)) / sin(φ)

# Comprobación «exacta»: se deforman los dos vectores con [I + D] y se mide el ángulo final
v1 = (I + D) * u1; v2 = (I + D) * u2
φf = acos(dot(v1, v2) / (norm(v1) * norm(v2)))
println("\nγ12 por la fórmula = ", round(γ12 * 1e6, digits = 3), " µε")
println("γ12 = φ12 − φ12' medido = ", round((φ - φf) * 1e6, digits = 3), " µε")
