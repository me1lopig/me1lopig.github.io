using LinearAlgebra, Printf

normal(db, β) = [sind(β)*sind(db), sind(β)*cosd(db), cosd(β)]
recta(t, p) = [cosd(p)*sind(t), cosd(p)*cosd(t), -sind(p)]

J = [(135, 30), (300, 70), (215, 85)]
d = [1.42, 0.98, 2.10]                       # separaciones medidas, m
cinta = recta(90, 0)                         # cinta horizontal hacia el este

senδ = [abs(dot(normal(j...), cinta)) for j in J]
s = d .* senδ                                # (2.6)
Jv = sum(1 ./ s)                             # (2.7)
Vb = prod(s) / abs(det(hcat((normal(j...) for j in J)...)))   # (2.8)

for i in 1:3
    @printf("J%d: δ = %2.0f°   d = %.2f m   s = %.2f m\n", i, asind(senδ[i]), d[i], s[i])
end
@printf("Jv = %.1f juntas/m³   Vb = %.2f m³   s1·s2·s3 = %.2f m³\n", Jv, Vb, prod(s))
