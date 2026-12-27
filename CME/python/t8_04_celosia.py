"""Problema 4. Celosía con una barra caliente"""
# %% calculo
from cme_calfem import *

E, A = 210e6, 12e-4
nudos = np.array([(0, 0), (0, 3), (4, 0), (4, 3)], float)
barras = [(1, 3), (2, 4), (3, 4), (1, 4), (2, 3)]
gdl = np.arange(1, 9).reshape(-1, 2)        # solo u y v en cada nudo
edof = np.array([np.r_[gdl[i - 1], gdl[j - 1]] for i, j in barras])
ex, ey = cfc.coordxtr(edof, nudos, gdl)

def celosia(P, T5):
    T = [0, 0, 0, 0, T5]                    # solo se calienta la barra 5
    K, f = np.zeros((8, 8)), np.zeros((8, 1))
    for el, x, y, t in zip(edof, ex, ey, T):
        L, c, s = direccion(x, y)
        fe = E*A*ALFA*t*np.array([[-c, -s, c, s]]).T  # empuja a los dos nudos
        K, f = cfc.assem(el, K, cfc.bar2e(x, y, [E, A]), f, fe)
    f[6 - 1] += -P                          # carga en el nudo 3
    a, r = cfc.solveq(K, f, np.array([1, 2, 3, 4]))
    ed = cfc.extract_ed(edof, a)
    N = [cfc.bar2s(x, y, [E, A], d)[0, 0] - E*A*ALFA*t
         for x, y, d, t in zip(ex, ey, ed, T)]
    return a, np.array(N)

(a1, N1), (a2, N2) = celosia(40, 0), celosia(0, 40)
print("Axiles (kN)    1–3      2–4      3–4      1–4      2–3")
for n, N in (("Carga", N1), ("Calor", N2), ("Las dos", N1 + N2)):
    print(f"{n:<9s}" + "".join(f"{v:9.2f}" for v in N))
print(f"Descenso del nudo 3 con la carga: {-1000*a1[5, 0]:.3f} mm")
print(f"Descenso del nudo 3 con el calor: {-1000*a2[5, 0]:.3f} mm")
# %% dibujo
fig, ax = plt.subplots(1, 2, figsize=(7.2, 2.9), layout="constrained")
for e, N, n in zip(ax, (N1, N2), ("Carga de 40 kN", "Barra 2–3, +40 °C")):
    for k, (x, y, v) in enumerate(zip(ex, ey, N)):
        color = "#1f4e79" if v > 0 else "#a8641f"
        e.plot(x, y, color=color, lw=1.5 + abs(v)/9, solid_capstyle="round")
        p = 0.5 if k < 3 else 0.28          # rótulo fuera del cruce
        t = f"{v:.1f}".replace(".", ",").replace("-", "−")
        e.text(x[0] + p*(x[1] - x[0]), y[0] + p*(y[1] - y[0]), t, ha="center",
               va="center", fontsize=10, color=color,
               bbox=dict(fc="white", ec="none", pad=1.5))
    e.plot(*nudos.T, "o", ms=6, mfc="white", mec="#22303c")
    e.set(aspect="equal", xlim=(-0.5, 4.7), ylim=(-0.4, 3.4))
    e.set_title(n, fontsize=11)
    e.axis("off")
plt.show()
