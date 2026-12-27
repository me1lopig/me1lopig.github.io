using LinearAlgebra, Printf

EA, EI, L = 210e6*80e-4, 210e6*6000e-8, 5.0     # kN, kN·m², m
c, s = 0.8, 0.6                                 # cosenos de la barra 2-3

n, a, b, d = EA/L, 12EI/L^3, 6EI/L^2, EI/L
Kl = [ n   0   0  -n   0   0                    # (2.9), en ejes locales
       0   a   b   0  -a   b
       0   b  4d   0  -b  2d
      -n   0   0   n   0   0
       0  -a  -b   0   a  -b
       0   b  2d   0  -b  4d]

LD = [c -s 0; s c 0; 0 0 1]                     # (2.18)
Lb = [LD zeros(3,3); zeros(3,3) LD]
K  = Lb*Kl*Lb'                                  # (2.21)

δ  = [0, 0, 0, 0.002, -0.001, 0.001]            # movimientos globales (m, rad)
δl = Lb'*δ
Pl = Kl*δl

println("Bloque JJ de K en ejes globales (kN, m):")
for i in 4:6
    @printf("%12.2f %12.2f %12.2f\n", K[i,4:6]...)
end
@printf("Simétrica: %s   rango: %d de 6\n", K ≈ K' ? "sí" : "no", rank(K, rtol=1e-9))
@printf("δ' en J: %.1f mm, %.1f mm, %.1f mrad\n", 1000δl[4:6]...)
@printf("P' en I: %9.3f %9.3f %9.3f\n", Pl[1:3]...)
@printf("P' en J: %9.3f %9.3f %9.3f\n", Pl[4:6]...)
