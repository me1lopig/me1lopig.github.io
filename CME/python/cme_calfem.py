"""Funciones de apoyo para los problemas del tema 8, con CALFEM para Python.
Unidades: kN, m, rad y °C. Los nudos y las barras se numeran desde 1.
https://me1lopig.github.io/CME/tema8.html"""
# %% modelo
import numpy as np
import matplotlib.pyplot as plt
import calfem.core as cfc

ALFA = 1.2e-5                               # dilatación del acero, 1/°C

def modelo(nudos, barras):
    """Movimientos (u, v, θ) y coordenadas de los extremos de cada barra"""
    nudos = np.array(nudos, float)
    gdl = np.arange(1, 3*len(nudos) + 1).reshape(-1, 3)
    edof = np.array([np.r_[gdl[i - 1], gdl[j - 1]] for i, j in barras])
    ex, ey = cfc.coordxtr(edof, nudos, gdl)
    return edof, ex, ey

def direccion(x, y):                        # longitud, coseno y seno
    L = np.hypot(x[1] - x[0], y[1] - y[0])
    return L, (x[1] - x[0])/L, (y[1] - y[0])/L
# %% cargas
def a_locales(x, y, qx, qy):                # (7.1)
    """Carga repartida en ejes globales, por metro de barra, pasada a locales"""
    L, c, s = direccion(x, y)
    return [c*qx + s*qy, -s*qx + c*qy]

def carga_termica(x, y, ep, Tm, Tg=0):      # (4.8), con el signo cambiado
    """Fuerzas equivalentes, en globales, de una temperatura media y un gradiente"""
    E, A, I = ep
    L, c, s = direccion(x, y)
    N, M = E*A*ALFA*Tm, E*I*ALFA*Tg
    return np.array([[-N*c, -N*s, M, N*c, N*s, -M]]).T
# %% esfuerzos
def esfuerzos(x, y, ep, d, q=(0, 0), T=(0, 0), n=65):
    """Leyes de N, V y M, con los signos de los apuntes, y movimientos locales"""
    es, mov, s = cfc.beam2s(x, y, ep, d, q, n)
    E, A, I = ep
    return dict(x=x, y=y, s=s[:, 0], u=mov[:, 0], v=mov[:, 1],
                N=es[:, 0] - E*A*ALFA*T[0],
                V=-es[:, 1],                # CALFEM: signo contrario
                M=es[:, 2] + E*I*ALFA*T[1])


def z(x, n=2):                              # texto con n decimales, sin −0,00
    return f"{round(float(x), n) + 0:.{n}f}"
# %% dibujo
AZUL, CLARO, GRIS, NEGRO = "#1f4e79", "#cfe0f1", "#8d949b", "#22303c"

def dibuja(ax, B, que, escala, titulo="", dec=1, rotulos=True):
    """que: "N", "V", "M" o "deformada". escala: metros de dibujo por unidad"""
    tope = max([abs(b[que]).max() for b in B] if que != "deformada" else [0])
    puestos = []
    for b in B:
        L, c, s = direccion(b["x"], b["y"])
        eje, nor = np.array([c, s]), np.array([-s, c])
        recta = np.array([b["x"][0], b["y"][0]]) + np.outer(b["s"], eje)
        if que == "deformada":
            curva = recta + escala*(np.outer(b["u"], eje) + np.outer(b["v"], nor))
            ax.plot(*recta.T, "--", color=GRIS, lw=1)
            ax.plot(*curva.T, color=AZUL, lw=2.2)
            continue
        val = -b["M"] if que == "M" else b[que]  # M, en el lado traccionado
        curva = recta + escala*np.outer(val, nor)
        ax.fill(*np.vstack([recta, curva[::-1]]).T, fc=CLARO, ec=AZUL, lw=0.9)
        ax.plot(*recta.T, color=NEGRO, lw=2)
        n = len(val) - 1                    # rótulos: extremos, y máximo del vano
        sube = np.diff(val)
        vano = [k for k in range(3, n - 2)
                if sube[k - 1]*sube[k] <= 0 and np.ptp(val) > 1e-6*tope]
        for k in [0, n] + vano[:1]:
            m = abs(val[k])
            igual = any(np.hypot(*(recta[k] - r)) < 0.1 and abs(m - v) < 0.01*tope
                        for r, v in puestos)
            if rotulos and not igual and m > 0.03*tope:
                puestos.append((recta[k], m))
                t = f"{m if que == 'M' else val[k]:.{dec}f}"
                t = t.replace(".", ",").replace("-", "−")
                dentro = eje*(6 if k == 0 else -6 if k == n else 0)
                sitio = (10 + 6*abs(s))*nor*np.sign(val[k]) + dentro
                ax.annotate(t, curva[k], xytext=sitio, textcoords="offset points",
                            ha="center", va="center", fontsize=10, color=AZUL, zorder=5,
                            bbox=dict(fc="white", ec="none", pad=0.6, alpha=0.8))
    ax.set_aspect("equal")
    ax.margins(0.12)
    ax.axis("off")
    ax.set_title(titulo, fontsize=11)
