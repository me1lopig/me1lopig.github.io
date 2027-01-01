# -*- coding: utf-8 -*-
"""Pruebas del motor frente a soluciones exactas, sin usar sus propias fórmulas."""

import sys
from pathlib import Path

import numpy as np
import pytest
from scipy.integrate import quad, solve_bvp
from scipy.optimize import brentq, fsolve

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import pantallas as pt
from pantallas import Apoyo, Calculo, Estrato, Fase, Pantalla

EI = 30e6 * 0.6**3 / 12
G, PHI = 18.0, 30.0
KA, KP = 1/3, 3.0


def arena(**kw):
    return Estrato(**{**dict(nombre="arena", techo=0, gamma=G, gamma_sat=20, phi=PHI, c=0, kh=20e3), **kw})


def calcula(H, fases, estratos=None, EI=EI, **kw):
    return Calculo(Pantalla(H, EI), estratos or [arena()], fases, **kw).calcular()


# --- empujes -------------------------------------------------------------------

def test_coeficientes():
    assert np.isclose(pt.ka_coulomb(30), 1/3)
    assert np.isclose(pt.kp_coulomb(30), 3)
    assert pt.ka_coulomb(0) == pt.kp_coulomb(0) == 1
    # Coulomb, phi = 30, delta = 20: Ka = 0.2973, Kp = 6.105 (según la inclinación delta)
    c = np.cos(np.radians(20))
    assert np.isclose(pt.ka_coulomb(30, 20), 0.2973 * c, rtol=1e-3)
    assert np.isclose(pt.kp_coulomb(30, 20), 6.105 * c, rtol=1e-3)


def test_empuje_activo_con_estratos_agua_y_sobrecarga():
    """Pantalla que cede mucho: activo a mano en dos estratos con agua a 3 m y q = 10"""
    est = [arena(), arena(nombre="b", techo=5, gamma=19, gamma_sat=21, phi=25, c=5)]
    calc = Calculo(Pantalla(20, EI), est, [Fase("f", 5, sobrecarga=10)], agua_inicial=3)
    r = calc.calcular().fases[0]
    ka2 = np.tan(np.radians(45 - 12.5))**2

    def a_mano(z):
        w = 9.81 * max(z - 3, 0)
        sv = 10 + 18 * min(z, 3) + 20 * np.clip(z - 3, 0, 2) + 21 * max(z - 5, 0) - w
        return sv / 3 if z < 5 else max(ka2 * sv - 2 * 5 * np.sqrt(ka2), 0)

    assert np.allclose(r.activo_trasdos, [a_mano(z) for z in r.zg])
    assert np.allclose(r.agua_trasdos, 9.81 * np.maximum(r.zg - 3, 0))
    assert np.allclose(r.agua_excavacion, 9.81 * np.maximum(r.zg - 5, 0))


def test_sin_drenaje():
    arcilla = Estrato("arcilla", 0, 20, 20, 0, 40, 20e3, drenado=False)
    r = calcula(12, [Fase("f", 3)], [arcilla], agua_inicial=0).fases[0]
    assert np.allclose(r.activo_trasdos, np.maximum(20 * r.zg - 80, 0))
    bajo = r.zg > 3
    assert np.allclose(r.pasivo_excavacion[bajo], 20 * (r.zg[bajo] - 3) + 80)
    assert not r.agua_trasdos.any()


def test_filtracion():
    H, h = 15.0, 6.0
    calc = Calculo(Pantalla(H, EI), [arena()], [Fase("f", h, filtracion=True)], agua_inicial=2)
    ut, ue = calc._filtracion(calc.fases[0], 2, h)
    z = calc.zg
    ut, ue = ut + 9.81 * np.maximum(z - 2, 0), ue + 9.81 * np.maximum(z - h, 0)
    i = 4 / (13 + 9)
    assert np.allclose(ut, 9.81 * (1 - i) * np.maximum(z - 2, 0))
    assert np.allclose(ue, 9.81 * (1 + i) * np.maximum(z - h, 0))
    # En el pie la presión es la misma a los dos lados
    assert np.isclose((1 - i) * 13, (1 + i) * 9)


# --- viga sobre muelles ----------------------------------------------------------

def test_hetenyi():
    """Viga semi-infinita sobre lecho elástico con una carga P en el extremo"""
    P, kh, ei = 10.0, 20e3, 2e5
    suelo = Estrato("elástico", 0, 1e4, 1e4, 0, 1e7, kh, k0=0.5)
    f = Fase("P", 0, instalar=[Apoyo("P", 0, 1.0, pretension=P)])
    r = calcula(25, [f], [suelo], EI=ei).fases[-1]
    lam = (2 * kh / (4 * ei))**0.25
    assert np.isclose(-r.u[0], 2 * P * lam / (2 * kh), rtol=0.005)
    assert np.isclose(r.M.max(), 0.3224 * P / lam, rtol=0.005)
    assert np.isclose(r.z[r.M.argmax()], np.pi / 4 / lam, atol=0.1)


@pytest.mark.parametrize("H, h", [(10, 3.0), (12, 4.0)])
def test_elastoplastico_frente_a_ecuacion_diferencial(H, h):
    """EI u'''' = p(u, z), resuelta con scipy, en una sola fase de excavación"""
    kh, K0 = 20e3, 0.5
    r = calcula(H, [Fase("f", h)]).fases[0]

    def p(z, u):
        s, se = G * z, G * np.maximum(z - h, 0)
        tras = np.clip(K0 * s - kh * u, KA * s, KP * s)
        exc = np.clip(K0 * se + kh * u, KA * se, KP * se) * (z > h)
        return tras - exc

    z = np.linspace(0, H, 400)
    ini = np.array([np.interp(z, r.z, r.u), *np.zeros((3, 400))])
    sol = solve_bvp(lambda z, y: np.array([y[1], y[2], y[3], p(z, y[0]) / EI]),
                    lambda a, b: np.array([a[2], a[3], b[2], b[3]]), z, ini, tol=1e-6, max_nodes=100000)
    assert sol.success
    u, _, k, _ = sol.sol(r.z)
    assert np.allclose(r.u, u, atol=0.005 * np.abs(u).max())
    assert np.allclose(r.M, -EI * k, atol=0.005 * np.abs(EI * k).max())


# --- equilibrio límite -------------------------------------------------------------

def voladizo_limite(h):
    """Empotramiento estricto de un voladizo: activo y pasivo con inversión bajo zr"""
    def ec(x):
        zr, H = x
        F1 = lambda z: KA * G * z - KP * G * max(z - h, 0)
        F2 = lambda z: KP * G * z - KA * G * (z - h)
        fuerza = quad(F1, 0, h)[0] + quad(F1, h, zr)[0] + quad(F2, zr, H)[0]
        momento = (quad(lambda z: F1(z) * z, 0, h)[0] + quad(lambda z: F1(z) * z, h, zr)[0]
                   + quad(lambda z: F2(z) * z, zr, H)[0])
        return fuerza, momento
    zr, H = fsolve(ec, (2.1 * h, 2.3 * h))
    assert np.allclose(ec((zr, H)), 0, atol=1e-6)
    return H


def test_voladizo_empotramiento_limite():
    """El motor falla justo donde falla la solución de equilibrio límite"""
    h = 4.0
    H = voladizo_limite(h)
    r = calcula(1.01 * H, [Fase("f", h)]).fases[0]
    with pytest.raises(ValueError, match="no hay equilibrio"):
        calcula(0.99 * H, [Fase("f", h)])
    # Momento máximo donde el activo iguala al pasivo: z0^2 Ka = (z0 - h)^2 Kp
    z0 = h / (1 - np.sqrt(KA / KP))
    M = G / 6 * (KA * z0**3 - KP * (z0 - h)**3)
    assert np.isclose(-r.M.min(), M, rtol=0.01)


def test_un_apoyo_empotramiento_limite():
    """
    Pie libre: activo y pasivo completos, momentos respecto al apoyo. Con el apoyo en
    cabeza la solución es exacta; más abajo, el muro gira contra el terreno por encima
    del apoyo y ahí ya no hay empuje activo.
    """
    h, za = 6.0, 0.0
    act = lambda H: KA * G * H**2 / 2
    pas = lambda H: KP * G * (H - h)**2 / 2
    H = brentq(lambda H: act(H) * (2*H/3 - za) - pas(H) * (h + 2*(H - h)/3 - za), h + 0.1, 3*h)
    fases = [Fase("1", 1.5, instalar=[Apoyo("A", za, 1e6)]), Fase("2", h)]
    r = calcula(1.005 * H, fases).fases[-1]
    with pytest.raises(ValueError, match="no hay equilibrio"):
        calcula(0.99 * H, fases)
    T = act(H) - pas(H)
    z0 = np.sqrt(2 * T / (KA * G))                    # V = 0 por encima del fondo
    assert z0 < h
    M = T * (z0 - za) - KA * G * z0**3 / 6
    assert np.isclose(r.apoyos["A"], T, rtol=0.01)
    assert np.isclose(r.M.max(), M, rtol=0.01)
    assert r.pasivo_movilizado > 0.95


# --- equilibrio y fases ----------------------------------------------------------------

def caso_completo(dz=0.1):
    est = [arena(delta_a=10, delta_p=10),
           Estrato("arcilla", 6, 19, 20, 22, 10, 15e3),
           Estrato("grava", 14, 20, 21.5, 38, 0, 60e3)]
    fases = [Fase("Exc. 2.5", 2.5, sobrecarga=10,
                  instalar=[Apoyo("A1", 2, 20e3, pretension=400, inclinacion=20, separacion=2.5)]),
             Fase("Exc. 6", 6, instalar=[Apoyo("P2", 5.5, 80e3)]),
             Fase("Exc. 9", 9, filtracion=True, instalar=[Apoyo("Losa", 8.8, 1e6, bilateral=True)]),
             Fase("Retirar P2", 9, filtracion=True, retirar=["P2"])]
    return calcula(18, fases, est, agua_inicial=4, dz=dz)


def test_equilibrio_en_todas_las_fases():
    res = caso_completo()
    assert [f.nombre for f in res.fases] == ["Exc. 2.5", "Exc. 2.5 + tesado", "Exc. 6", "Exc. 9", "Retirar P2"]
    for f in res.fases:
        assert abs(f.V_inf[-1]) < 1e-3 and abs(f.M[-1]) < 1e-2      # pie libre
        assert np.all(f.empuje_trasdos >= f.activo_trasdos - 1e-9)
        assert np.all(f.empuje_excavacion <= f.pasivo_excavacion + 1e-9)
        # Curvatura por diferencias finitas frente al momento obtenido por equilibrio,
        # lejos de los apoyos, donde el momento tiene un quiebro
        d2 = np.gradient(np.gradient(f.u, f.z), f.z)
        ok = np.all([np.abs(f.z - x) > 0.3 for x in (0, 2, 5.5, 8.8, 18)], axis=0)
        assert np.allclose(-EI * d2[ok], f.M[ok], atol=0.03 * np.abs(f.M).max())
    assert "P2" in res.fases[3].apoyos and "P2" not in res.fases[4].apoyos


def test_tesado_y_componentes_del_anclaje():
    f = caso_completo().fases[1]
    assert np.isclose(f.axiles["A1"], 400)
    assert np.isclose(f.apoyos["A1"], 400 * np.cos(np.radians(20)) / 2.5)


def test_no_depende_de_la_malla():
    a, b = caso_completo(0.2), caso_completo(0.05)
    for x, y in zip(a.fases, b.fases):
        assert np.isclose(np.abs(x.M).max(), np.abs(y.M).max(), rtol=0.01)
        assert np.allclose([*x.apoyos.values()], [*y.apoyos.values()], rtol=0.01, atol=0.5)


def test_sin_excavar_no_pasa_nada():
    r = calcula(10, [Fase("nada", 0)], agua_inicial=3).fases[0]
    assert np.allclose(r.u, 0) and np.allclose(r.M, 0, atol=1e-6)


def test_memoria_de_las_fases():
    """Quitar una sobrecarga no recupera el movimiento; y el puntal no corrige lo ya movido"""
    r = calcula(10, [Fase("1", 3), Fase("2", 3, sobrecarga=40), Fase("3", 3, sobrecarga=0)]).fases
    assert r[1].u[0] > r[2].u[0] > 1.05 * r[0].u[0]
    r = calcula(10, [Fase("1", 3, instalar=[Apoyo("P", 0.5, 1e7)]), Fase("2", 5)]).fases
    i = int(np.abs(r[0].z - 0.5).argmin())
    assert np.isclose(r[1].u[i], r[0].u[i], atol=1e-4)


def test_puntal_no_trabaja_a_traccion():
    def fases(bilateral):
        return [Fase("1", 2, instalar=[Apoyo("P", 0.5, 1e5, bilateral=bilateral)]),
                Fase("2", 2, instalar=[Apoyo("A", 1.5, 1e3, pretension=150)])]
    puntal, forjado = calcula(8, fases(False)).fases[-1], calcula(8, fases(True)).fases[-1]
    assert puntal.apoyos["P"] == 0 and any("descargado" in a for a in puntal.avisos)
    assert forjado.apoyos["P"] < 0


def test_envolvente():
    res = caso_completo()
    lo, hi = res.envolvente("M")
    assert hi.max() == max(f.M.max() for f in res.fases) and lo.min() == min(f.M.min() for f in res.fases)
    assert res.carga_maxima_apoyos()["P2"] == max(f.apoyos.get("P2", 0) for f in res.fases)


def test_aviso_de_sifonamiento():
    f = [Fase("1", 1, instalar=[Apoyo("P", 0.5, 1e6)]), Fase("2", 8, filtracion=True)]
    est = [arena(c=60, gamma=15, gamma_sat=16)]
    r = calcula(9.5, f, est, agua_inicial=0).fases[-1]
    assert any("sifonamiento" in a for a in r.avisos)


def test_coeficiente_de_sifonamiento():
    """Terreno homogéneo: gradiente crítico entre el gradiente medio del recorrido"""
    f = [Fase("1", 1, instalar=[Apoyo("P", 0.5, 1e6)]), Fase("2", 6.5, filtracion=True)]
    r = calcula(9.5, f, [arena(c=40, gamma=16, gamma_sat=17)], agua_inicial=0)
    i = 6.5 / (9.5 + 3)
    assert r.fases[0].sifonamiento is None
    assert np.isclose(r.fases[1].sifonamiento, (17 - pt.GAMMA_W) / pt.GAMMA_W / i, rtol=1e-9)
    assert r.fases[1].sifonamiento < 1.5 and any("sifonamiento" in a for a in r.fases[1].avisos)


def arcilla(su, **kw):
    return arena(**{**dict(nombre="arcilla", gamma=18, gamma_sat=18, phi=0, c=su, kh=10e3, drenado=False), **kw})


PUNTALES = [Fase("1", 2, sobrecarga=10, instalar=[Apoyo("P1", 1, 2e5)]), Fase("2", 5, instalar=[Apoyo("P2", 4.5, 2e5)]), Fase("3", 8)]


def test_rotura_del_fondo():
    """5,14 su / (γ h + q), y solo si el pie queda en terreno sin drenaje"""
    r = calcula(14, PUNTALES, [arcilla(60)]).fases[-1]
    assert np.isclose(r.fondo, (np.pi + 2) * 60 / (18 * 8 + 10), rtol=1e-9)
    assert not any("fondo" in a for a in r.avisos)
    r = calcula(14, PUNTALES, [arcilla(42)]).fases[-1]
    assert r.fondo < 1.5 and any("rotura del fondo" in a for a in r.avisos)
    assert calcula(14, PUNTALES, [arcilla(42), arena(nombre="grava", techo=12, phi=38)]).fases[-1].fondo is None


def test_clava_justa():
    """En voladizo, el cambio está en 1,2 veces la clava de equilibrio límite"""
    h, limite = 4.0, voladizo_limite(4.0) - 4.0
    justa = lambda k: pt.clava_justa(Calculo(Pantalla(h + k * limite, EI), [arena()], [Fase("1", h)]))
    assert justa(1.18) and not justa(1.22)


def test_aviso_de_pasivo():
    """Avisa cerca del empotramiento límite, pero no si el empuje es casi el de reposo"""
    avisa = lambda r: any("del pasivo" in a for a in r.avisos)
    f = [Fase("1", 1, instalar=[Apoyo("P", 0.5, 1e5)]), Fase("2", 4)]
    assert avisa(calcula(5.8, f).fases[-1]) and not avisa(calcula(8, f).fases[-1])
    r = calcula(14, [Fase("1", 0.5)], [arcilla(20)]).fases[0]
    assert r.pasivo_movilizado > 2 / 3 and not avisa(r)


# --- datos no válidos ---------------------------------------------------------------------

@pytest.mark.parametrize("fases", [
    [],
    [Fase("a", 12)],
    [Fase("a", 4), Fase("b", 3)],
    [Fase("a", 2, instalar=[Apoyo("P", 3, 1e5)])],
    [Fase("a", 2, retirar=["P"])],
    [Fase("a", 2, instalar=[Apoyo("P", 1, 1e5)]), Fase("b", 3, instalar=[Apoyo("P", 2, 1e5)])],
    [Fase("a", 2, sobrecarga=-5)],
])
def test_fases_no_validas(fases):
    with pytest.raises(ValueError):
        calcula(10, fases)


def test_estratos_no_validos():
    for kw in (dict(gamma=0), dict(kh=0), dict(phi=60), dict(delta_p=35), dict(drenado=False)):
        with pytest.raises(ValueError):
            arena(**kw)
    with pytest.raises(ValueError):
        calcula(10, [Fase("a", 2)], [arena(techo=1)])
