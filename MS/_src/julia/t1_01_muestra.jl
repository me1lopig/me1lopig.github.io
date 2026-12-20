# Tema 1 · Estado de un suelo a partir de una muestra inalterada
γw = 9.81                                    # kN/m³
M, Md, V, G = 480.0, 400.0, 250.0, 2.70      # g, g, cm³, adimensional

# Reparto en fases (1 g de agua ocupa 1 cm³)
Vs = Md / G
Vv = V - Vs
Vw = M - Md

w  = (M - Md) / Md                           # (1.6)
γ  = M / V * γw                              # (1.8)
γd = γ / (1 + w)                             # (1.10)
e, n, Sr = Vv / Vs, Vv / V, Vw / Vv          # (1.3), (1.2), (1.5)

r(x, d = 3) = round(x, digits = d)
println("w  = $(r(100w, 1)) %     e  = $(r(e))     n = $(r(100n, 1)) %     Sr = $(r(100Sr, 1)) %")
println("γ  = $(r(γ, 2))   γd = $(r(γd, 2)) kN/m³")
println("γsat = $(r((G + e) / (1 + e) * γw, 2))   γ' = $(r((G - 1) / (1 + e) * γw, 2)) kN/m³")
println("Comprobación (1.11): Sr·e = $(r(Sr * e, 4))   w·G = $(r(w * G, 4))")
