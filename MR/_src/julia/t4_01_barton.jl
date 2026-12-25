using Printf

# Medidas de campo: rebotes, peso específico (kN/m³), φb, ángulo y espesor en la mesa
r, R, γ, φb, α, h = 36, 45, 26.0, 32.0, 62.0, 0.10

φr  = φb - 20 + 20r/R                                  # (4.9)
JCS = 10^(0.00088γ*r + 1.01)                           # (4.10)
σm  = γ/1000 * h * cosd(α)                             # MPa
JRC = (α - φr) / log10(JCS/σm)                         # (4.11)
@printf("φr = %.0f°   JCS = %.0f MPa   JRC = %.1f\n", φr, JCS, JRC)

# De la muestra de 10 cm a la junta de 2 m             # (4.12)
k = 2.0/0.10
JRCn, JCSn = JRC * k^(-0.02JRC), JCS * k^(-0.03JRC)
@printf("A 2 m: JCSn = %.0f MPa   JRCn = %.1f\n", JCSn, JRCn)

# Losa de 8 m sobre un plano que buza 35°
t, β = 8.0, 35.0
σ, τ = γ/1000*t*cosd(β), γ/1000*t*sind(β)
pico(σ, jrc, jcs) = min(70, φr + jrc*log10(jcs/σ))     # (4.6)
FS(φ, u=0) = (σ - u)*tand(φ)/τ
@printf("σn = %.3f MPa   τ = %.3f MPa\n", σ, τ)
@printf("Sin corregir la escala: φp = %.1f°   FS = %.2f\n", pico(σ, JRC, JCS), FS(pico(σ, JRC, JCS)))
@printf("Con la escala:          φp = %.1f°   FS = %.2f\n", pico(σ, JRCn, JCSn), FS(pico(σ, JRCn, JCSn)))
@printf("Residual:               φr = %.1f°   FS = %.2f\n", φr, FS(φr))

for u in (0.01, 0.02, 0.03)
    @printf("u = %.2f MPa (%.0f m de agua): FS = %.2f\n", u, u/0.00981, FS(pico(σ - u, JRCn, JCSn), u))
end
