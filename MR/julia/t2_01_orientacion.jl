using LinearAlgebra, Printf

# Normal de un plano (dirección de buzamiento, buzamiento), hacia arriba: x este, y norte, z arriba
normal(db, β) = [sind(β)*sind(db), sind(β)*cosd(db), cosd(β)]          # (2.2)

function interseccion(p1, p2)                                          # (2.5)
    v = normalize(cross(normal(p1...), normal(p2...)))
    v[3] > 0 && (v = -v)                                               # siempre hacia abajo
    mod(atand(v[1], v[2]), 360), asind(-v[3])
end

J = [(135, 30), (300, 70), (215, 85)]
for (i, k) in ((1, 2), (1, 3), (2, 3))
    t, p = interseccion(J[i], J[k])
    θ = acosd(abs(dot(normal(J[i]...), normal(J[k]...))))
    @printf("J%d y J%d: recta %03.0f/%02.0f   ángulo %.0f°\n", i, k, t, p, θ)
end
