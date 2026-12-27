using Printf
include("programa/cme.jl")

E = 210e6                                                        # kPa
A, I, At = 62.6e-4, 11770e-8, 4.91e-4                            # IPE 330 y redondo de 25 mm (m², m⁴)
nudos  = [0.0 0; 0 5; 6 7; 12 5; 12 0]
marco  = [[i, j, E*A, E*I, 0, 0] for (i, j) in ((1, 2), (2, 3), (3, 4), (5, 4))]
tirante = [[2, 4, E*At, 0, 1, 1]]
apoyos = [[1, 1, 1, 0], [5, 1, 1, 0]]
q      = [[1, 4, 0], [2, 0, -6], [3, 0, -6]]                     # viento y carga en la cubierta (kN/m)

for (n, barras) in (("Sin tirante", marco), ("Con tirante", [marco; tirante]))
    r = calcula(nudos, barras, apoyos, repartidas=q)
    Mmax = maximum(maximum(abs(leyes(b, x)[3]) for x in range(0, b.L, 101)) for b in r.B)
    println(n)
    @printf("  Descenso de la cumbrera: %.1f mm   Desplome en 4: %.1f mm\n", -1000r.u[3,2], 1000r.u[4,1])
    @printf("  Reacciones en 1: %.2f y %.2f kN   En 5: %.2f y %.2f kN\n", r.R[1,1:2]..., r.R[5,1:2]...)
    @printf("  Flector máximo: %.1f kN·m\n", Mmax)
    length(barras) > 4 && @printf("  Axil del tirante: %.1f kN\n", leyes(r.B[5], 0)[1])
end
