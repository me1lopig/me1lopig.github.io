# -*- coding: utf-8 -*-
"""
Genera referencia.json con el motor de Python, para contrastar el de JavaScript.

    python tests/gen_referencia.py

Los datos usan los mismos nombres en los dos motores.
"""

import json
import math
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parent))
from muros import Acciones, Cimiento, Muro, Relleno, comprobar

ARENA = dict(nombre="Arena", techo=0, gamma=18, gamma_sat=20, phi=30)
APOYO = dict(gamma=19, gamma_sat=21, phi=34)
CASOS = {
    "ménsula sencilla": dict(muro=dict(altura=5, coronacion=.4, base=.5, canto=.5, puntera=.8, talon=2.6), rellenos=[ARENA], cimiento=APOYO, acciones=dict(sobrecarga=10)),
    "todo a la vez": dict(
        muro=dict(altura=6, coronacion=.35, base=.8, canto=.7, puntera=1.1, talon=3, desplome=.12, tacon=.5, tacon_ancho=.4, largo=20),
        rellenos=[ARENA, dict(nombre="Limo", techo=2.5, gamma=19, gamma_sat=20.5, phi=26, c=8), dict(nombre="Grava", techo=5, gamma=20, gamma_sat=22, phi=38)],
        cimiento=dict(gamma=19.5, gamma_sat=21, phi=31, c=6, su=95, D=1.2, agua=.8, talud=22, resguardo=1.4),
        acciones=dict(sobrecarga=15, psi1=.7, psi2=.4, talud=14, agua=4.5, agua_fallo=1, kh=.09, kv=.045, pasivo=True), exigidos="reducidos"),
    "gravedad con trasdós inclinado": dict(
        muro=dict(altura=4, coronacion=.6, base=2.1, canto=.6, puntera=.3, desplome=.4, gamma=23), rellenos=[ARENA, dict(nombre="B", techo=1.7, gamma=19, gamma_sat=21, phi=34, c=3)],
        cimiento=dict(APOYO, prefabricado=True, c=10, agua=0), acciones=dict(sobrecarga=12, talud=9, delta=17, agua=3, kh=.12)),
    "sin zapata": dict(muro=dict(altura=2.5, coronacion=.5, base=1.3, canto=0), rellenos=[ARENA], cimiento=dict(APOYO, tan_contacto=.5, c_contacto=4), acciones=dict(agua_fallo=None)),
    "vuelca": dict(muro=dict(altura=6, coronacion=.4, base=.4, canto=.4, talon=.3), rellenos=[ARENA], cimiento=APOYO, acciones=dict(kh=.3, talud=20)),
    "excentricidad hacia el talón": dict(muro=dict(altura=1.5, coronacion=.3, base=.3, canto=.4, puntera=.1, talon=3), rellenos=[dict(ARENA, phi=42)], cimiento=dict(APOYO, talud=35, D=.4, su=40), acciones=dict(sobrecarga=5, agua_fallo=None)),
}
for k, obra in (("ménsula sencilla", "edificacion"), ("todo a la vez", "otras"), ("gravedad con trasdós inclinado", "otras"), ("sin zapata", "otras"), ("vuelca", "otras"), ("excentricidad hacia el talón", "edificacion")):
    CASOS["Eurocódigo 7, " + k] = dict(CASOS[k], norma="ec7", obra=obra)


def limpia(x):
    """Infinitos como texto, y las listas de tuplas como listas"""
    if isinstance(x, float) and math.isinf(x):
        return "inf"
    if isinstance(x, dict):
        return {k: limpia(v) for k, v in x.items()}
    return [limpia(v) for v in x] if isinstance(x, (list, tuple)) else x


def resultado(d):
    r = comprobar(Muro(**d["muro"]), [Relleno(**c) for c in d["rellenos"]], Cimiento(**d["cimiento"]), Acciones(**d["acciones"]), d.get("exigidos", "normales"), d.get("norma", "guia"), d.get("obra", "otras"))
    return dict(datos=d, cumple=r.cumple, avisos=r.avisos, combinaciones=[dict(
        nombre=c.nombre, F={k: v.F for k, v in c.comprobaciones.items()}, exigido={k: v.exigido for k, v in c.comprobaciones.items()},
        hipotesis={k: v.hipotesis for k, v in c.comprobaciones.items()},
        base={k: c.base[k] for k in ("H", "V", "Mv", "Mh", "U", "E", "x", "e", "B", "sigma", "contacto", "p")},
        partes=c.base["hundimiento"] and [*c.base["hundimiento"]["partes"], c.base["hundimiento"]["q"], c.base["hundimiento"]["psi"]],
        alzado=c.esfuerzos["alzado"], ley=c.esfuerzos["alzado"]["ley"][::8], puntera=c.esfuerzos["puntera"], talon=c.esfuerzos["talon"]) for c in r.combinaciones])


if __name__ == "__main__":
    out = {k: resultado(d) for k, d in CASOS.items()}
    for v in out.values():
        for c in v["combinaciones"]:
            c["alzado"] = {k: c["alzado"][k] for k in "NVM"}
    (AQUI / "referencia.json").write_text(json.dumps(limpia(out), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(out), "casos")
