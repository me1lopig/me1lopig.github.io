"""Problema 3. Viga con una rótula"""
# %% calculo
from cme_calfem import *

ep = [210e6, 72.7e-4, 16270e-8]             # IPE 360
edof, ex, ey = modelo([(0, 0), (4, 0), (10, 0)], [(1, 2), (2, 3)])
edof[1, 2] = 10                             # giro propio de la barra 2
q = [0, -15]

K, f = np.zeros((10, 10)), np.zeros((10, 1))  # 10 movimientos, no 9
for el, x, y in zip(edof, ex, ey):
    Ke, fe = cfc.beam2e(x, y, ep, q)
    K, f = cfc.assem(el, K, Ke, f, fe)
a, r = cfc.solveq(K, f, np.array([1, 2, 3, 8]))  # empotramiento en 1 y v3
ed = cfc.extract_ed(edof, a)
B = [esfuerzos(x, y, ep, d, q) for x, y, d in zip(ex, ey, ed)]

print("Movimientos de cada barra:")
print(edof)
print(f"Descenso de la rótula: {-1000*a[4, 0]:.2f} mm")
print(f"Giros en la rótula: {1000*a[5, 0]:.2f} y {1000*a[9, 0]:.2f} mrad")
print(f"Reacciones: R1 = {r[1, 0]:.2f}   R3 = {r[7, 0]:.2f} kN")
print(f"            M1 = {r[2, 0]:.2f} kN·m")
print(f"Flector en la rótula: {z(B[0]['M'][-1])} kN·m")
print(f"Flector máximo en la barra 2: {B[1]['M'].max():.2f} kN·m")
# %% dibujo
fig, ax = plt.subplots(2, 1, figsize=(7.2, 3.7), layout="constrained")
dibuja(ax[0], B, "M", 0.005, "Flector (kN·m)")
dibuja(ax[1], B, "deformada", 30, "Deformada, ampliada 30 veces")
plt.show()
