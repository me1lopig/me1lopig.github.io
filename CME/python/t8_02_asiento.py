"""Problema 2. Viga con carga puntual y asiento de un apoyo"""
# %% calculo
from cme_calfem import *

ep = [210e6, 98.8e-4, 33740e-8]             # IPE 450
nudos = [(0, 0), (4, 0), (8, 0), (14, 0)]   # el 2, bajo la carga puntual
edof, ex, ey = modelo(nudos, [(1, 2), (2, 3), (3, 4)])
fijos = np.array([1, 2, 8, 11])             # u1, v1, v3 y v4

def viga(P, q, asiento):
    eq = [[0, 0], [0, 0], [0, -q]]
    K, f = np.zeros((12, 12)), np.zeros((12, 1))
    for el, x, y, qe in zip(edof, ex, ey, eq):
        Ke, fe = cfc.beam2e(x, y, ep, qe)
        K, f = cfc.assem(el, K, Ke, f, fe)
    f[5 - 1] += -P                          # carga en el nudo 2
    a, r = cfc.solveq(K, f, fijos, np.array([0, 0, -asiento, 0]))
    ed = cfc.extract_ed(edof, a)
    B = [esfuerzos(x, y, ep, d, qe) for x, y, d, qe in zip(ex, ey, ed, eq)]
    return a, r, B

casos = {"Cargas": viga(80, 15, 0), "Asiento": viga(0, 0, 0.010),
         "Las dos": viga(80, 15, 0.010)}
print("               R1       R3       R4 (kN)   M en 2   M en 3 (kN·m)")
for n, (a, r, B) in casos.items():
    v = [r[1, 0], r[7, 0], r[10, 0], B[0]["M"][-1], B[1]["M"][-1]]
    print(f"{n:<9s}{v[0]:9.2f}{v[1]:9.2f}{v[2]:9.2f}{v[3]:14.2f}{v[4]:9.2f}")
# %% dibujo
fig, ax = plt.subplots(3, 1, figsize=(7.2, 5.4), layout="constrained")
for e, (n, (a, r, B)) in zip(ax, casos.items()):
    dibuja(e, B, "M", 0.012, f"{n}: flector (kN·m)")
    e.set(xlim=(-0.6, 14.6), ylim=(-1.9, 1.6))
plt.show()
