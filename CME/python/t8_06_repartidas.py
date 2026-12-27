"""Problema 6. Pórtico con cargas repartidas"""
# %% calculo
from cme_calfem import *

pilar = [210e6, 91.0e-4, 8091e-8]           # HEB 220
viga = [210e6, 84.5e-4, 23130e-8]           # IPE 400
ep = [pilar, viga, pilar]
nudos = [(0, 0), (0, 5), (8, 5), (8, 0)]
edof, ex, ey = modelo(nudos, [(1, 2), (2, 3), (4, 3)])

def portico(cubierta, viento):
    global_ = [(viento, 0), (0, -cubierta), (0, 0)]  # cargas en ejes globales
    eq = [a_locales(x, y, *g) for x, y, g in zip(ex, ey, global_)]
    K, f = np.zeros((12, 12)), np.zeros((12, 1))
    for el, x, y, e, q in zip(edof, ex, ey, ep, eq):
        Ke, fe = cfc.beam2e(x, y, e, q)
        K, f = cfc.assem(el, K, Ke, f, fe)
    a, r = cfc.solveq(K, f, np.array([1, 2, 10, 11]))  # bases articuladas
    ed = cfc.extract_ed(edof, a)
    B = [esfuerzos(x, y, e, d, q) for x, y, e, d, q in zip(ex, ey, ep, ed, eq)]
    return a, r, B

casos = {"Cubierta": portico(18, 0), "Viento": portico(0, 4),
         "Las dos": portico(18, 4)}
print("              Rx1      Ry1      Rx4      Ry4      M2       M3    u2 (mm)")
for n, (a, r, B) in casos.items():
    print(f"{n:<9s}" + "".join(f"{r[k, 0]:9.2f}" for k in (0, 1, 9, 10))
          + f"{B[1]['M'][0]:9.2f}{B[1]['M'][-1]:9.2f}{1000*a[3, 0]:9.2f}")
viga2 = casos["Las dos"][2][1]
print(f"Flector máximo en la viga, con las dos: {viga2['M'].max():.2f} kN·m")
# %% dibujo
fig, ax = plt.subplots(1, 3, figsize=(7.6, 2.7), layout="constrained")
for e, (n, (a, r, B)) in zip(ax, casos.items()):
    dibuja(e, B, "M", 0.018, f"{n} (kN·m)", dec=0)
    e.set(xlim=(-2.4, 10.4), ylim=(-0.3, 7.2))
plt.show()
