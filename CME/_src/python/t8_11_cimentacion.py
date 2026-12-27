"""Problema 11. Viga de cimentación sobre terreno elástico"""
# %% calculo
from cme_calfem import *

b, h = 1.2, 0.6                             # sección de la viga (m)
ks = 30e3                                   # módulo de balasto (kN/m³)
ep = [30e6, b*h, b*h**3/12, 0, ks*b]        # E, A, I, kX y kY
P = {0.5: 350, 5: 600, 9.5: 350}            # posición y carga, m y kN

def cimentacion(n):                         # n: barras en cada tramo
    tramos = [0, 0.5, 5, 9.5, 10]
    X = np.unique(np.concatenate([np.linspace(i, j, n + 1)
                                  for i, j in zip(tramos, tramos[1:])]))
    edof, ex, ey = modelo([(x, 0) for x in X], [(k, k + 1) for k in range(1, len(X))])
    N = 3*len(X)
    K, f = np.zeros((N, N)), np.zeros((N, 1))
    for el, x, y in zip(edof, ex, ey):
        K = cfc.assem(el, K, cfc.beam2we(x, y, ep))
    for x, p in P.items():
        f[3*np.argmin(abs(X - x)) + 1] += -p
    a, r = cfc.solveq(K, f, np.array([1]))  # solo se impide el deslizamiento
    ed = cfc.extract_ed(edof, a)
    es = [cfc.beam2ws(x, y, ep, d, nep=33) for x, y, d in zip(ex, ey, ed)]
    s = np.concatenate([x[0] + e[2][:, 0] for x, e in zip(ex, es)])
    v = np.concatenate([e[1][:, 1] for e in es])
    M = np.concatenate([e[0][:, 2] for e in es])
    return s, v, M

print("Barras   Asiento central (mm)   M en el centro   M entre pilares (kN·m)")
for n in (1, 2, 4, 8, 16):
    s, v, M = cimentacion(n)
    print(f"{4*n:4d}{-1000*np.interp(5, s, v):20.3f}{M.max():18.2f}{M.min():15.2f}")
p = -ks*v                                   # presión sobre el terreno (kPa)
print(f"Presión: de {p.min():.1f} a {p.max():.1f} kPa   Media: {1300/(b*10):.1f} kPa")
print(f"Resultante: {b*np.trapezoid(p, s):.1f} kN   Cargas: {sum(P.values())} kN")
# %% dibujo
fig, ax = plt.subplots(2, 1, figsize=(7.2, 4.0), layout="constrained", sharex=True)
for e, y, t in ((ax[0], M, "Flector (kN·m)"), (ax[1], p, "Presión (kPa)")):
    e.fill_between(s, y, color=CLARO)
    e.plot(s, y, color=AZUL, lw=2)
    e.axhline(0, color=NEGRO, lw=1.5)
    e.invert_yaxis()                        # M, en el lado traccionado
    e.set_ylabel(t)
    e.grid(alpha=0.3)
ax[1].axhline(1300/(b*10), color="#a8641f", ls="--", lw=1.3)
ax[1].set_xlabel("x (m)")
plt.show()
