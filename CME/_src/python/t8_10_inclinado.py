"""Problema 10. Pórtico con un apoyo no concordante"""
# %% calculo
from cme_calfem import *

pilar = [210e6, 106e-4, 11260e-8]           # HEB 240
viga = [210e6, 84.5e-4, 23130e-8]           # IPE 400
ep = [pilar, viga, pilar]
nudos = [(0, 0), (0, 4), (6, 4), (6, 1)]
edof, ex, ey = modelo(nudos, [(1, 2), (2, 3), (4, 3)])
eq = [[0, 0], [0, -18], [0, 0]]
alfa = np.radians(20)                       # inclinación del plano
c, s = np.cos(alfa), np.sin(alfa)

K, f = np.zeros((12, 12)), np.zeros((12, 1))
for el, x, y, e, q in zip(edof, ex, ey, ep, eq):
    Ke, fe = cfc.beam2e(x, y, e, q)
    K, f = cfc.assem(el, K, Ke, f, fe)
f[4 - 1] += 15                              # H en el nudo 2

# A. Ejes propios en el nudo 4: el 10 sigue el plano y el 11 es perpendicular
G = np.eye(12)
G[9:11, 9:11] = [[c, -s], [s, c]]           # (5.1)
an, rn = cfc.solveq(G.T @ K @ G, G.T @ f, np.array([1, 2, 3, 11]))
a = G @ an                                  # vuelta a los ejes globales
ed = cfc.extract_ed(edof, a)
B = [esfuerzos(x, y, e, d, q) for x, y, e, d, q in zip(ex, ey, ep, ed, eq)]

print(f"Movimiento del apoyo según el plano: {1000*an[9, 0]:.3f} mm")
Rn, M = rn[10, 0], B[1]["M"]
print(f"Reacción perpendicular al plano: {Rn:.2f} kN")
print(f"  En ejes globales: {-s*Rn:.2f} y {c*Rn:.2f} kN")
print(f"Empotramiento: {rn[0, 0]:.2f} y {rn[1, 0]:.2f} kN   M = {rn[2, 0]:.2f} kN·m")
print(f"Flector en la viga: {M[0]:.2f}, {M.max():.2f} y {M[-1]:.2f} kN·m")

# B. Comprobación: una biela muy rígida, perpendicular al plano, en lugar del apoyo
K2, f2 = np.zeros((14, 14)), np.vstack([f, [[0], [0]]])
K2[:12, :12] = K
Kb = cfc.bar2e([6 + s, 6], [1 - c, 1], [1e10, 1])  # de 1 m, desde un punto fijo
K2 = cfc.assem(np.array([13, 14, 10, 11]), K2, Kb)
a2, r2 = cfc.solveq(K2, f2, np.array([1, 2, 3, 13, 14]))
desliza = 1000*(c*a2[9, 0] + s*a2[10, 0])
print(f"Con una biela: {desliza:.3f} mm y {np.hypot(*r2[12:, 0]):.2f} kN")
# %% dibujo
fig, ax = plt.subplots(1, 2, figsize=(7.2, 3.0), layout="constrained")
dibuja(ax[0], B, "M", 0.018, "Flector (kN·m)")
dibuja(ax[1], B, "deformada", 40, "Deformada, ampliada 40 veces")
for e in ax:
    e.plot([6 - 1.1*c, 6 + 1.1*c], [1 - 1.1*s, 1 + 1.1*s], color="#a8641f", lw=1.5)
plt.show()
