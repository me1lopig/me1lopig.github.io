"""Problema 9. Pórtico con movimientos en un apoyo"""
# %% calculo
from cme_calfem import *

pilar = [210e6, 78.1e-4, 5696e-8]           # HEB 200
viga = [210e6, 62.6e-4, 11770e-8]           # IPE 330
ep = [pilar, viga, pilar]
edof, ex, ey = modelo([(0, 0), (0, 4), (6, 4), (6, 0)], [(1, 2), (2, 3), (4, 3)])
fijos = np.array([1, 2, 3, 10, 11, 12])

K = np.zeros((12, 12))
for el, x, y, e in zip(edof, ex, ey, ep):
    K = cfc.assem(el, K, cfc.beam2e(x, y, e))

def mueve(dx=0, dy=0, giro=0):              # movimiento de la base 4
    a, r = cfc.solveq(K, np.zeros((12, 1)), fijos, np.array([0, 0, 0, dx, dy, giro]))
    ed = cfc.extract_ed(edof, a)
    return a, r, [esfuerzos(x, y, e, d) for x, y, e, d in zip(ex, ey, ep, ed)]

casos = {"Asiento, 12 mm": mueve(dy=-0.012), "Desplaz., 5 mm": mueve(dx=0.005),
         "Giro, −2 mrad": mueve(giro=-0.002),
         "Los tres": mueve(0.005, -0.012, -0.002)}
print("                    Rx4      Ry4 (kN)  M1       M2       M3       M4 (kN·m)")
for n, (a, r, B) in casos.items():
    M = [B[0]["M"][0], B[1]["M"][0], B[1]["M"][-1], B[2]["M"][0]]
    print(f"{n:<15s}{z(r[9, 0]):>9s}{z(r[10, 0]):>9s}"
          + "".join(f"{v:9.2f}" for v in M))

# Reacciones de la base 4 para movimientos unidad: la matriz es simétrica
R = np.column_stack([mueve(*u)[1][9:, 0] for u in np.eye(3)])
print("Rigidez del apoyo 4 (kN, m):")
print(np.round(R, 1) + 0)
# %% dibujo
fig, ax = plt.subplots(2, 3, figsize=(7.6, 4.0), layout="constrained")
for k, (n, (a, r, B)) in enumerate(list(casos.items())[:3]):
    dibuja(ax[0, k], B, "M", 0.045, f"{n} (kN·m)")
    dibuja(ax[1, k], B, "deformada", 80)
for e in ax.flat: e.set(xlim=(-1.7, 7.7), ylim=(-1.2, 5.2))
plt.show()
