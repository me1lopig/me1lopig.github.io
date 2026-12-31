# -*- coding: utf-8 -*-
"""
Genera referencia.json: los mismos taludes calculados con xslope, para contrastar motor.js.

    pip install xslope==1.2.2
    git clone https://github.com/njones61/xslope
    python tests/gen_referencia.py xslope

xslope es de Norman L. Jones, con licencia Apache 2.0. Los modelos salen de su documentación, que recoge
problemas publicados, y conservan sus unidades (metros o pies). No se ejecuta en GitHub: solo hace falta
al cambiar la lista de modelos.
"""

import contextlib
import io
import json
import re
import sys
import warnings
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
warnings.filterwarnings("ignore")
from xslope.fileio import load_slope_data
from xslope.slice import generate_slices
from xslope.solve import solve_selected

METODOS = {"oms": "fellenius", "bishop": "bishop", "janbu": "janbu", "spencer": "spencer", "mprice": "mp"}
MODELOS = {
    "xslope_acads_simple": "ACADS 1(a), homogéneo", "vp002": "ACADS 1(b), grieta con agua", "vp003": "ACADS 1(c), tres capas",
    "vp004": "ACADS 1(d), tres capas y sismo", "vp016": "Arai y Tagyo, ejemplo 3, con agua", "xslope_arai_tagyo": "Arai y Tagyo, ejemplo 1",
    "vp017": "Yamagami y Ueta", "vp019": "Cuatro capas (problema 19 de Slide)", "vp021a": "Fredlund y Krahn, seco", "vp021b": "Fredlund y Krahn, ru = 0,25",
    "vp021c": "Fredlund y Krahn, freático", "vp024": "Tres capas sin drenaje (problema 24 de Slide)", "vp055": "Pockoski y Duncan, talud 1", "vp068": "USACE E-10, arcilla sumergida",
    "vp074": "Duncan y Wright 7.12, arena sobre arcilla", "vp100": "Presa homogénea con freático (problema 100 de Slide)", "xslope_eight_layers": "Ocho capas",
    "xslope_simple_mult_layers": "Arcilla sobre arcilla más dura", "xslope_hassiotis": "Hassiotis", "xslope_submerged": "Arcilla sumergida",
    "xslope_gsat_piezo": "Peso saturado bajo el freático", "xslope_crest_surcharge": "Sobrecarga en coronación",
    "xslope_method_slices_problem2": "Problema de rebanadas", "xslope_simple_embankment": "Terraplén de arcilla",
}


def callado(f, *a, **k):
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        return f(*a, **k)


def linea(puntos):
    """Puntos [x, y] con x creciente: los cortes verticales se separan una décima de milímetro."""
    sale = []
    for x, y in puntos:
        x = float(x)
        if sale and x <= sale[-1][0] + 1e-9:
            x = sale[-1][0] + 1e-4
        sale.append([round(x, 6), round(float(y), 6)])
    return sale


def datos(d):
    suelo, gw = linea(d["ground_surface"].coords), float(d["gamma_water"])
    agua, cargas = linea(d["piezo_line"]) if len(d["piezo_line"]) else None, []
    for carga in d["dloads"]:
        p = [{k: float(v) for k, v in q.items()} for q in carga]
        nivel = {round(q["Y"] + q["Normal"] / gw, 1) for q in p}
        if len(nivel) == 1 and any(q["Y"] != p[0]["Y"] for q in p):  # presión del agua libre
            agua = [[suelo[0][0], nivel.copy().pop()], [suelo[-1][0], nivel.pop()]]
        else:
            cargas += [dict(x1=a["X"], x2=b["X"], q=(a["Normal"] + b["Normal"]) / 2) for a, b in zip(p, p[1:]) if b["X"] > a["X"]]
    capas = []
    for l in d["profile_lines"]:
        m = d["materials"][l["mat_id"]]
        c = dict(nombre=m["name"], gamma=float(m["gamma"]), c=float(m["c"]), phi=float(m["phi"]), techo=linea(l["coords"]))
        if m["gamma_sat"] and m["gamma_sat"] >= m["gamma"]:
            c["gamma_sat"] = float(m["gamma_sat"])
        if m["u"] == "ru":
            c["ru"] = float(m["ru"])
        if m["u"] == "none":
            c["poros"] = False
        capas.append(c)
    return dict(terreno=suelo, capas=capas, agua=agua, gamma_agua=gw, sobrecargas=cargas, kh=abs(float(d["k_seismic"])),
                grieta=float(d["tcrack_depth"]), agua_grieta=float(d["tcrack_water"]), fondo=float(d["domain_polygon"].bounds[1]))


def busquedas(raiz):
    """Mínimos de búsqueda que la documentación de xslope declara y comprueba."""
    sale = {}
    for f in (raiz / "docs").rglob("*.md"):
        for t in re.findall(r"<!--\s*test:(.*?)-->", f.read_text(encoding="utf-8"), re.S):
            v = dict(x.strip().split("=", 1) for x in t.split(",") if "=" in x)
            if v.get("type") != "circular_search" or v.keys() & {"tangent_depth", "exit_range", "tension_cutoff", "tcrack_depth", "seed"}:
                continue
            m = {METODOS[k]: float(v["fs_" + k]) for k in METODOS if "fs_" + k in v}
            if m:
                sale.setdefault(Path(v["file"]).stem, m)
    return sale


def main(raiz):
    archivos, minimos, sale = {f.stem: f for f in (raiz / "docs").rglob("*.xlsx")}, busquedas(raiz), {}
    for nombre, titulo in MODELOS.items():
        d = callado(load_slope_data, str(archivos[nombre]))
        c = d["circles"][0]
        ok, r = callado(generate_slices, d, circle=c, num_slices=60)
        if not ok:
            raise SystemExit(f"{nombre}: {r}")
        F = {}
        for m, mio in METODOS.items():
            x = callado(solve_selected, m, r[0].copy())
            if isinstance(x, dict):
                F[mio] = round(float(x["FS"]), 6)
        sale[nombre] = dict(titulo=titulo, datos=datos(d), circulo=[float(c[k]) for k in ("Xo", "Yo", "R")], F=F, busqueda=minimos.get(nombre, {}))
        print(f"{nombre:32}", F)
    texto = "{\n" + ",\n".join(json.dumps(k) + ": " + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in sale.items()) + "\n}\n"
    (Path(__file__).resolve().parent / "referencia.json").write_text(texto, encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
