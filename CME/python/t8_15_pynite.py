"""El pórtico del problema 6 con PyNite: pip install PyNiteFEA"""
# %% calculo
from Pynite import FEModel3D

m = FEModel3D()
m.add_material("Acero", E=210e6, G=81e6, nu=0.3, rho=78.5)
m.add_section("HEB 220", A=91.0e-4, Iy=2843e-8, Iz=8091e-8, J=76.6e-8)
m.add_section("IPE 400", A=84.5e-4, Iy=1318e-8, Iz=23130e-8, J=51.1e-8)

# El modelo es 3D: se impide a todos los nudos salir del plano
for n, x, y in (("1", 0, 0), ("2", 0, 5), ("3", 8, 5), ("4", 8, 0)):
    m.add_node(n, x, y, 0)
    base = y == 0
    m.def_support(n, base, base, True, True, True, False)
m.add_member("P1", "1", "2", "Acero", "HEB 220")
m.add_member("V", "2", "3", "Acero", "IPE 400")
m.add_member("P2", "4", "3", "Acero", "HEB 220")

m.add_member_dist_load("V", "FY", -18, -18)  # en ejes globales
m.add_member_dist_load("P1", "FX", 4, 4)
m.analyze()

C, V, N4 = "Combo 1", m.members["V"], m.nodes["4"]
print(f"Desplazamiento de 2: {1000*m.nodes['2'].DX[C]:.2f} mm")
print(f"Reacciones en 4: {N4.RxnFX[C]:.2f} y {N4.RxnFY[C]:.2f} kN")
# El flector sale con el signo contrario al de los apuntes
M = [-V.moment("Mz", 0), -V.min_moment("Mz"), -V.moment("Mz", 8)]
print(f"Flector en la viga: {M[0]:.2f}, {M[1]:.2f} y {M[2]:.2f} kN·m")
