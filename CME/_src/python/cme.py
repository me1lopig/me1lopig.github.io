"""Cálculo de celosías y pórticos planos por el método directo de la rigidez.
Unidades: kN, m, rad y °C. Los nudos y las barras se numeran desde 1.
https://me1lopig.github.io/CME/tema7.html
Licencia MIT. © 2026 Germán López Pineda"""
# %% barra
import numpy as np

ALFA = 1.2e-5                                           # dilatación del acero, 1/°C

def matriz_local(EA, EI, L):                            # (2.9)
    n, a, b, r = EA/L, 12*EI/L**3, 6*EI/L**2, EI/L
    return np.array([[ n,  0,   0, -n,  0,   0],
                     [ 0,  a,   b,  0, -a,   b],
                     [ 0,  b, 4*r,  0, -b, 2*r],
                     [-n,  0,   0,  n,  0,   0],
                     [ 0, -a,  -b,  0,  a,  -b],
                     [ 0,  b, 2*r,  0, -b, 4*r]])

def matriz_giro(c, s):                                  # de ejes locales a globales
    return np.kron(np.eye(2), [[c, -s, 0], [s, c, 0], [0, 0, 1]])
# %% cargas
def empotramiento(EA, EI, L, px, py, Tm, Tg):           # (4.1) y (4.8)
    N, M = EA*ALFA*Tm, EI*ALFA*Tg
    return np.array([-px*L/2 + N, -py*L/2, -py*L**2/12 - M,
                     -px*L/2 - N, -py*L/2,  py*L**2/12 + M])

def libera(K, P, r):                                    # rótula (5.9) y (5.11)
    if K[r, r] > 0:
        P = P - K[:, r]*P[r]/K[r, r]
        K = K - np.outer(K[:, r], K[r])/K[r, r]
    K[r], K[:, r], P[r] = 0, 0, 0                       # ceros exactos
    return K, P
# %% calcula
def calcula(nudos, barras, apoyos, cargas=(), repartidas=(), termicas=(),
            asientos=(), muelles=()):
    nudos = np.array(nudos, float)
    n = 3*len(nudos)
    gdl = lambda k: 3*(int(k) - 1) + np.arange(3)       # filas del nudo k (3.7)

    # 1. Matriz y fuerzas de empotramiento de cada barra, y ensamblaje
    K, F, B = np.zeros((n, n)), np.zeros(n), []
    for m, (i, j, EA, EI, rI, rJ) in enumerate(barras, 1):
        dx, dy = nudos[int(j) - 1] - nudos[int(i) - 1]
        L = np.hypot(dx, dy)
        c, s = dx/L, dy/L
        q = sum((np.array(f[1:]) for f in repartidas if f[0] == m), np.zeros(2))
        T = sum((np.array(f[1:]) for f in termicas if f[0] == m), np.zeros(2))
        px, py = c*q[0] + s*q[1], -s*q[0] + c*q[1]      # carga en ejes locales
        Kl, Pe = matriz_local(EA, EI, L), empotramiento(EA, EI, L, px, py, *T)
        if rI: Kl, Pe = libera(Kl, Pe, 2)
        if rJ: Kl, Pe = libera(Kl, Pe, 5)
        G, g = matriz_giro(c, s), np.concatenate([gdl(i), gdl(j)])
        K[np.ix_(g, g)] += G @ Kl @ G.T                 # (3.6)
        F[g] -= G @ Pe                                  # (4.10)
        B.append(dict(X=nudos[int(i) - 1], L=L, c=c, s=s, EA=EA, EI=EI, px=px, py=py,
                      T=T, Kl=Kl, Pe=Pe, G=G, g=g))
    for k, *f in cargas: F[gdl(k)] += f

    # 2. Apoyos: fijos, con asiento y elásticos
    u, fijo, Ks = np.zeros(n), np.zeros(n, bool), K.copy()
    for k, *f in apoyos: fijo[gdl(k)] = np.array(f) == 1
    for k, *d in asientos: u[gdl(k)] = d
    for k, *r in muelles: Ks[gdl(k), gdl(k)] += r       # (5.5)
    if np.any(u[~fijo]):
        raise ValueError("Hay un asiento en un movimiento no impedido")

    # 3. Solución. Los giros sin rigidez (nudos de celosía) no se resuelven
    suelto = ~fijo & (np.diag(Ks) == 0)
    if np.any(F[suelto]):
        raise ValueError("Hay una carga en un movimiento sin rigidez")
    l = np.flatnonzero(~fijo & ~suelto)
    s = np.flatnonzero(fijo)
    if len(l):
        Kll = Ks[np.ix_(l, l)]
        if np.linalg.cond(Kll) > 1e14:
            raise ValueError("La estructura es un mecanismo")
        u[l] = np.linalg.solve(Kll, F[l] - Ks[np.ix_(l, s)] @ u[s])      # (4.5)

    # 4. Reacciones y fuerzas en los extremos de las barras
    R = K @ u - F                                       # (4.12)
    for b in B:
        b["d"] = b["G"].T @ u[b["g"]]
        b["P"] = b["Kl"] @ b["d"] + b["Pe"]             # (4.13)
    tabla = lambda v: v.reshape(-1, 3)
    return dict(nudos=nudos, u=tabla(u), R=tabla(R), F=tabla(F), B=B, K=K)
# %% leyes
def leyes(b, x):
    """Axil, cortante, flector y movimientos locales a la distancia x del extremo I"""
    P, L, px, py, EI = b["P"], b["L"], b["px"], b["py"], b["EI"]
    N = -P[0] - px*x
    V = P[1] + py*x
    M = -P[2] + P[1]*x + py*x**2/2
    u = b["d"][0] - (P[0]*x + px*x**2/2)/b["EA"] + ALFA*b["T"][0]*x
    def w(x):                                           # doble integral de la curvatura
        wM = (-P[2]*x**2/2 + P[1]*x**3/6 + py*x**4/24)/EI if EI else 0
        return wM - ALFA*b["T"][1]*x**2/2
    v = b["d"][1] + (b["d"][4] - b["d"][1] - w(L))*x/L + w(x)            # (7.3)
    return N, V, M, u, v
# %% comprueba
def comprueba(r):
    """Resultante de las cargas y las reacciones: tiene que ser nula"""
    Q = r["F"] + r["R"]
    x, y = r["nudos"].T
    M = Q[:, 2] + x*Q[:, 1] - y*Q[:, 0]
    return np.array([Q[:, 0].sum(), Q[:, 1].sum(), M.sum()])
# %% dibuja
def dibuja(r, que, escala, ax):
    """que: "N", "V", "M" o "deformada". escala: metros de dibujo por unidad"""
    for b in r["B"]:
        x = np.linspace(0, b["L"], 41)
        N, V, M, u, v = leyes(b, x)
        eje, nor = np.array([b["c"], b["s"]]), np.array([-b["s"], b["c"]])
        recta = b["X"] + np.outer(x, eje)
        if que == "deformada":
            curva = recta + escala*(np.outer(u, eje) + np.outer(v, nor))
            ax.plot(*recta.T, "--", color="0.6", lw=1)
            ax.plot(*curva.T, color="#1f4e79", lw=2.2)
        else:
            valor = {"N": N, "V": V, "M": -M}[que]      # M, en el lado traccionado
            curva = recta + escala*np.outer(valor, nor)
            borde = np.vstack([recta, curva[::-1]])
            ax.fill(*borde.T, fc="#cfe0f1", ec="#1f4e79", lw=0.9)
            ax.plot(*recta.T, color="#22303c", lw=2)
    ax.set_aspect("equal")
    ax.axis("off")
