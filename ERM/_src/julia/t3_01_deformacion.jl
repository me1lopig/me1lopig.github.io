# Tema 3 · Descomposición del gradiente de desplazamientos: [M] = [I] + [D] + [G]
using LinearAlgebra

# Campo de desplazamientos de ejemplo (coordenadas en m, desplazamientos en m):
#   u = 1e-4 (3x² + 2xy),  v = 1e-4 (x + y²),  w = 1e-4 (z − xz)
∇c(x, y, z) = 1e-4 .* [6x+2y   2x   0;
                        1       2y   0;
                       -z       0    1-x]      # H[i,j] = ∂(u,v,w)_i / ∂(x,y,z)_j

H = ∇c(1.0, 2.0, 1.0)
D = (H + H') / 2          # matriz de deformación (simétrica)
G = (H - H') / 2          # matriz de giro (antisimétrica)

println("Gradiente H en P(1, 2, 1) (×1e-4):"); show(stdout, "text/plain", H .* 1e4); println()
println("\n[D] (×1e-4):"); show(stdout, "text/plain", D .* 1e4); println()
println("\n[G] (×1e-4):"); show(stdout, "text/plain", G .* 1e4); println()

εx, εy, εz = D[1,1], D[2,2], D[3,3]
γxy, γxz, γyz = 2D[1,2], 2D[1,3], 2D[2,3]
ωxy, ωxz, ωyz = G[2,1], G[3,1], G[3,2]
f(x) = round(x * 1e4, digits = 6) + 0.0      # en unidades de 1e-4
println("\nεx = $(f(εx)), εy = $(f(εy)), εz = $(f(εz))   (×1e-4)")
println("γxy = $(f(γxy)), γxz = $(f(γxz)), γyz = $(f(γyz))   (×1e-4)")
println("ωxy = $(f(ωxy)), ωxz = $(f(ωxz)), ωyz = $(f(ωyz))   (×1e-4)")

# (3.22)-(3.23): [G]·dr = ½ rot c × dr  con  ½ rot c = (ωyz, −ωxz, ωxy)
ω = [ωyz, -ωxz, ωxy]
dr = [0.3, -0.5, 0.8]
println("\n|[G]·dr − ω × dr| = ", norm(G*dr - cross(ω, dr)))
println("(3.24) dr · ([G]·dr) = ", dot(dr, G*dr) + 0.0, "   (perpendiculares)")

# Hipótesis de pequeños giros: un giro rígido «grande» produce deformación ficticia
println("\nGiro rígido de ángulo θ: εx lineal = cos θ − 1 (debería ser 0)")
for θ in (0.001, 0.01, 0.1, 0.5)
    println("  θ = $(rpad(θ, 5)) rad  →  εx = ", round(cos(θ) - 1, sigdigits = 3))
end
