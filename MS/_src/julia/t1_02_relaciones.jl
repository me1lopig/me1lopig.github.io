# Tema 1 · Pesos específicos para varios índices de huecos (G = 2,65)
G, γw = 2.65, 9.81
γd(e)      = G / (1 + e) * γw                # (1.12)
γ(e, Sr)   = (G + Sr * e) / (1 + e) * γw     # (1.13)
γsum(e)    = (G - 1) / (1 + e) * γw          # (1.15)

f(x) = lpad(string(round(x, digits = 2)), 8)
println("   e      γd   γ(50 %)    γsat      γ'    (kN/m³)")
for e in 0.3:0.2:0.9
    println(rpad(string(e), 4), f(γd(e)), f(γ(e, 0.5)), "  ", f(γ(e, 1.0)), f(γsum(e)))
end
