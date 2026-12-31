# -*- coding: utf-8 -*-
"""Gráficos de los resultados de pantallas.py"""

import matplotlib.pyplot as plt
import numpy as np

AZUL, NARANJA, VERDE = "#257de0", "#f47230", "#00b894"
TINTA, GRIS, REJILLA = "#191919", "#666666", "#e4e4e4"


def _eje(ax, titulo, unidad):
    ax.set_title(titulo, fontsize=11, color=TINTA, loc="left")
    ax.set_xlabel(unidad, color=GRIS)
    ax.grid(color=REJILLA, lw=0.8)
    ax.set_axisbelow(True)
    ax.axvline(0, color=GRIS, lw=0.8)
    ax.tick_params(colors=GRIS)
    for s in ax.spines.values():
        s.set_visible(False)


def _marcar(ax, z, v, formato="{:.0f}"):
    """Rotula el valor máximo y el mínimo"""
    escala = np.abs(v).max()
    for i in {int(v.argmax()), int(v.argmin())}:
        if abs(v[i]) > 0.1 * escala:
            ax.plot(v[i], z[i], "o", ms=6, color=AZUL, mec="white", mew=1.5, zorder=5)
            ax.annotate(formato.format(v[i]), (v[i], z[i]), xytext=(0, 7), color=TINTA,
                        textcoords="offset points", ha="center", fontsize=9,
                        bbox=dict(fc="white", ec="none", pad=0.8, alpha=0.85), zorder=6)


def _nivel(ax, fase, z):
    ax.axhline(fase.excavacion, color=GRIS, lw=1.5, ls=(0, (4, 3)), zorder=1)
    ax.margins(x=0.18)
    ax.set_ylim(z[-1] * 1.01, -z[-1] * 0.03)


def dibujar_fase(resultado, fase=-1):
    """Empujes, movimientos, cortantes y flectores de una fase."""
    f = resultado.fases[fase]
    z = f.z
    fig, ejes = plt.subplots(1, 4, figsize=(14, 6.5), sharey=True)
    ax = ejes[0]
    _eje(ax, "Empujes + agua", "kPa")
    for signo, terreno, agua in ((1, f.empuje_trasdos, f.agua_trasdos),
                                 (-1, f.empuje_excavacion, f.agua_excavacion)):
        ax.fill_betweenx(f.zg, 0, signo * agua, color=AZUL, alpha=0.25, lw=0,
                         label="Agua" if signo > 0 else None)
        ax.fill_betweenx(f.zg, signo * agua, signo * (agua + terreno), color=NARANJA, alpha=0.35,
                         lw=0, label="Terreno" if signo > 0 else None)
    ax.plot(-(f.pasivo_excavacion + f.agua_excavacion), f.zg, color=GRIS, lw=1.2, label="Límite pasivo")
    ax.legend(loc="upper right", fontsize=8, frameon=False)
    ax.set_ylabel("Profundidad (m)", color=GRIS)
    tope = 1.25 * max((f.empuje_trasdos + f.agua_trasdos).max(),
                      (f.empuje_excavacion + f.agua_excavacion).max())

    _eje(ejes[1], "Movimiento", "mm, + hacia la excavación")
    ejes[1].plot(f.u * 1000, z, color=AZUL, lw=2)
    _marcar(ejes[1], z, f.u * 1000, "{:.1f}")

    zv = np.repeat(z, 2)
    v = np.column_stack([f.V, f.V_inf]).ravel()
    _eje(ejes[2], "Cortante", "kN/m")
    ejes[2].plot(v, zv, color=AZUL, lw=2)
    _marcar(ejes[2], zv, v)

    _eje(ejes[3], "Flector", "kNm/m, + tracción en intradós")
    ejes[3].plot(f.M, z, color=AZUL, lw=2)
    _marcar(ejes[3], z, f.M)
    for ax in ejes:
        _nivel(ax, f, z)
    ejes[0].set_xlim(-tope, tope)
    ejes[0].text(0.02, f.excavacion, "Fondo de excavación", transform=ejes[0].get_yaxis_transform(),
                 va="bottom", fontsize=8, color=GRIS)
    for nombre, t in f.apoyos.items():
        i = int(np.abs(f.V_inf - f.V - t).argmin()) if t else None
        if i is not None:
            ejes[3].annotate(f"{nombre}: {t:.0f} kN/m", (1.0, z[i]), xycoords=("axes fraction", "data"),
                             fontsize=9, color=TINTA, ha="left", va="center", annotation_clip=False)
    fig.suptitle(f.nombre, x=0.01, ha="left", fontsize=13, color=TINTA)
    fig.tight_layout()
    return fig


def dibujar_envolventes(resultado):
    """Envolventes de movimientos, cortantes y flectores de todas las fases."""
    z = resultado.z
    ultima = resultado.fases[-1]
    fig, ejes = plt.subplots(1, 3, figsize=(12, 6.5), sharey=True)
    datos = (("u", 1000, "Movimiento", "mm, + hacia la excavación", "{:.1f}"),
             ("V", 1, "Cortante", "kN/m", "{:.0f}"),
             ("M", 1, "Flector", "kNm/m, + tracción en intradós", "{:.0f}"))
    for ax, (m, k, titulo, unidad, formato) in zip(ejes, datos):
        _eje(ax, titulo, unidad)
        for f in resultado.fases:
            v, zz = getattr(f, m), z
            if m == "V":
                v, zz = np.column_stack([f.V, f.V_inf]).ravel(), np.repeat(z, 2)
            ax.plot(k * v, zz, color=GRIS, lw=0.8, alpha=0.45)
        lo, hi = resultado.envolvente(m)
        ax.fill_betweenx(z, k * lo, k * hi, color=AZUL, alpha=0.10, lw=0)
        ax.plot(k * lo, z, color=AZUL, lw=2)
        ax.plot(k * hi, z, color=AZUL, lw=2)
        _marcar(ax, np.r_[z, z], k * np.r_[lo, hi], formato)
        _nivel(ax, ultima, z)
    ejes[0].set_ylabel("Profundidad (m)", color=GRIS)
    ejes[0].text(0.98, ultima.excavacion, "Fondo final", transform=ejes[0].get_yaxis_transform(),
                 va="bottom", ha="right", fontsize=8, color=GRIS)
    fig.suptitle("Envolventes (azul) y fases (gris)", x=0.01, ha="left", fontsize=13, color=TINTA)
    fig.tight_layout()
    return fig


def dibujar_movimientos(asientos, levantamiento, verticales):
    """Asientos del trasdós, levantamiento del fondo y movimiento vertical de la pantalla."""
    fig, (a, b, c) = plt.subplots(1, 3, figsize=(13, 4.8), gridspec_kw=dict(width_ratios=[4, 3, 3]))
    for ax, titulo in ((a, "Asientos en el trasdós\nenvolvente (azul) y fases (gris)"), (b, "Levantamiento del fondo")):
        _eje(ax, titulo, "Distancia a la pantalla (m)")
        ax.axhline(0, color=GRIS, lw=0.8)
        ax.set_ylabel("mm", color=GRIS)
    for s in asientos.fases.values():
        a.plot(asientos.x, 1000 * s, color=GRIS, lw=0.8, alpha=0.45)
    y = 1000 * asientos.envolvente
    a.plot(asientos.x, y, color=AZUL, lw=2)
    a.fill_between(asientos.x, 0, y, color=AZUL, alpha=0.10, lw=0)
    a.set_ylim(1.25 * y.max(), -0.05 * y.max())       # asiento hacia abajo
    _marcar_punto(a, asientos.x, y, (0, -16))

    fases = list(levantamiento.fases.items())
    for i, (nombre, s) in enumerate(fases):
        ultima = i == len(fases) - 1
        b.plot(levantamiento.x, 1000 * s, color=AZUL if ultima else GRIS, lw=2 if ultima else 1.2)
        b.annotate(f"{nombre}: {1000 * s.max():.1f}", (levantamiento.x.mean(), 1000 * s.max()),
                   xytext=(0, 6 if ultima else -42), ha="center",
                   va="bottom" if ultima else "top", textcoords="offset points", fontsize=9, color=TINTA)
    b.set_ylim(0, 1.2 * max(1000 * s.max() for _, s in fases))

    _eje(c, "Descenso de la pantalla", "mm en cabeza, + hacia abajo")
    w = [1000 * v.w[0] for v in verticales]
    y = np.arange(len(w))
    c.barh(y, w, height=0.45, color=AZUL)
    for yi, wi in zip(y, w):
        c.annotate(f"{wi:.1f}" if max(w) >= 10 else f"{wi:.2f}", (max(wi, 0), yi), xytext=(4, 0), textcoords="offset points",
                   va="center", fontsize=9, color=TINTA)
    c.set_yticks(y, [v.nombre.replace(" + ", "\n+ ") for v in verticales])
    c.invert_yaxis()
    c.grid(False, axis="y")
    c.margins(x=0.15)
    fig.tight_layout()
    return fig


def _marcar_punto(ax, x, y, desplaza):
    i = int(np.abs(y).argmax())
    ax.plot(x[i], y[i], "o", ms=6, color=AZUL, mec="white", mew=1.5, zorder=5)
    ax.annotate(f"{y[i]:.1f}", (x[i], y[i]), xytext=desplaza, textcoords="offset points",
                ha="left" if x[i] == 0 else "center", fontsize=9, color=TINTA)
