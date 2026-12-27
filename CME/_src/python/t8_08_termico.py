"""Problema 8. Pórtico con la viga caliente"""
# %% calculo
from cme_calfem import *

pilar = [210e6, 106e-4, 11260e-8]           # HEB 240
viga = [210e6, 98.8e-4, 33740e-8]           # IPE 450
ep = [pilar, viga, pilar]
nudos = [(0, 0), (0, 4), (10, 4), (10, 0)]
edof, ex, ey = modelo(nudos, [(1, 2), (2, 3), (4, 3)])

def portico(Tm, Tg, fijos=(1, 2, 3, 10, 11, 12)):
    T = [(0, 0), (Tm, Tg), (0, 0)]          # temperatura solo en la viga
    K, f = np.zeros((12, 12)), np.zeros((12, 1))
    for el, x, y, e, t in zip(edof, ex, ey, ep, T):
        K, f = cfc.assem(el, K, cfc.beam2e(x, y, e), f, carga_termica(x, y, e, *t))
    a, r = cfc.solveq(K, f, np.array(fijos))
    ed = cfc.extract_ed(edof, a)
    B = [esfuerzos(x, y, e, d, T=t) for x, y, e, d, t in zip(ex, ey, ep, ed, T)]
    return a, r, B

art = (1, 2, 10, 11)                        # las mismas bases, articuladas
casos = {"Media": portico(30, 0), "Gradiente": portico(0, 20/0.45),
         "Las dos": portico(30, 20/0.45), "Media, bases art.": portico(30, 0, art)}
print("                     M base   M viga   N viga     u3   v centro   (kN, m; mm)")
for n, (a, r, B) in casos.items():
    p, v = B[0], B[1]
    print(f"{n:<18s}{z(p['M'][0]):>9s}{v['M'][0]:9.2f}{v['N'][0]:9.2f}"
          f"{1000*a[6, 0]:7.2f}{1000*v['v'][32]:11.2f}")
# %% dibujo
fig, ax = plt.subplots(2, 2, figsize=(7.4, 4.0), layout="constrained")
for k, n in enumerate(("Media", "Gradiente")):
    dibuja(ax[0, k], casos[n][2], "M", 0.022, f"{n}: flector (kN·m)")
    dibuja(ax[1, k], casos[n][2], "deformada", 150, "Deformada, ampliada 150 veces")
for e in ax.flat: e.set(xlim=(-2.4, 12.4), ylim=(-0.4, 6))
plt.show()
