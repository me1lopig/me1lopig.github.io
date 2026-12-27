using LinearAlgebra, Printf

EA, P = 210e6*10e-4, 30.0                       # kN
c, s = 0.8, 0.6                                 # plano inclinado

# Bloque del nudo 3, con las dos barras (tema 3)
e1, e2 = [0.8, -0.6], [1.0, 0.0]
K33 = EA/5*e1*e1' + EA/4*e2*e2'
F3  = [0.0, -P]

LD = [c -s; s c]                                # (5.1)
Kn = LD'*K33*LD                                 # (5.3)
Fn = LD'*F3

un = [Fn[1]/Kn[1,1], 0.0]                       # yⁿ impedido
u3 = LD*un
Rn = Kn*un - Fn                                 # reacción, en los ejes del apoyo

println("K en los ejes del apoyo (kN/m):")
@printf("%10.1f %10.1f\n%10.1f %10.1f\n", Kn[1,1], Kn[1,2], Kn[2,1], Kn[2,2])
@printf("Movimiento según el plano: %.4f mm   (u = %.4f, v = %.4f)\n", 1000un[1], 1000u3...)
@printf("Reacción perpendicular al plano: %.2f kN\n", Rn[2])
@printf("Axiles: N1 = %.2f kN   N2 = %.2f kN\n", EA/5*dot(e1, u3), EA/4*dot(e2, u3))
