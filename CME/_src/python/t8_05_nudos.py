"""Problema 5. Pórtico con cargas en los nudos"""
# %% calculo
from cme_calfem import *

pilar = [210e6, 78.1e-4, 5696e-8]           # HEB 200
viga = [210e6, 62.6e-4, 11770e-8]           # IPE 330
ep = [pilar, viga, pilar]
nudos = [(0, 0), (0, 4), (6, 4), (6, 0)]
edof, ex, ey = modelo(nudos, [(1, 2), (2, 3), (4, 3)])  # pilares, hacia arriba

K, f = np.zeros((12, 12)), np.zeros((12, 1))
for el, x, y, e in zip(edof, ex, ey, ep):
    K = cfc.assem(el, K, cfc.beam2e(x, y, e))  # sin cargas en las barras
f[4 - 1] = 30                               # H en el nudo 2
f[5 - 1] = f[8 - 1] = -120                  # V en los nudos 2 y 3

a, r = cfc.solveq(K, f, np.array([1, 2, 3, 10, 11, 12]))
ed = cfc.extract_ed(edof, a)
B = [esfuerzos(x, y, e, d) for x, y, e, d in zip(ex, ey, ep, ed)]

print("Nudo    u (mm)   v (mm)   θ (mrad)")
for k in (2, 3):
    print(f"{k:3d}" + "".join(f"{1000*x:10.3f}" for x in a[3*k - 3:3*k, 0]))
print("Base   Rx (kN)  Ry (kN)  M (kN·m)")
for k in (1, 4):
    print(f"{k:3d}" + "".join(f"{x:10.2f}" for x in r[3*k - 3:3*k, 0]))
print(f"Flector en la viga: {B[1]['M'][0]:.2f} y {B[1]['M'][-1]:.2f} kN·m")
# %% dibujo
fig, ax = plt.subplots(1, 2, figsize=(7.2, 3.1), layout="constrained")
dibuja(ax[0], B, "M", 0.022, "Flector (kN·m)")
dibuja(ax[1], B, "deformada", 60, "Deformada, ampliada 60 veces")
for e in ax: e.set(xlim=(-1.4, 7.4), ylim=(-0.4, 5.2))
plt.show()
