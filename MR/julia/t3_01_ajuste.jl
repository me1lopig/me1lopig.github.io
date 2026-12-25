using Printf, Statistics

σ3 = [0, 5, 10, 20, 30, 40.0]                 # MPa
σ1 = [118, 186, 224, 312, 363, 430.0]

# Recta de mínimos cuadrados y = a + b·x, con su r²
function recta(x, y)
    b = cov(x, y) / var(x)
    mean(y) - b*mean(x), b, cor(x, y)^2
end

# Mohr-Coulomb: σ1 = σc + N·σ3
σc, N, r2 = recta(σ3, σ1)
φ = asind((N - 1)/(N + 1));  c = σc / (2sqrt(N))
@printf("Mohr-Coulomb:  c = %.1f MPa   φ = %.1f°   σc = %.0f MPa   r² = %.3f\n", c, φ, σc, r2)

# Hoek-Brown: (σ1 - σ3)² = σci² + mi·σci·σ3
a, b, r2 = recta(σ3, (σ1 .- σ3).^2)
σci = sqrt(a);  mi = b/σci
@printf("Hoek-Brown:    σci = %.0f MPa   mi = %.1f   r² = %.3f\n", σci, mi, r2)

hb(s) = s + sqrt(mi*σci*s + σci^2)
for s in (0, 2, 60)
    @printf("σ3 = %2d MPa:  σ1 = %3.0f (M-C)   %3.0f (H-B)\n", s, σc + N*s, hb(s))
end
