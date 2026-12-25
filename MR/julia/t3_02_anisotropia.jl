using Printf

mc(c, φ, σ3) = (N = (1 + sind(φ))/(1 - sind(φ)); 2c*sqrt(N) + N*σ3)             # (3.2)
debil(c, φ, σ3, β) = φ < β < 90 ?                                              # (3.13)
    σ3 + 2(c + σ3*tand(φ)) / ((1 - tand(φ)/tand(β))*sind(2β)) : Inf

for σ3 in (0, 10, 30)
    print("σ3 = $(lpad(σ3, 2)) MPa: ")
    for β in (0, 30, 45, 60, 75, 90)
        @printf("  %2d° %4.0f", β, min(mc(25, 40, σ3), debil(5, 25, σ3, β)))
    end
    println()
end
