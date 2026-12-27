"""Contraste del código con resultados publicados por otros autores"""
# %% calculo
from cme_calfem import *

def resuelve(nudos, barras, ep, fijos, eq=None, cargas=(), T=None, valores=None,
             rotulas=()):
    """Los pasos de los problemas anteriores, reunidos en una función"""
    edof, ex, ey = modelo(nudos, barras)
    n = 3*len(nudos)
    for barra, giro in rotulas:             # giro propio (2 = I, 5 = J)
        n += 1
        edof[barra - 1, giro] = n
    eq = eq or [[0, 0]]*len(barras)
    T = T or [0]*len(barras)
    K, f = np.zeros((n, n)), np.zeros((n, 1))
    for el, x, y, e, q, t in zip(edof, ex, ey, ep, eq, T):
        Ke, fe = cfc.beam2e(x, y, e, q)
        K, f = cfc.assem(el, K, Ke, f, fe + carga_termica(x, y, e, t))
    for i, F in cargas:
        f[i - 1] += F
    a, r = cfc.solveq(K, f, np.array(fijos), valores)
    ed = cfc.extract_ed(edof, a)
    B = [esfuerzos(x, y, e, d, q, (t, 0))
         for x, y, e, d, q, t in zip(ex, ey, ep, ed, eq, T)]
    return a[:, 0], r[:, 0], B

filas = []
# 1. Manual de CALFEM, exs_beam2: pórtico de 6 × 4 m
p, v = [200e6, 2e-3, 1.6e-5], [200e6, 6e-3, 5.4e-5]
a, r, B = resuelve([(0, 0), (0, 4), (6, 4), (6, 0)], [(2, 1), (3, 4), (2, 3)],
                   [p, p, v],
                   [1, 2, 3, 10, 11], eq=[[0, 0], [0, 0], [0, -10]], cargas=[(4, 2)])
filas += [("CALFEM: desplazamiento u2 (mm)", 1000*a[3], 7.5357),
          ("CALFEM: reacción Ry4 (kN)", r[10], 31.259),
          ("CALFEM: flector en el nudo 3 (kN·m)", B[2]["M"][-1], -15.707)]
# 2. UPV/EHU, resuelto 5.4: viga biempotrada, 2 + 3 m, con 700 kN en una rótula
e = [210e6, 1, 96000e-8]
a, r, B = resuelve([(0, 0), (2, 0), (5, 0)], [(1, 2), (2, 3)], [e, e],
                   [1, 2, 3, 7, 8, 9], cargas=[(5, -700)], rotulas=[(2, 2)])
filas += [("UPV/EHU 5.4: flecha en la rótula (mm)", -1000*a[4], 7.143)]
# 3. UPV/EHU, resuelto 5.5: viga de 10 + 10 m, con un asiento central de 30 mm
e = [200e6, 1, 2e5*1e-8]
a, r, B = resuelve([(0, 0), (10, 0), (20, 0)], [(1, 2), (2, 3)], [e, e],
                   [1, 2, 3, 5, 8], valores=np.array([0, 0, 0, -0.030, 0]))
filas += [("UPV/EHU 5.5: momento en A (kN·m)", r[2], 617.12),
          ("UPV/EHU 5.5: reacción en B (kN)", r[4], -164.54)]
# 4. UPV/EHU, propuesto 5.1: calentamiento con el que B recorre 1 mm (α = 2,5·10⁻⁵)
e = [70e6, 1e-4, 7.1429e-10]
a, r, B = resuelve([(0, 0), (1, 0), (1, -1)], [(1, 2), (2, 3)], [e, e],
                   [1, 2, 3, 7, 8, 9], T=[1, 0])
filas += [("UPV/EHU 5.1: incremento térmico (°C)", 0.001/a[3]*1.2/2.5, 40)]
# 5. Universidad de Málaga, 5.2: tres barras de 1 m con una rótula
e = [210e6, 28.5e-4, 1940e-8]
a, r, B = resuelve([(0, 0), (1, 0), (2, 0), (2, 1)], [(1, 2), (2, 3), (3, 4)],
                   [e]*3, [1, 2, 3, 10, 11, 12], eq=[[0, -19.6], [0, -19.6], [0, 0]],
                   cargas=[(7, -9.8)], rotulas=[(2, 2)])
filas += [("Málaga 5.2: reacción Ry1 (kN)", r[1], 22.41199),
          ("Málaga 5.2: momento M1 (kN·m)", r[2], 12.61199),
          ("Málaga 5.2: momento M4 (kN·m)", r[11], 3.46724)]

print("Caso                                       aquí   publicado")
for n, x, y in filas:
    print(f"{n:<39s}{x:9.3f}{y:11.3f}")
