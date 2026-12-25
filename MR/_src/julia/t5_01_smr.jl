using Printf

# RQD a partir de los espaciados de tres familias (m)
s  = [0.30, 0.20, 0.25]
Jv = sum(1 ./ s)                                       # (2.7)
RQD = clamp(110 - 2.5Jv, 0, 100)                       # (5.4)
@printf("Jv = %.1f juntas/m³   RQD = %.0f %%\n", Jv, RQD)

puntos(v, tabla) = tabla[findfirst(t -> v >= t[1], tabla)][2]
p_sc  = puntos(80,  [(250, 15), (100, 12), (50, 7), (25, 4), (5, 2), (1, 1), (-Inf, 0)])
p_rqd = puntos(RQD, [(90, 20), (75, 17), (50, 13), (25, 8), (-Inf, 3)])
p_s   = puntos(0.30, [(2, 20), (0.6, 15), (0.2, 10), (0.06, 8), (-Inf, 5)])
estado, agua = 2 + 4 + 3 + 6 + 5, 10
RMRb = p_sc + p_rqd + p_s + estado + agua              # (5.5)
@printf("RMR básico = %d + %d + %d + %d + %d = %d\n", p_sc, p_rqd, p_s, estado, agua, RMRb)

F1, F2, F4 = 0.85, 0.85, 8                             # A = 8°, βj = 40°, voladura suave
F3(C) = C > 10 ? 0 : C > 0 ? -6 : C == 0 ? -25 : C >= -10 ? -50 : -60
for βs in (65, 45, 40, 35)
    @printf("Talud a %d°:  F3 = %3d   SMR = %.0f\n", βs, F3(40 - βs), RMRb + F1*F2*F3(40 - βs) + F4)   # (5.8)
end
