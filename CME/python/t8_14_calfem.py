"""El pórtico del problema 6 con CALFEM"""
# %% calculo
from cme_calfem import *

pilar = [210e6, 91.0e-4, 8091e-8]           # E, A, I
viga = [210e6, 84.5e-4, 23130e-8]
ep = [pilar, viga, pilar]
edof, ex, ey = modelo([(0, 0), (0, 5), (8, 5), (8, 0)], [(1, 2), (2, 3), (4, 3)])
eq = [[0, -4], [0, -18], [0, 0]]            # en ejes locales de cada barra

K, f = np.zeros((12, 12)), np.zeros((12, 1))
for el, x, y, e, q in zip(edof, ex, ey, ep, eq):
    Ke, fe = cfc.beam2e(x, y, e, q)
    K, f = cfc.assem(el, K, Ke, f, fe)
a, r = cfc.solveq(K, f, np.array([1, 2, 10, 11]))
ed = cfc.extract_ed(edof, a)
M = esfuerzos(ex[1], ey[1], viga, ed[1], eq[1])["M"]

print(f"Desplazamiento de 2: {1000*a[3, 0]:.2f} mm")
print(f"Reacciones en 4: {r[9, 0]:.2f} y {r[10, 0]:.2f} kN")
print(f"Flector en la viga: {M[0]:.2f}, {M.max():.2f} y {M[-1]:.2f} kN·m")
