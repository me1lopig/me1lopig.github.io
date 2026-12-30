"""Pruebas del generador del directorio (python3 -m pytest)."""

import re
import sys
import xml.dom.minidom
from collections import Counter
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import generar as g  # noqa: E402


@pytest.fixture(scope="module")
def datos():
    return g.cargar()


@pytest.fixture(scope="module")
def index(datos):
    return g.generar_index(datos)


def repo(nombre, cat="geotecnia", fecha="2025-01-01", destacado=False, fork=False):
    return {"nombre": nombre, "cat": cat, "desc": f"Descripción de {nombre}.", "destacado": destacado,
            "fork": fork, "lenguajes": ["Python"], "fecha": fecha, "demos": [],
            "url": f"https://github.com/me1lopig/{nombre}"}


def remoto(nombre, pushed="2025-01-01T10:00:00Z", fork=False, description=None, homepage=None):
    return {"name": nombre, "pushed_at": pushed, "fork": fork, "description": description,
            "homepage": homepage, "html_url": f"https://github.com/me1lopig/{nombre}",
            "languages_url": "", "private": False}


# --- repos.json ---------------------------------------------------------------

def test_repos_json_valido(datos):
    assert g.validar(datos) == []


def test_validar_detecta_errores(datos):
    malo = {"areas": datos["areas"], "excluidos": ["Uno"],
            "repositorios": [repo("Uno"), repo("Dos", cat="inventada"), repo("dos"), repo("Tres", fecha="ayer")]}
    errores = "\n".join(g.validar(malo))
    assert "duplicado" in errores and "inventada" in errores and "ayer" in errores and "excluidos" in errores


# --- index.html ---------------------------------------------------------------

def test_cada_repositorio_aparece_una_vez_en_el_directorio(datos, index):
    directorio = index.split('id="areas-directorio"')[1]
    nombres = re.findall(r'data-nombre="([^"]+)"', directorio)
    assert Counter(nombres) == Counter(r["nombre"].lower() for r in datos["repositorios"])


def test_destacados(datos, index):
    seccion = index.split('id="destacados"')[1].split("</section>")[0]
    assert len(re.findall(r"<article", seccion)) == sum(r["destacado"] for r in datos["repositorios"])


def test_recuentos_coherentes(datos, index):
    n = len(datos["repositorios"])
    assert f"<dd>{n}</dd>" in index
    assert f'aria-live="polite">{n} repositorios' in index
    assert index.count(f"Directorio de los {n} repositorios") == 2
    for a in datos["areas"]:
        k = sum(r["cat"] == a["id"] for r in datos["repositorios"])
        if k:
            assert f'data-cuenta="{a["id"]}">{k}<' in index
            assert f"<span>{k} repositorios</span>" in index


def test_recuento_de_lenguajes(datos, index):
    for leng, k in Counter(l for r in datos["repositorios"] for l in r["lenguajes"]).items():
        assert f">{leng} ({k})</option>" in index


def test_iconos_definidos_una_vez(index):
    usados = set(re.findall(r'<use href="#i-([\w-]+)"/>', index))
    definidos = re.findall(r'<symbol id="i-([\w-]+)"', index)
    assert usados == set(definidos)
    assert len(definidos) == len(set(definidos))


def test_se_escapa_el_html(datos):
    d = dict(datos, repositorios=[dict(repo("X"), desc='A & B <b>"c"</b>')])
    html_ = g.generar_index(d)
    assert "A &amp; B &lt;b&gt;&quot;c&quot;&lt;/b&gt;" in html_
    assert "<b>" not in html_


def test_orden_dentro_de_un_area():
    repos = [repo("viejo", fecha="2020-01-01"), repo("fork", fecha="2026-01-01", fork=True),
             repo("nuevo", fecha="2025-01-01"), repo("dest", fecha="2019-01-01", destacado=True)]
    assert [r["nombre"] for r in g.ordenar_area(repos)] == ["dest", "nuevo", "viejo", "fork"]


def test_fecha_corta():
    assert g.fecha_corta("2026-12-03") == "dic 2026"
    assert g.fecha_corta("2017-01-31") == "ene 2017"


# --- 404 y sitemap ------------------------------------------------------------

def test_404(datos):
    p = g.generar_404(datos)
    assert 'name="robots" content="noindex"' in p
    assert "canonical" not in p and "og:" not in p
    assert 'href="#contenido"' in p and 'id="contenido"' in p
    for s in datos["sitios"]:
        assert f'href="/{s["ruta"]}/"' in p


def test_sitemap_incluye_todas_las_paginas():
    rutas = g.rutas_sitemap()
    xml.dom.minidom.parseString(g.generar_sitemap(rutas))
    assert rutas[0][0] == ""
    interiores = [t for a in g.APUNTES_CON_TEMAS for t in (g.RAIZ / a).glob("*.html") if t.name != "index.html"]
    redirecciones = {"laboratorio-resistencia/", "ensayos-deformabilidad-expansividad/"}
    assert len(rutas) == len(list(g.RAIZ.glob("**/index.html"))) - len(redirecciones) + len(interiores)
    assert not redirecciones & {r for r, _ in rutas}
    assert "Laboratorio_Virtual/" in [r for r, _ in rutas]
    assert "MS/tema1.html" in [r for r, _ in rutas]
    assert "ACDECI/placas1.html" in [r for r, _ in rutas]
    assert all(re.fullmatch(r"\d{4}-\d{2}-\d{2}", f) for _, f in rutas)


def test_ficheros_publicados_al_dia():
    assert g.main(["--comprobar"]) == 0


# --- sincronización con GitHub ------------------------------------------------

def test_fusionar(datos):
    base = {"generado": "2026-01-01", "areas": datos["areas"], "excluidos": ["Oculto"],
            "repositorios": [repo("Sigue", fecha="2025-01-01"), repo("Borrado"), repo("AhoraFork")],
            "pendientes": [dict(repo("YaPendiente"), cat=""), dict(repo("PendienteBorrado"), cat="")]}
    remotos = [remoto("Sigue", pushed="2026-03-04T00:00:00Z"), remoto("AhoraFork", fork=True),
               remoto("Oculto"), remoto("YaPendiente"), remoto("Nuevo", description="Algo", homepage="https://x.io")]
    nuevos, cambios = g.fusionar(base, remotos, "2026-12-08", lenguajes=lambda r: ["Jupyter"])

    nombres = [r["nombre"] for r in nuevos["repositorios"]]
    assert nombres == ["Sigue", "AhoraFork"]
    assert nuevos["repositorios"][0]["fecha"] == "2026-03-04"
    assert nuevos["repositorios"][1]["fork"] is True
    assert [p["nombre"] for p in nuevos["pendientes"]] == ["YaPendiente", "Nuevo"]
    nuevo = nuevos["pendientes"][1]
    assert nuevo["desc"] == "Algo" and nuevo["demos"] == [["Ver la web", "https://x.io"]] and nuevo["lenguajes"] == ["Jupyter"]
    assert nuevos["generado"] == "2026-12-08"
    assert any("Borrado" in c for c in cambios)
    assert base["repositorios"][0]["fecha"] == "2025-01-01"  # no modifica la entrada


def test_fusionar_sin_cambios(datos):
    base = {"generado": "2026-01-01", "areas": datos["areas"], "excluidos": [],
            "repositorios": [repo("A", fecha="2026-05-05")], "pendientes": []}
    nuevos, cambios = g.fusionar(base, [remoto("A", pushed="2026-05-05T08:00:00Z")], "2026-12-08",
                                 lenguajes=lambda r: [])
    assert cambios == [] and nuevos == base
