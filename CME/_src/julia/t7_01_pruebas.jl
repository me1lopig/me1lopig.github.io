using Printf
include("programa/cme.jl")

EA, EI = 210e6*80e-4, 210e6*6000e-8                              # kN, kN·m²
emp, rod = [1, 1, 1], [0, 1, 0]
X5 = [0.0 0; 0 3; 4 6; 4 0; 4 3]                                 # pórtico de cinco nudos
B5 = [[i, j, EA, EI, 0, 0] for (i, j) in ((1, 2), (2, 3), (5, 2), (5, 3), (5, 4))]
A5 = [[1; emp], [4; emp]]
F5 = [[2, 30, 0, 0], [3, 0, -60, 0]]
XL = [0.0 0; 0 3; 4 3]                                           # pilar y viga, sin alargamientos
BL = [[1, 2, 1e9, EI, 0, 0], [2, 3, 1e9, EI, 0, 0]]

casos = [
    ("T3 Ménsula, v3 (mm)", calcula([0.0 3; 0 0; 4 0], [[1, 3, 2.1e5, 0, 1, 1], [2, 3, 2.1e5, 0, 1, 1]],
        [[1, 1, 1, 0], [2, 1, 1, 0]], cargas=[[3, 0, -30, 0]]), r -> 1000r.u[3,2], -3.000),
    ("T3 Pórtico, u2 (mm)", calcula(X5, B5, A5, cargas=F5), r -> 1000r.u[2,1], 3.787),
    ("T3 Pórtico, M4 (kN·m)", calcula(X5, B5, A5, cargas=F5), r -> r.R[4,3], 25.75),
    ("T4 Viga, M1 (kN·m)", calcula([0.0 0; 6 0; 10 0], [[1, 2, EA, EI, 0, 0], [2, 3, EA, EI, 0, 0]],
        [[1; emp], [2; rod], [3; rod]], repartidas=[[1, 0, -20]]), r -> r.R[1,3], 74.12),
    ("T4 Pórtico, M4 (kN·m)", calcula(X5, B5, A5, repartidas=[[3, 0, -20]], termicas=[[2, 30, 0]],
        asientos=[[4, 0, -0.010, 0]]), r -> r.R[4,3], 14.84),
    ("T4 Rótula, qL²/8 (kN·m)", calcula([0.0 0; 6 0], [[1, 2, EA, EI, 0, 1]], [[1; emp], [2, 1, 1, 0]],
        repartidas=[[1, 0, -20]]), r -> r.R[1,3], 90.00),
    ("T5 Muelle, M4 (kN·m)", calcula(X5, B5, [[1; emp], [4, 1, 1, 0]], cargas=F5,
        muelles=[[4, 0, 0, 1e4]]), r -> r.R[4,3], 13.45),
    ("T6 Pilar y viga, R3 (kN)", calcula(XL, BL, [[1; emp], [3; rod]], cargas=[[2, 30, 0, 0]]), r -> r.R[3,2], 7.79)]

println("Caso                        programa   apuntes   equilibrio")
for (n, r, f, ref) in casos
    @printf("%s%9.3f %9.2f   %s\n", rpad(n, 27), f(r), ref, maximum(abs, comprueba(r)) < 1e-6 ? "sí" : "NO")
end
