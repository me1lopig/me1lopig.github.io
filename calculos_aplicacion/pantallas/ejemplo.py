# -*- coding: utf-8 -*-
"""
Muro pantalla de 60 cm y 18 m para una excavación de 9 m, con un anclaje y un puntal.

Terreno y rigideces inventados: solo sirven para enseñar cómo se usa el motor.
"""

import matplotlib.pyplot as plt
from graficos import dibujar_envolventes, dibujar_fase, dibujar_movimientos
from movimientos import asientos_trasdos, levantamiento_fondo, movimiento_vertical
from pantallas import Apoyo, Calculo, Estrato, Fase, Pantalla

# E reducido por fisuración (kPa)
pantalla = Pantalla.continua(longitud=18, canto=0.60, E=20e6)

estratos = [
    Estrato("Relleno", techo=0, gamma=18, gamma_sat=20, phi=28, c=0, kh=8e3, delta_a=9),
    Estrato("Arcilla arenosa", techo=3, gamma=19.5, gamma_sat=20.5, phi=26, c=10, kh=20e3, delta_a=8, delta_p=8),
    Estrato("Grava", techo=10, gamma=20, gamma_sat=21.5, phi=36, c=0, kh=60e3, delta_a=12, delta_p=12),
]

anclaje = Apoyo("Anclaje", z=2.5, k=25e3, pretension=450, inclinacion=20, separacion=2.5)
puntal = Apoyo("Puntal", z=6.0, k=400e3, separacion=4.0)

fases = [
    Fase("Excavación a 3 m", 3.0, sobrecarga=10, instalar=[anclaje]),
    Fase("Excavación a 6,5 m", 6.5, instalar=[puntal]),
    Fase("Excavación a 9 m", 9.0),
]


def preparar(factor_kh=1.0):
    est = [Estrato(**{**e.__dict__, "kh": e.kh * factor_kh}) for e in estratos]
    return Calculo(pantalla, est, fases, agua_inicial=5.0)


def calcular(factor_kh=1.0):
    return preparar(factor_kh).calcular()


def calcular_movimientos(calc, res):
    """Asientos del trasdós, levantamiento del fondo y movimiento vertical"""
    asientos = asientos_trasdos(res)
    fondo = levantamiento_fondo(calc, ancho=25, largo=50,
                                modulos={"Relleno": 25e3, "Arcilla arenosa": 60e3, "Grava": 200e3})
    vertical = movimiento_vertical(
        calc, res, area=0.60, E=20e6, punta=(60e3, 2500),
        fuste={"Relleno": (5e3, 15), "Arcilla arenosa": (10e3, 40), "Grava": (20e3, 80)})
    return asientos, fondo, vertical


if __name__ == "__main__":
    calc = preparar()
    res = calc.calcular()
    print(f"{'Fase':28}{'u máx':>8}{'M mín':>8}{'M máx':>8}{'V máx':>8}{'Pasivo':>8}   Apoyos (kN/m)")
    print(f"{'':28}{'mm':>8}{'kNm/m':>8}{'kNm/m':>8}{'kN/m':>8}{'movil.':>8}")
    for f in res.fases:
        v = max(abs(f.V).max(), abs(f.V_inf).max())
        apoyos = "  ".join(f"{n} {t:.0f}" for n, t in f.apoyos.items())
        print(f"{f.nombre:28}{f.u.max()*1000:8.1f}{f.M.min():8.0f}{f.M.max():8.0f}{v:8.0f}"
              f"{f.pasivo_movilizado:8.0%}   {apoyos}")
        for a in f.avisos:
            print("   AVISO:", a)

    print("\nSensibilidad al balasto:")
    for k in (0.5, 1.0, 2.0):
        r = calcular(k)
        lo, hi = r.envolvente("M")
        apoyos = "  ".join(f"{n} {t:.0f}" for n, t in r.carga_maxima_apoyos().items())
        print(f"  kh x {k:3.1f}   u máx {r.envolvente('u')[1].max()*1000:5.1f} mm   "
              f"M {lo.min():5.0f} / {hi.max():4.0f} kNm/m   {apoyos} kN/m")

    asientos, fondo, vertical = calcular_movimientos(calc, res)
    s1, s2, beta = asientos.edificio(3, 13)
    print("\nAsiento máximo en el trasdós: %.1f mm" % (asientos.envolvente.max() * 1000))
    print("Edificio entre 3 y 13 m: %.1f y %.1f mm, distorsión %s" %
          (s1 * 1000, s2 * 1000, f"1/{1/beta:.0f}" if beta > 0 else "nula"))
    for n, s in fondo.fases.items():
        print(f"Levantamiento, {n}: {s.max()*1000:.1f} mm en el centro (hasta z = {fondo.profundidad[n]:.1f} m)")
    for v in vertical:
        print(f"Vertical, {v.nombre}: {v.w[0]*1000:.1f} mm en cabeza, fuste {v.fuste:.0f} y punta "
              f"{v.punta:.0f} kN/m, utilización {v.utilizacion:.0%}")

    dibujar_movimientos(asientos, fondo, vertical).savefig("movimientos.png", dpi=130)
    dibujar_fase(res).savefig("fase_final.png", dpi=130)
    dibujar_envolventes(res).savefig("envolventes.png", dpi=130)
    plt.show()
