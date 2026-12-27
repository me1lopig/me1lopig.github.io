"""Problema 1. Viga continua con voladizo"""
# %% calculo
from cme_calfem import *

ep = [210e6, 84.5e-4, 23130e-8]             # IPE 400, en kPa, m² y m⁴
nudos = [(0, 0), (6, 0), (11, 0), (13, 0)]
edof, ex, ey = modelo(nudos, [(1, 2), (2, 3), (3, 4)])
q = [0, -24]                                # kN/m, en ejes locales

# 1. Matriz y cargas de cada barra, y ensamblaje
K, f = np.zeros((12, 12)), np.zeros((12, 1))
for el, x, y in zip(edof, ex, ey):
    Ke, fe = cfc.beam2e(x, y, ep, q)
    K, f = cfc.assem(el, K, Ke, f, fe)
f[11 - 1] += -15                            # 15 kN en el extremo (v4)

# 2. Apoyos y solución
fijos = np.array([1, 2, 3, 5, 8])           # empotramiento en 1, v2 y v3
a, r = cfc.solveq(K, f, fijos)

# 3. Esfuerzos
ed = cfc.extract_ed(edof, a)
B = [esfuerzos(x, y, ep, d, q) for x, y, d in zip(ex, ey, ed)]

print(f"Giros:      θ2 = {1000*a[5, 0]:.3f} mrad   θ3 = {1000*a[8, 0]:.3f} mrad")
print(f"Flecha en el extremo: {-1000*a[10, 0]:.2f} mm")
print(f"Reacciones: R1 = {r[1, 0]:.2f}   R2 = {r[4, 0]:.2f}   R3 = {r[7, 0]:.2f} kN")
print(f"            M1 = {r[2, 0]:.2f} kN·m")
print(f"Flectores:  en 2, {B[0]['M'][-1]:.2f}   en 3, {B[1]['M'][-1]:.2f} kN·m")
print(f"Suma: {r[[1, 4, 7], 0].sum():.2f} kN   Cargas: {24*13 + 15:.2f} kN")
# %% dibujo
fig, ax = plt.subplots(2, 1, figsize=(7.2, 3.4), layout="constrained")
dibuja(ax[0], B, "M", 0.018, "Flector (kN·m), en el lado traccionado")
dibuja(ax[1], B, "deformada", 120, "Deformada, ampliada 120 veces")
ax[0].set(xlim=(-0.7, 13.7), ylim=(-1.4, 2.2))
ax[1].set(xlim=(-0.7, 13.7), ylim=(-1.1, 0.8))
plt.show()
