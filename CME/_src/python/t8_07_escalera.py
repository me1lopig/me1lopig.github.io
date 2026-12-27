"""Problema 7. Zanca de escalera: carga vertical en una barra inclinada"""
# %% calculo
from cme_calfem import *

ep = [30e6, 0.18, 1*0.18**3/12]             # losa de 1 m × 0,18 m
edof, ex, ey = modelo([(0, 0), (4, 3), (6.5, 3)], [(1, 2), (2, 3)])
cos = 4/5
eq = [a_locales(ex[0], ey[0], 0, -10*cos),  # 10 kN por metro en planta
      a_locales(ex[1], ey[1], 0, -8)]
print("Carga en la zanca, en ejes locales:", np.round(eq[0], 2), "kN/m")

def escalera(fijos):
    K, f = np.zeros((9, 9)), np.zeros((9, 1))
    for el, x, y, q in zip(edof, ex, ey, eq):
        Ke, fe = cfc.beam2e(x, y, ep, q)
        K, f = cfc.assem(el, K, Ke, f, fe)
    a, r = cfc.solveq(K, f, np.array(fijos))
    ed = cfc.extract_ed(edof, a)
    B = [esfuerzos(x, y, ep, d, q) for x, y, d, q in zip(ex, ey, ed, eq)]
    return a, r, B

casos = {"Rodillo en 3": escalera([1, 2, 8]),
         "Apoyo fijo en 3": escalera([1, 2, 7, 8])}
for n, (a, r, B) in casos.items():
    print(n)
    R = [z(r[k, 0]) for k in (0, 1, 6, 7)]
    print(f"  Reacciones en 1: {R[0]} y {R[1]} kN   En 3: {R[2]} y {R[3]} kN")
    M1, M2 = B[0]["M"], B[1]["M"]
    print(f"  Flector: {M1.max():.2f} en la zanca y {M2[0]:.2f} en el quiebro, kN·m")
    print(f"  Axil de la zanca: de {B[0]['N'][0]:.2f} a {B[0]['N'][-1]:.2f} kN")
    print(f"  Descenso del nudo 2: {-1000*a[4, 0]:.2f} mm")
# %% dibujo
fig, ax = plt.subplots(1, 2, figsize=(7.4, 2.7), layout="constrained")
for e, (n, (a, r, B)) in zip(ax, casos.items()):
    dibuja(e, B, "M", 0.025, f"{n}: flector (kN·m)")
    e.set(xlim=(-0.6, 7.2), ylim=(-0.4, 3.9))
plt.show()
