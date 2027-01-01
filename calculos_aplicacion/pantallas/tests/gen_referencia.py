# -*- coding: utf-8 -*-
"""
Genera referencia.json con el motor de Python, para contrastar el de JavaScript.

    python tests/gen_referencia.py

Los datos de cada caso usan los nombres del motor de JavaScript (assets/motor.js).
"""

import json
import sys
from pathlib import Path

import numpy as np

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))
import movimientos as mv
from pantallas import SECO, Apoyo, Calculo, Estrato, Fase, Pantalla, clava_justa


def E(nombre, techo, gamma, gamma_sat, phi, c, kh, **kw):
    return dict(nombre=nombre, techo=techo, gamma=gamma, gamma_sat=gamma_sat, phi=phi, c=c, kh=kh, **kw)


ARENA = E("Arena", 0, 18, 20, 30, 0, 20e3)
CASOS = {
    "voladizo seco": dict(longitud=10, EI=540e3, estratos=[ARENA], fases=[dict(nombre="1", excavacion=3.5)]),
    "anclaje y puntal": dict(
        longitud=18, EI=360e3, agua=5, estratos=[
            E("Relleno", 0, 18, 20, 28, 0, 8e3, delta_a=9),
            E("Arcilla", 3, 19.5, 20.5, 26, 10, 20e3, delta_a=8, delta_p=8),
            E("Grava", 10, 20, 21.5, 36, 0, 60e3, delta_a=12, delta_p=12)],
        fases=[dict(nombre="a 3", excavacion=3, sobrecarga=10, instalar=[
                   dict(nombre="A", z=2.5, k=25e3, pretension=450, inclinacion=20, separacion=2.5)]),
               dict(nombre="a 6,5", excavacion=6.5, instalar=[dict(nombre="P", z=6, k=400e3, separacion=4)]),
               dict(nombre="a 9", excavacion=9)]),
    "filtración, losa y retirada": dict(
        longitud=17.3, EI=700e3, agua=2, dz=0.15, estratos=[ARENA, E("Limo", 7.2, 19, 20, 27, 5, 30e3, k0=0.6, k_min=0.2)],
        fases=[dict(nombre="1", excavacion=2, instalar=[dict(nombre="P1", z=1, k=80e3)]),
               dict(nombre="2", excavacion=7, filtracion=True, sobrecarga=20,
                    instalar=[dict(nombre="Losa", z=6.7, k=900e3, bilateral=True)]),
               dict(nombre="3", excavacion=7, filtracion=True, agua_trasdos=1, retirar=["P1"]),
               dict(nombre="4", excavacion=7, agua_excavacion=5, sobrecarga=0)]),
    "arcilla sin drenaje": dict(
        longitud=14, EI=540e3, agua=1, estratos=[
            E("Relleno", 0, 18, 19, 30, 0, 10e3),
            E("Arcilla cu", 1.5, 18, 18, 0, 45, 15e3, drenado=False, k_min=0.25)],
        fases=[dict(nombre="1", excavacion=1.5, instalar=[dict(nombre="P", z=0.5, k=60e3)]),
               dict(nombre="2", excavacion=5)]),
    "puntal descargado": dict(
        longitud=9, EI=200e3, estratos=[ARENA], fases=[
            dict(nombre="1", excavacion=2, instalar=[dict(nombre="P", z=0.5, k=1e5)]),
            dict(nombre="2", excavacion=2, instalar=[dict(nombre="A", z=1.5, k=1e3, pretension=150)])]),
}
CASOS["tirante con agua, Ka y Kp dados"] = dict(
    longitud=13, EI=400e3, agua=3, estratos=[E("Arena", 0, 20, 20, 32, 0, 40e3, ka=0.259, kp=5.8)],
    fases=[dict(nombre="1", excavacion=2.5, instalar=[dict(nombre="T", z=2, k=10e3, inclinacion=20)]), dict(nombre="2", excavacion=8)])
CASOS["arcilla sin drenaje con poco margen"] = dict(
    longitud=14, EI=600e3, estratos=[E("Arcilla", 0, 18, 18, 0, 40, 10e3, drenado=False)],
    fases=[dict(nombre="1", excavacion=2, instalar=[dict(nombre="P1", z=1, k=2e5)]),
           dict(nombre="2", excavacion=5, instalar=[dict(nombre="P2", z=4.5, k=2e5)]), dict(nombre="3", excavacion=8)])
CASOS["filtración con poco margen"] = dict(
    longitud=9.5, EI=600e3, agua=0, estratos=[E("Limo", 0, 16, 17, 30, 40, 30e3)],
    fases=[dict(nombre="1", excavacion=1, instalar=[dict(nombre="P", z=0.5, k=1e6)]), dict(nombre="2", excavacion=6.5, filtracion=True)])
MOV = dict(area=0.6, E=20e6, gamma=25, ancho=25, largo=50)


def lista(v):
    return [float(f"{x:.10g}") for x in v]


def caso(d):
    fases = [Fase(**{**f, "instalar": [Apoyo(**a) for a in f.get("instalar", [])]}) for f in d["fases"]]
    calc = Calculo(Pantalla(d["longitud"], d["EI"]), [Estrato(**e) for e in d["estratos"]], fases,
                   agua_inicial=d.get("agua", SECO), dz=d.get("dz", 0.1))
    r = calc.calcular()
    n = len(d["estratos"])
    modulos = [40e3 * (i + 1) for i in range(n)]
    fuste = [[8e3 * (i + 1), 25.0 * (i + 1)] for i in range(n)]
    nombres = [e["nombre"] for e in d["estratos"]]
    a = mv.asientos_trasdos(r, 0.8)
    f1 = mv.levantamiento_fondo(calc, MOV["ancho"], dict(zip(nombres, modulos)), MOV["largo"])
    f2 = mv.levantamiento_fondo(calc, MOV["ancho"], dict(zip(nombres, modulos)), base=d["longitud"] + 5)
    v = mv.movimiento_vertical(calc, r, MOV["area"], MOV["E"], dict(zip(nombres, map(tuple, fuste))), (6e4, 2500),
                               cargas={r.fases[-1].nombre: 150}, gamma=MOV["gamma"])
    paso = slice(None, None, 9)
    return dict(
        datos=d, nudos=len(r.z), clava_justa=clava_justa(calc),
        fases=[dict(nombre=f.nombre, u=lista(f.u[paso]), V=lista(f.V[paso]), V_inf=lista(f.V_inf[paso]),
                    M=lista(f.M[paso]), pt=lista(f.empuje_trasdos[paso]), pe=lista(f.empuje_excavacion[paso]),
                    ut=lista(f.agua_trasdos[paso]), ue=lista(f.agua_excavacion[paso]),
                    apoyos={k: float(x) for k, x in f.apoyos.items()}, axiles={k: float(x) for k, x in f.axiles.items()},
                    pasivo=f.pasivo_movilizado, fondo=f.fondo, sifonamiento=f.sifonamiento, avisos=f.avisos) for f in r.fases],
        M=[lista(e[paso]) for e in r.envolvente("M")],
        modulos=modulos, fuste=fuste,
        asientos=dict(envolvente=lista(a.envolvente[::40]), formas=list(a.formas.values()), edificio=lista(a.edificio(3, 13))),
        levantamiento=[[lista(s[::10]) for s in f.fases.values()] + [lista(f.profundidad.values())] for f in (f1, f2)],
        vertical=[dict(w=lista(x.w[paso]), fuste=x.fuste, punta=x.punta, utilizacion=x.utilizacion) for x in v])


if __name__ == "__main__":
    salida = dict(MOV=MOV, casos={k: caso(d) for k, d in CASOS.items()})
    (AQUI / "referencia.json").write_text(json.dumps(salida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
