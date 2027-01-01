# -*- coding: utf-8 -*-
"""
Pruebas del motor de muros: soluciones exactas, cuña de tanteo, tablas de la Guía y casos publicados.

[1] Ministerio de Fomento (2009). Guía de cimentaciones en obras de carretera, 3.ª ed.
    https://cdn.transportes.gob.es/portal-web-transportes/carreteras/normativa_tecnica/08_geologia_geotecnia/0710401.pdf
[2] Navarro Carrasco, S. (2022). Colección de ejercicios de Geotecnia y cimentaciones. UPCT. Problemas 16 a 21.
    https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5
"""

import math
import sys
from math import atan, cos, exp, hypot, pi, radians, sin, tan
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import muros
from muros import (EXIGIDOS, GAMMA_W, Acciones, Cimiento, Muro, Relleno, comprobar, factores_n, informe, ka,
                   presion_hundimiento, sobrecarga_talud)

aprox = pytest.approx
ARENA = [Relleno("Arena", 0, 18, 20, 30)]
APOYO = Cimiento(19, 21, 34)
SIN_FALLO = dict(agua_fallo=None)


def caracteristica(r):
    return next(c for c in r.combinaciones if c.nombre == "Característica")


# ---------------------------------------------------------------- empujes
def cuna(phi, delta, alfa, beta, H, gamma, kh=0.0, q=0.0, n=40000):
    """Máximo empuje de una cuña plana, por tanteo del plano de rotura"""
    f, d, a, b = map(radians, (phi, delta, alfa, beta))
    peor, ax, ay = 0.0, -H * tan(a), H
    for i in range(1, n):
        t = b + (pi / 2 + a - b) * i / n
        den = sin(t) * cos(b) - cos(t) * sin(b)
        x = (ay - ax * tan(b)) * cos(t) * cos(b) / den if den > 1e-12 else -1
        if x <= ax:
            continue
        y = ay + (x - ax) * tan(b)
        W = gamma * abs(ax * y - x * ay) / 2 + q * (x - ax) / cos(b)
        D = cos(t - f - d - a)
        if D > 1e-9:
            peor = max(peor, W * (sin(t - f) + kh * cos(t - f)) / D)
    return peor


@pytest.mark.parametrize("phi, delta, alfa, beta", [(30, 0, 0, 0), (30, 20, 10, 8), (35, 23, 0, 20), (28, 10, 15, 0), (38, 25, 5, 15)])
def test_coulomb_y_mononobe_okabe_con_cuna_de_tanteo(phi, delta, alfa, beta):
    assert ka(phi, delta, alfa, beta) * 18 * 4**2 / 2 == aprox(cuna(phi, delta, alfa, beta, 4, 18), rel=1e-5)
    assert ka(phi, delta, alfa, beta, atan(0.1)) * 18 * 4**2 / 2 == aprox(cuna(phi, delta, alfa, beta, 4, 18, kh=0.1), rel=1e-5)


def test_ka_casos_limite():
    assert ka(30) == aprox(1 / 3)
    b, f = radians(20), radians(32)        # Rankine con talud = Coulomb con delta = beta en un plano vertical
    r = (cos(b)**2 - cos(f)**2)**0.5
    assert ka(32, 20, 0, 20) == aprox(cos(b) * (cos(b) - r) / (cos(b) + r))
    with pytest.raises(ValueError):
        ka(30, 0, 0, 35)


def test_empuje_con_agua_hasta_coronacion():
    m = Muro(4.4, 0.5, 0.5, 0.6, 0.8, 2.0)
    c = comprobar(m, ARENA, APOYO, Acciones(agua_fallo=0)).combinaciones[-1]
    assert c.base["H"] == aprox((20 - GAMMA_W) * 25 / 6 + GAMMA_W * 25 / 2)
    assert c.base["U"] == aprox(GAMMA_W * 5 * m.B / 2)
    assert c.nombre == "Accidental: fallo del drenaje"


def test_capas_cohesion_y_grieta():
    """Dos capas con cohesión frente a la integración numérica de la ley de Rankine"""
    capas = [Relleno("a", 0, 18, 20, 28, 6), Relleno("b", 2.5, 20, 21, 33, 2)]
    r = comprobar(Muro(5.4, 0.4, 0.4, 0.6, 1, 2.5), capas, APOYO, Acciones(sobrecarga=8, **SIN_FALLO))
    n, E, M = 200000, 0.0, 0.0
    for i in range(n):
        z = 6 * (i + .5) / n
        c, sv = (capas[0], 8 + 18 * z) if z < 2.5 else (capas[1], 8 + 45 + 20 * (z - 2.5))
        k = tan(radians(45 - c.phi / 2))**2
        p = max(0.0, k * sv - 2 * c.c * k**0.5) * 6 / n
        E, M = E + p, M + p * (6 - z)
    assert caracteristica(r).base["H"] == aprox(E, rel=1e-5) and caracteristica(r).base["Mh"] == aprox(M, rel=1e-5)


def test_peso_de_tierras_con_talud_y_trasdos_inclinado():
    """Área y centro de gravedad del terreno sobre el talón, frente a una suma por franjas"""
    m = Muro(5, 0.4, 0.9, 0.5, 1.0, 2.2, desplome=0.1)
    r = comprobar(m, ARENA, APOYO, Acciones(talud=12, **SIN_FALLO)).combinaciones[0].hipotesis[0]
    xc, W, Mx, n = m.x_coronacion, 0.0, 0.0, 20000
    for i in range(n):
        x = xc + (m.B - xc) * (i + .5) / n
        cara = m.H - (x - xc) * m.altura / m.trasera if x < xc + m.trasera else m.canto
        dW = 18 * (m.H + (x - xc) * tan(radians(12)) - cara) * (m.B - xc) / n
        W, Mx = W + dW, Mx + dW * x
    Wm = 25 * ((0.4 + 0.9) / 2 * 5 + m.B * 0.5)
    Mm = 25 * (0.1 * 5 / 2 * (1 + 0.2 / 3) + 0.4 * 5 * 1.3 + m.trasera * 5 / 2 * (1.5 + m.trasera / 3) + m.B**2 * 0.25)
    Eh, Ev = r["E"]
    assert Ev / Eh == aprox(tan(radians(12)))
    assert r["V"] == aprox(W + Wm + Ev, rel=1e-6) and r["Mv"] == aprox(Mx + Mm + Ev * m.B, rel=1e-6)


# ---------------------------------------------------------------- cimiento
@pytest.mark.parametrize("phi, nq, nc, ng", [(20, 6.4, 14.8, 3.9), (25, 10.7, 20.7, 9.0), (30, 18.4, 30.1, 20.1), (38, 48.9, 61.4, 74.9), (45, 134.9, 133.9, 267.7)])
def test_factores_de_la_tabla_4_6(phi, nq, nc, ng):
    a, b, c = factores_n(phi)
    assert a == aprox(nq, abs=0.06) and b == aprox(nc, abs=0.06) and c == aprox(ng, abs=0.2)


def test_hundimiento_a_mano():
    """[1] 4.5.5, con carga inclinada y longitud finita, escrito aparte"""
    c = Cimiento(19, 21, 30, 5, D=1.0)
    nq = 3 * exp(pi * tan(radians(30)))
    nc, ng = (nq - 1) / tan(radians(30)), 2 * (nq - 1) * tan(radians(30))
    iq, ig = (1 - 0.7 * 0.25)**3, 0.75**3
    p = 19 * nq * iq * (1 + 0.2 * nq / nc) + 5 * nc * (iq * nq - 1) / (nq - 1) * (1 + 0.2 * nq / nc) + 0.5 * 19 * 2 * ng * ig * 0.94
    assert presion_hundimiento(c, 2, 0.25, largo=10)["p"] == aprox(p)
    assert presion_hundimiento(Cimiento(19, 21, 30, su=60), 2, 0, corto=True)["p"] == aprox(60 * (pi + 2))
    assert presion_hundimiento(Cimiento(19, 21, 30, su=60), 2, .5, H=130, corto=True)["p"] == 0      # desliza antes


def test_peso_especifico_con_el_agua():
    """[1] gamma = gamma' + 0,6 (gamma_ap - gamma') hw / B*"""
    c, g = Cimiento(19, 21, 30), 21 - GAMMA_W
    assert presion_hundimiento(c, 2, 0, hw=0)["gamma"] == aprox(g)
    assert presion_hundimiento(c, 2, 0, hw=1)["gamma"] == aprox(g + 0.3 * (19 - g))
    assert presion_hundimiento(c, 2, 0, hw=9)["gamma"] == 19


def test_talud_delante():
    """[1] figura 4.7: sin pendiente q = gamma D; en una ladera desde la zapata, psi es su ángulo y q = 0"""
    llano = sobrecarga_talud(Cimiento(19, 21, 30, D=1.2), 2, 4, 30)
    lejos = sobrecarga_talud(Cimiento(19, 21, 30, D=1.2, talud=30, resguardo=50), 2, 4, 30)
    assert llano == (aprox(22.8), 0) and lejos[0] == aprox(22.8) and lejos[1] == 0
    q, psi = sobrecarga_talud(Cimiento(19, 21, 30, talud=25), 2, 4, 30)
    assert q == aprox(0, abs=1e-6) and psi == aprox(radians(25))
    # Caso intermedio: M cumple la definición, y q se rehace sumando franjas
    c = Cimiento(19, 21, 30, D=1, talud=27, resguardo=1.5)
    q, psi = sobrecarga_talud(c, 2, 4, 30)
    L = 2 * 4 * exp(-2 * psi * tan(radians(30)))
    s = L * cos(psi)
    assert 1 - (s - 1.5) * tan(radians(27)) == aprox(-L * sin(psi), abs=1e-6)
    n, Mx = 100000, 0.0
    for i in range(n):
        x = s * (i + .5) / n
        Mx += 19 * (1 - max(0, x - 1.5) * tan(radians(27)) + x * tan(psi)) * x * s / n
    assert q == aprox(2 * Mx / L**2, rel=1e-6)
    p = [presion_hundimiento(Cimiento(19, 21, 30, D=1, talud=t, resguardo=1), 2, .2)["p"] for t in (0, 10, 20, 30)]
    assert p == sorted(p, reverse=True)


# ---------------------------------------------------------------- comprobaciones
def test_coeficientes_exigidos():
    """[1] tablas 6.9 y 6.10"""
    assert EXIGIDOS["normales"] == {"hundimiento": (3, 2.6, 2.2), "deslizamiento": (1.5, 1.3, 1.1), "vuelco_plastico": (1.5, 1.3, 1.1), "vuelco_rigido": (2, 1.8, 1.5)}
    assert EXIGIDOS["reducidos"] == {"hundimiento": (2.6, 2.4, 2.1), "deslizamiento": (1.3, 1.2, 1.05), "vuelco_plastico": (1.3, 1.2, 1.05), "vuelco_rigido": (1.8, 1.6, 1.4)}


def test_deslizamiento_y_vuelco_plastico_por_definicion():
    m, cim = Muro(5, 0.4, 0.5, 0.5, 0.8, 2.6), Cimiento(19, 21, 32, 4, D=0.8)
    c = comprobar(m, ARENA, cim, Acciones(pasivo=True, **SIN_FALLO)).combinaciones[0]
    b, F = c.base, c.comprobaciones
    Kp = 1 / ka(32)
    R = min(Kp * 19 * 0.8**2 / 2, 0.1 * b["H"])
    assert F["deslizamiento"].F == aprox((b["V"] * 0.8 * tan(radians(32)) + 4 * b["B"] + R) / b["H"])
    p = presion_hundimiento(cim, b["B"], 1.5 * b["H"] / b["V"])["p"]
    d = b["V"] / (2 * p)
    assert F["vuelco_plastico"].F == aprox((b["Mv"] - b["V"] * d) / b["Mh"])
    assert F["vuelco_rigido"].F == aprox(b["Mv"] / b["Mh"])


def test_sobrecarga_favorable_no_cuenta():
    """La sobrecarga sobre el talón ayuda a deslizar menos: manda la hipótesis sin ella"""
    m = Muro(5, 0.4, 0.5, 0.5, 0.8, 2.6)
    c = caracteristica(comprobar(m, ARENA, APOYO, Acciones(sobrecarga=20, **SIN_FALLO)))
    assert len(c.hipotesis) == 2 and c.comprobaciones["deslizamiento"].hipotesis == "sobrecarga solo detrás del muro"
    assert c.hipotesis[1]["V"] - c.hipotesis[0]["V"] == aprox(20 * 2.7)


@pytest.mark.parametrize("agua_fallo, q", [(None, 0), (None, 15), (0, 0), (2, 15)])
def test_equilibrio_del_nudo(agua_fallo, q):
    """Con trasdós vertical y terreno llano, alzado, puntera, talón y terreno se equilibran en la zapata"""
    m = Muro(5, 0.5, 0.5, 0.6, 0.9, 2.4)
    c = comprobar(m, ARENA, APOYO, Acciones(sobrecarga=q, agua_fallo=agua_fallo)).combinaciones[-1]
    for h in c.hipotesis:
        e, s1, s2 = h["esfuerzos"], *h["sigma"]
        u = h["U"] * 2 / m.B

        def r(x):
            y = s1 + (s2 - s1) * x / m.B if h["contacto"] >= m.B else max(0, s1 * (1 - x / h["contacto"]))
            return y + u * x / m.B
        n, Rj, Mj, xc = 20000, 0.0, 0.0, 0.9 + 0.25
        for i in range(n):
            x = 0.9 + 0.5 * (i + .5) / n
            Rj, Mj = Rj + r(x) * 0.5 / n, Mj + r(x) * (x - xc) * 0.5 / n
        assert e["alzado"]["N"] + 0.5 * 0.6 * 25 + e["talon"]["V"] == aprox(e["puntera"]["V"] + Rj, abs=0.02)
        borde = h["H"] - e["alzado"]["V"]           # empuje sobre el canto de la zapata
        Mborde = h["Mh"] - e["alzado"]["M"] - e["alzado"]["V"] * 0.6
        assert borde > 0
        vuelca = e["alzado"]["M"] + e["alzado"]["V"] * 0.6 + Mborde
        resiste = e["talon"]["M"] + e["talon"]["V"] * 0.25 + e["puntera"]["M"] + e["puntera"]["V"] * 0.25 - Mj
        assert vuelca == aprox(resiste, rel=1e-4)


def test_combinaciones_y_situaciones():
    m = Muro(5, 0.4, 0.5, 0.5, 0.8, 2.6)
    r = comprobar(m, ARENA, Cimiento(19, 21, 30, su=90), Acciones(sobrecarga=10, kh=0.1, kv=0.05))
    assert [c.nombre for c in r.combinaciones] == ["Casi permanente", "Característica", "Corto plazo", "Accidental: fallo del drenaje", "Accidental: sismo"]
    assert [c.grupo for c in r.combinaciones] == [0, 1, 1, 2, 2]
    assert len(r.combinaciones[-1].hipotesis) == 4
    assert "estabilidad global" in informe(r)
    a = comprobar(m, ARENA, APOYO, Acciones(sobrecarga=10, psi2=0, **SIN_FALLO))
    b = comprobar(m, ARENA, APOYO, Acciones(**SIN_FALLO))
    assert a.combinaciones[0].base["H"] == aprox(b.combinaciones[0].base["H"])


def test_mas_altura_menos_seguridad():
    F = [comprobar(Muro(h, 0.4, 0.5, 0.5, 0.8, 2.6), ARENA, APOYO, Acciones(**SIN_FALLO)).combinaciones[0].comprobaciones for h in (3, 4, 5, 6)]
    for modo in F[0]:
        v = [f[modo].F for f in F]
        assert v == sorted(v, reverse=True)


EC7_MURO, EC7_RELLENO = Muro(6, 0.7, 0.7, 0.8, 0.95, 2.25), [Relleno("Relleno", 0, 19, 19, 32.5)]
EC7_APOYO = Cimiento(19, 19, 32.5, D=0.8, tan_contacto=math.tan(math.radians(30)))


def test_ec7_informe_europeo():
    """Muro en T del informe EUR 26227 (Bond, 2013), anejo A.4: los pasos comunes a los enfoques 2 y 2*"""
    r = comprobar(EC7_MURO, EC7_RELLENO, EC7_APOYO, Acciones(sobrecarga=5, talud=20, agua_fallo=None), norma="ec7")
    c = r.combinaciones[0]
    d = next(h for h in c.hipotesis if h["texto"] == c.comprobaciones["deslizamiento"].hipotesis)
    assert "vertical favorable" in d["texto"]
    assert d["H"] == pytest.approx(274.6, rel=0.01) and d["Rh"] == pytest.approx(278.4, rel=0.01)
    v = next(h for h in c.hipotesis if h["texto"].startswith("vertical desfavorable, sobrecarga solo"))
    assert v["V"] == pytest.approx(716.9, rel=0.002)
    q = muros.presion_ec7(EC7_APOYO, 3.06, 202, 530.5)
    assert q["p"] == pytest.approx(351.1, rel=0.002) and q["N"][0] == pytest.approx(24.6, rel=0.003)


def test_ec7_a_mano():
    """Muro sin talón ni rozamiento en el trasdós: las cuentas caben en unas líneas"""
    m, H = Muro(4, 2, 2, 0), 4.0
    r = comprobar(m, [Relleno("R", 0, 18, 20, 30)], Cimiento(19, 21, 36, su=150), Acciones(sobrecarga=10, delta=0, agua_fallo=1), norma="ec7", obra="edificacion")
    W, E, Q = 25 * 2 * H, 18 * H**2 / 2 / 3, 10 * H / 3
    c = r.combinaciones[0]
    assert [x.nombre for x in r.combinaciones] == ["Persistente", "Corto plazo", "Accidental: fallo del drenaje"]
    des, fav = c.hipotesis
    assert des["V"] == pytest.approx(1.35 * W) and fav["V"] == pytest.approx(W)
    assert fav["H"] == des["H"] == pytest.approx(1.35 * E + 1.5 * Q)
    assert fav["e"] == pytest.approx((1.35 * E * H / 3 + 1.5 * Q * H / 2) / W)
    assert fav["F"]["deslizamiento"] == pytest.approx(W * 0.8 * math.tan(math.radians(36)) / 1.1 / fav["H"])
    p = muros.presion_ec7(r.cimiento, fav["B"], fav["H"], W)["p"]
    assert fav["F"]["hundimiento"] == pytest.approx(p / 2.15 / (W / fav["B"]))
    assert r.combinaciones[1].hipotesis[1]["Rh"] == pytest.approx(min(150 * fav["B"] / 1.1, 0.4 * W))
    # Fallo del drenaje: sin mayorar, con el agua a 1 m y la subpresión triangular
    a, u = r.combinaciones[2].hipotesis[0], muros.GAMMA_W * 3
    assert a["U"] == pytest.approx(u * 2 / 2) and a["V"] == pytest.approx(W - u)
    # En la combinación persistente favorable, el agua va por 1,35 al empujar y al levantar
    w = comprobar(m, [Relleno("R", 0, 18, 20, 30)], Cimiento(19, 21, 36), Acciones(delta=0, agua=1, agua_fallo=None), norma="ec7").combinaciones[0].hipotesis
    assert w[1]["V"] == pytest.approx(W - 1.35 * u) and w[0]["V"] == pytest.approx(1.35 * W - u)


def test_ec7_sin_drenaje_en_totales():
    """El hundimiento sin drenaje no descuenta la subpresión; el deslizamiento, sí"""
    r = comprobar(EC7_MURO, EC7_RELLENO, Cimiento(19, 20, 25, su=100), Acciones(agua=3, agua_fallo=None), norma="ec7")
    for h in r.combinaciones[1].hipotesis:
        assert h["V"] == pytest.approx(h["Vd"] + h["U"]) and h["U"] > 0


def test_ec7_datos():
    for mal in (dict(norma="otra"), dict(norma="ec7", obra="otra")):
        with pytest.raises(ValueError):
            comprobar(EC7_MURO, EC7_RELLENO, EC7_APOYO, **mal)


def test_aviso_de_cohesion():
    """Avisa si la cohesión quita más del 20 % del empuje, y da los dos valores"""
    def r(c):
        return comprobar(Muro(5, 0.3, 0.5, 0.6, 0.8, 1.6), [Relleno("R", 0, 19, 20, 28, c)], APOYO, Acciones(**SIN_FALLO))
    avisos = lambda c: [a for a in r(c).avisos if "cohesión" in a]
    E = [r(c).combinaciones[0].base["E"][0] for c in (0, 10)]
    assert not avisos(0) and not avisos(1)
    assert f"de {E[0]:.0f} a {E[1]:.0f} kN/m" in avisos(10)[0]


def test_muro_que_vuelca():
    r = comprobar(Muro(6, 0.4, 0.4, 0.4, 0, 0.3), ARENA, APOYO)
    assert not r.cumple and any("vuelca" in a for a in r.avisos)
    assert r.combinaciones[0].comprobaciones["vuelco_rigido"].F < 1


@pytest.mark.parametrize("hacer", [
    lambda: Muro(0, 0.4, 0.4), lambda: Muro(5, 0.4, 0.3), lambda: Muro(5, 0.4, 0.4, 0, 1, 1), lambda: Muro(5, .4, .4, .5, 1, 1, tacon=.5),
    lambda: Relleno("a", 0, 20, 18, 30), lambda: Relleno("a", 0, 18, 20, 0), lambda: Cimiento(19, 21, 0), lambda: Cimiento(19, 21, 30, agua=-1),
    lambda: Acciones(sobrecarga=-1), lambda: Acciones(kh=0.6), lambda: Acciones(psi2=2),
    lambda: comprobar(Muro(5, .4, .4), [], APOYO), lambda: comprobar(Muro(5, .4, .4), [Relleno("a", 1, 18, 20, 30)], APOYO),
    lambda: comprobar(Muro(5, .4, .4), ARENA, APOYO, Acciones(talud=31)), lambda: comprobar(Muro(5, .4, .4), ARENA, APOYO, exigidos="x")])
def test_datos_no_validos(hacer):
    with pytest.raises(ValueError):
        hacer()


# ---------------------------------------------------------------- casos publicados [2]
def test_upct_19_coulomb():
    """Muro de gravedad de 3 m con trasdós a 100°, talud de 8° y delta = 20°"""
    m = Muro(3, 1, 1 + 3 * tan(radians(10)), 0)
    for q, H, V in ((0, 29.70, 17.15), (10, 40.54, 23.40)):
        Eh, Ev = caracteristica(comprobar(m, ARENA, APOYO, Acciones(sobrecarga=q, talud=8, delta=20, **SIN_FALLO))).base["E"]
        assert Eh == aprox(H, abs=0.01) and Ev == aprox(V, abs=0.01)


def test_upct_20_mononobe_okabe():
    """El libro escribe cos² eta en el denominador, pero su 0,457 sale con cos eta, que es lo correcto"""
    r = comprobar(Muro(5, 1, 1, 0), [Relleno("r", 0, 17, 17, 30)], APOYO, Acciones(talud=10, delta=20, kh=0.12, **SIN_FALLO))
    est, sis = r.combinaciones[0], r.combinaciones[-1]
    assert hypot(*est.base["E"]) == aprox(72.25, abs=0.01) and hypot(*sis.base["E"]) == aprox(97.05, abs=0.01)
    inercia = 0.12 * 25 * 5 * 2.5
    assert sis.base["Mh"] - inercia == aprox(183.06, rel=5e-4)       # incremento a 0,6 H


def test_upct_21_muro_completo():
    """Talón: el libro resta la tensión donde aumenta y toma mal el brazo; con su ley de tensiones salen 125,7 y no 301,8 kNm/m"""
    r = comprobar(Muro(5.5, 0.7, 0.7, 0.5, 0.8, 3), ARENA, Cimiento(18, 20, 30, tan_contacto=tan(radians(20))), Acciones(**SIN_FALLO))
    c = r.combinaciones[0]
    b, F, e = c.base, c.comprobaciones, c.esfuerzos
    assert (b["H"], b["V"], b["Mv"], b["Mh"]) == (aprox(108), aprox(449.5), aprox(1128.25), aprox(216))
    assert F["deslizamiento"].F == aprox(1.51, abs=0.006) and F["vuelco_rigido"].F == aprox(5.22, abs=0.006)
    assert b["sigma"] == (aprox(129.26, abs=0.01), aprox(70.52, abs=0.01))
    assert e["alzado"]["V"] == aprox(90.75) and e["alzado"]["M"] == aprox(166.38, abs=0.01)
    s = 70.5185 + (129.2593 - 70.5185) * 3 / 4.5
    assert e["talon"]["M"] == aprox(37.5 * 1.5 + 297 * 1.5 - 70.5185 * 4.5 - (s - 70.5185) * 3 / 2 * 1, abs=0.01)


def test_upct_16_dos_capas():
    """
    Empuje y momento volcador coinciden. El libro cuenta tierras también en el canto de la zapata (19,55 kN/m
    de más), y el vuelco que publica, 2,54, no es el cociente de sus momentos, 438,77 / 159,93 = 2,74.
    """
    capas = [Relleno("T-1", 0, 16.5, 16.5, 31), Relleno("T-2", 2, 17, 17, 34)]
    cim = Cimiento(17, 17, 34, tan_contacto=tan(radians(2 / 3 * 34)))
    h = caracteristica(comprobar(Muro(4.5, 0.5, 0.5, 0.5, 0, 2.3), capas, cim, Acciones(sobrecarga=15, **SIN_FALLO))).hipotesis[1]
    assert h["H"] == aprox(82.56, rel=0.001) and h["Mh"] == aprox(159.93, rel=0.001)
    de_mas = 2.3 * 0.5 * 17
    assert h["V"] + de_mas == aprox(318.95) and h["Mv"] + de_mas * 1.65 == aprox(438.765, abs=0.01)
    assert 0.418 * (h["V"] + de_mas) / h["H"] == aprox(1.61, abs=0.01)


def test_upct_18_cohesion():
    """El libro usa 19 y no 23,6 kN/m³ en la segunda capa al calcular su tensión: por eso publica 121,8 y no 134,1 kN/m"""
    def H(gamma2):
        capas = [Relleno("1", 0, 19, 19, 20, 5), Relleno("2", 3.5, gamma2, gamma2, 30, 17.5)]
        return caracteristica(comprobar(Muro(7, 0.5, 0.5, 0.5, 0.5, 2), capas, APOYO, Acciones(sobrecarga=10, **SIN_FALLO))).base["H"]
    assert H(19) == aprox(121.8, rel=0.003) and H(23.6) == aprox(134.05, abs=0.01)
