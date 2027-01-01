"""La portada de calculos_aplicacion y sus apps comparten menú y aviso de uso académico."""

import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import generar as g

CARPETA = g.RAIZ / "calculos_aplicacion"
APPS = sorted(p.parent.name for p in CARPETA.glob("*/index.html"))


def menu(pagina):
    nav = re.search(r'<nav id="labnav".*?</nav>', pagina.read_text(encoding="utf-8"), re.S).group(0)
    return {(pagina.parent / h).resolve() for h in re.findall(r'href="([^"]+)"', nav)}


@pytest.mark.parametrize("app", APPS)
def test_aviso_academico(app):
    html = (CARPETA / app / "index.html").read_text(encoding="utf-8")
    assert '<p class="academica" role="note"><strong>App académica en desarrollo.</strong> No debe usarse en cálculos profesionales.</p>' in html
    assert "No debe usarse en cálculos profesionales" in (CARPETA / app / "assets/app.js").read_text(encoding="utf-8")  # CSV
    assert "No debe usarse en cálculos profesionales" in (CARPETA / app / "README.md").read_text(encoding="utf-8")


def test_portada_y_menu():
    portada = CARPETA / "index.html"
    html = portada.read_text(encoding="utf-8")
    assert "No deben usarse en cálculos profesionales" in html
    assert len(APPS) == 5 and all(f'class="app" href="{a}/"' in html for a in APPS)
    esperado = {CARPETA, g.RAIZ, g.RAIZ / "Laboratorio_Virtual", *(CARPETA / a for a in APPS)}
    for p in [portada, *(CARPETA / a / "index.html" for a in APPS)]:
        assert menu(p) == esperado, p
