using LinearAlgebra, Printf

# Matriz de rigidez de la barra a partir de la flexibilidad del voladizo.
# Con EI = 1 y L = 1 salen los números que multiplican a EI/L³, EI/L² y EI/L.
EI, L = 1.0, 1.0

A   = [L^3/3EI  L^2/2EI; L^2/2EI  L/EI]     # (2.5): v y θ en J
Kjj = inv(A)
H   = [1 0; L 1]                            # (2.7): P_I = -H·P_J
Kij = -H*Kjj
K   = [H*Kjj*H'  Kij; Kij'  Kjj]            # orden: v_I, θ_I, v_J, θ_J

# Articulación en I: se anula el momento M_I (segunda fila) y se elimina θ_I
Ka  = K - K[:,2]*K[2,:]'/K[2,2]

println("Rígida en los dos extremos:")
foreach(f -> @printf("%5.0f %5.0f %5.0f %5.0f\n", f...), eachrow(K))
println("Articulada en I:")
foreach(f -> @printf("%5.0f %5.0f %5.0f %5.0f\n", (f .+ 0.0)...), eachrow(Ka))
