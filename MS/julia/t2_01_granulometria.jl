# Tema 2 · D10, D30 y D60 por interpolación logarítmica
d = [0.08, 0.16, 0.4, 1.25, 2, 5, 10, 20, 40, 63]       # tamiz, mm
p = [3, 8, 18, 26, 32, 50, 67, 84, 97, 100]             # % que pasa

function tamaño(q)
    i = findfirst(>=(q), p)
    10^(log10(d[i-1]) + (q - p[i-1]) / (p[i] - p[i-1]) * log10(d[i] / d[i-1]))
end

D10, D30, D60 = tamaño.((10, 30, 60))
r(x) = round(x, digits = 2)
println("D10 = $(r(D10)) mm   D30 = $(r(D30)) mm   D60 = $(r(D60)) mm")
println("Cu = $(r(D60 / D10))   Cc = $(r(D30^2 / (D60 * D10)))")
