using Printf

EI, L1, L2, q = 12600.0, 6.0, 4.0, 20.0             # kN·m², m, m, kN/m (hacia abajo)

# Matriz de flexión de una barra, en el orden v_I, θ_I, v_J, θ_J
viga(L) = EI/L^3*[12 6L -12 6L; 6L 4L^2 -6L 2L^2; -12 -6L 12 -6L; 6L 2L^2 -6L 4L^2]

K = zeros(6, 6)
K[1:4,1:4] += viga(L1)
K[3:6,3:6] += viga(L2)

Pe = [q*L1/2, q*L1^2/12, q*L1/2, -q*L1^2/12]        # (4.1), con la carga hacia -y'
F  = zeros(6);  F[1:4] -= Pe                        # (4.10)

libres, fijos = [4, 6], [1, 2, 3, 5]                # giros de 2 y de 3
u = zeros(6)
u[libres] = K[libres,libres] \ F[libres]
R = K[fijos,:]*u - F[fijos]                         # (4.12)
P1 = viga(L1)*u[1:4] + Pe                           # (4.13)
P2 = viga(L2)*u[3:6]

@printf("Giros (mrad): θ2 = %.3f   θ3 = %.3f\n", 1000u[4], 1000u[6])
@printf("Barra 1-2: V_I = %.2f  M_I = %.2f  V_J = %.2f  M_J = %.2f\n", P1...)
@printf("Barra 2-3: V_I = %.2f  M_I = %.2f  V_J = %.2f  M_J = %.2f\n", (round.(P2, digits=6) .+ 0.0)...)
@printf("Reacciones: R1 = %.2f kN  M1 = %.2f kN·m  R2 = %.2f kN  R3 = %.2f kN\n", R...)
