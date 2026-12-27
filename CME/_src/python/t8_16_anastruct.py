"""El pórtico del problema 6 con anaStruct: pip install anastruct"""
# %% calculo
from anastruct import SystemElements

E = 210e6
s = SystemElements()
s.add_element([[0, 0], [0, 5]], EA=E*91.0e-4, EI=E*8091e-8)
s.add_element([[0, 5], [8, 5]], EA=E*84.5e-4, EI=E*23130e-8)
s.add_element([[8, 5], [8, 0]], EA=E*91.0e-4, EI=E*8091e-8)
s.add_support_hinged([1, 4])                # los nudos se numeran solos
s.q_load(q=-18, element_id=2, direction="y")
s.q_load(q=4, element_id=1, direction="x")
s.solve()

# Reacciones y flector salen con el signo contrario al de los apuntes
R = s.get_node_results_system(4)
M = -s.get_element_results(2, verbose=True)["M"]
print(f"Desplazamiento de 2: {1000*s.get_node_displacements(2)['ux']:.2f} mm")
print(f"Reacciones en 4: {-R['Fx']:.2f} y {-R['Fy']:.2f} kN")
print(f"Flector en la viga: {M[0]:.2f}, {M.max():.2f} y {M[-1]:.2f} kN·m")
# %% dibujo
import matplotlib.pyplot as plt

fig = s.show_bending_moment(show=False, figsize=(6, 4.2))
plt.show()
