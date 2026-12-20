# Tema 5 · Consolidación por diferencias finitas, con drenaje por las dos caras
function consolida(T; n = 40, λ = 0.4)
    Δz = 2 / n; pasos = round(Int, T / (λ * Δz^2)); λ = T / (pasos * Δz^2)    # z/H entre 0 y 2
    u = ones(n + 1); u[1] = u[end] = 0.0
    for _ in 1:pasos
        u[2:n] += λ * (u[3:n+1] - 2u[2:n] + u[1:n-1])
    end
    1 - sum(u) * Δz / 2
end
serie(T) = 1 - sum(2 / M^2 * exp(-M^2 * T) for M in (π / 2) * (1:2:201))
for T in (0.05, 0.197, 0.5, 0.848)
    println("Tv = $(rpad(T, 5))   U (dif. finitas) = $(round(100consolida(T), digits = 1)) %   U (serie) = $(round(100serie(T), digits = 1)) %")
end
