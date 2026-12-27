"""Problema 12. Pórtico de dos plantas con combinaciones de acciones"""
# %% calculo
from cme_calfem import *

pilar = [210e6, 106e-4, 11260e-8]           # HEB 240
viga = [210e6, 72.7e-4, 16270e-8]           # IPE 360
nudos = [(0, 0), (6, 0), (0, 4), (6, 4), (0, 7.5), (6, 7.5)]
barras = [(1, 3), (2, 4), (3, 5), (4, 6), (3, 4), (5, 6)]
ep = [pilar]*4 + [viga]*2
edof, ex, ey = modelo(nudos, barras)
fijos = np.array([1, 2, 3, 4, 5, 6])

K = np.zeros((18, 18))                      # una sola matriz para todo
for el, x, y, e in zip(edof, ex, ey, ep):
    K = cfc.assem(el, K, cfc.beam2e(x, y, e))

def hipotesis(q=0, H=(0, 0), T=0):
    eq = [[0, 0]]*4 + [[0, -q]]*2           # carga en las vigas
    Tb = [(0, 0)]*4 + [(T, 0)]*2            # temperatura en las vigas
    f = np.zeros((18, 1))
    for el, x, y, e, w, t in zip(edof, ex, ey, ep, eq, Tb):
        f[el - 1] += cfc.beam2e(x, y, e, w)[1] + carga_termica(x, y, e, *t)
    f[7 - 1] += H[0]                        # viento en los nudos 3 y 5
    f[13 - 1] += H[1]
    a, r = cfc.solveq(K, f, fijos)
    ed = cfc.extract_ed(edof, a)
    B = [esfuerzos(*b) for b in zip(ex, ey, ep, ed, eq, Tb)]
    return dict(a=a[:, 0], **{k: np.array([b[k] for b in B]) for k in ("M", "N")})

H = dict(G=hipotesis(q=22), Q=hipotesis(q=12),
         V=hipotesis(H=(14, 8)), T=hipotesis(T=25))
comb = {"C1: 1,35 G + 1,5 Q + 0,9 V": dict(G=1.35, Q=1.5, V=0.9),
        "C2: 1,35 G + 1,05 Q + 1,5 V": dict(G=1.35, Q=1.05, V=1.5),
        "C3: 0,8 G + 1,5 V": dict(G=0.8, V=1.5),
        "C4: 1,35 G + 1,05 Q + 1,5 T": dict(G=1.35, Q=1.05, T=1.5)}
C = {n: {k: sum(g*H[h][k] for h, g in c.items()) for k in ("a", "M", "N")}
     for n, c in comb.items()}

print("                               M en vigas      M en pilares   N en 2–4     u6")
print("                             mín.      máx.      |máx.|          (kN)     (mm)")
for n, c in {**H, **C}.items():
    Mv, Mp = c["M"][4:], abs(c["M"][:4])
    print(f"{n:<28s}{Mv.min():6.1f}{Mv.max():10.1f}{Mp.max():11.1f}"
          f"{c['N'][1, 0]:14.1f}{1000*c['a'][15]:9.2f}")
# %% dibujo
Mmax, Mmin = (g([c["M"] for c in C.values()], axis=0) for g in (np.max, np.min))
fig, ax = plt.subplots(1, 2, figsize=(7.4, 4.1), layout="constrained")
s = np.linspace(0, 1, 65)
def leyes(M):
    return [dict(x=x, y=y, s=s*direccion(x, y)[0], M=m) for x, y, m in zip(ex, ey, M)]
C2 = list(C.values())[1]
dibuja(ax[0], leyes(C2["M"]), "M", 0.008, "C2: flector (kN·m)", dec=0)
for M in (Mmax, Mmin):
    dibuja(ax[1], leyes(M), "M", 0.008, "Envolvente de C1 a C4 (kN·m)", rotulos=False)
for e in ax: e.set(xlim=(-2, 8), ylim=(-0.3, 9))
plt.show()
