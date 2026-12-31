# -*- coding: utf-8 -*-
"""Pruebas de movimientos.py frente a soluciones cerradas."""

import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import movimientos as mv
from pantallas import Apoyo, Calculo, Estrato, Fase, Pantalla

EI = 30e6 * 0.6**3 / 12


def suelo(nombre="s", techo=0, **kw):
    return Estrato(**{**dict(nombre=nombre, techo=techo, gamma=18, gamma_sat=20, phi=32, c=0, kh=30e3), **kw})


def caso(H, fases, estratos=None, **kw):
    c = Calculo(Pantalla(H, EI), estratos or [suelo()], fases, **kw)
    return c, c.calcular()


# --- asientos --------------------------------------------------------------------

def test_perfiles():
    He = 10
    assert np.allclose(mv.perfil_asiento([0, 5, 20, 40, 60], He, "concavo"), [0.5, 1, 0.1, 0, 0])
    assert np.allclose(mv.perfil_asiento([0, 20, 40, 60], He, "voladizo"), [1, 0.1, 0, 0])
    # Tramo del perfil en voladizo, recto en la raíz de la distancia
    assert np.isclose(mv.perfil_asiento(5, He, "voladizo"), 1 - 0.9 * 0.5)
    with pytest.raises(ValueError):
        mv.perfil_asiento(1, He, "otra")


def test_asientos_y_forma():
    fases = [Fase("1", 1, instalar=[Apoyo("P", 0.5, 1e6)]), Fase("2", 7)]
    _, r = caso(14, fases)
    a = mv.asientos_trasdos(r, relacion=0.8)
    assert a.formas == {"1": "voladizo", "2": "concavo"}
    assert np.isclose(a.envolvente.max(), 0.8 * r.envolvente("u")[1].max())
    assert np.isclose(a.x[a.fases["2"].argmax()], 3.5, atol=0.05)
    _, r = caso(12, [Fase("v", 4)])
    a = mv.asientos_trasdos(r)
    assert a.formas["v"] == "voladizo" and a.envolvente.argmax() == 0
    with pytest.raises(ValueError):
        mv.asientos_trasdos(r, relacion=0)


def test_edificio():
    x = np.linspace(0, 40, 401)
    a = mv.Asientos(x, {"a": 0.02 - 0.0005 * x, "b": 0 * x}, {}, 0.02 - 0.0005 * x)
    assert np.allclose(a.edificio(4, 14), (0.018, 0.013, 0.0005))
    with pytest.raises(ValueError):
        a.edificio(5, 5)


# --- levantamiento ------------------------------------------------------------------

def test_influencia():
    assert np.isclose(mv.influencia_esquina(1, 1, 1), 0.1752, atol=1e-4)      # tabla de Fadum
    assert np.isclose(mv.influencia_esquina(1, 2, 1), 0.1999, atol=1e-4)
    assert np.isclose(mv.influencia_esquina(5, 5, 1e-6), 0.25)
    # Banda: q/pi (alfa + sen alfa) bajo el centro
    alfa = 2 * np.arctan(6 / 5)
    assert np.isclose(4 * mv.influencia_esquina(6, 1e5, 5), (alfa + np.sin(alfa)) / np.pi)


def test_levantamiento_unidimensional():
    """Excavación mucho más ancha que la capa: h = descarga · espesor / E"""
    est = [suelo("a"), suelo("b", 10)]
    c, _ = caso(12, [Fase("f", 3)], est, agua_inicial=1)
    l = mv.levantamiento_fondo(c, 5000, {"a": 40e3, "b": 80e3}, base=16)
    q = 18 * 1 + 20 * 2
    assert np.isclose(l.fases["f"][20], q * (7 / 40e3 + 6 / 80e3), rtol=1e-3)
    assert np.isclose(l.fases["f"][0], l.fases["f"][20] / 2, rtol=1e-3)       # borde: la mitad
    assert l.profundidad["f"] == pytest.approx(16)


def test_levantamiento_crece_con_la_excavacion_y_descuenta_el_agua():
    fases = [Fase("1", 2), Fase("2", 4), Fase("3", 4, agua_excavacion=2)]
    c, _ = caso(16, fases, agua_inicial=2)
    l = mv.levantamiento_fondo(c, 20, {"s": 50e3}, base=30)
    a, b, d = (l.fases[n].max() for n in "123")
    assert 0 < a < b and np.isclose(d / b, (76 - 9.81 * 2) / 76)
    assert np.allclose(l.fases["2"], l.fases["2"][::-1])
    corto = mv.levantamiento_fondo(c, 20, {"s": 50e3}, largo=20, base=30)
    assert corto.fases["2"].max() < b
    # Sin base rígida se corta donde la descarga baja al 20 % de la tensión efectiva
    l = mv.levantamiento_fondo(c, 20, {"s": 50e3})
    z = l.profundidad["2"]
    ds = 4 * 76 * mv.influencia_esquina(10, 2e5, z)
    assert np.isclose(ds, 0.2 * (36 + (20 - 9.81) * (z - 2)), rtol=0.02)


# --- vertical --------------------------------------------------------------------------

def test_barra_elastica():
    """Pilote elástico en medio elástico, con punta elástica: solución cerrada"""
    H, A, E, kz, kb, P = 15.0, 0.6, 30e6, 5e3, 4e4, 500.0
    c, r = caso(H, [Fase("f", 0)], dz=0.05)
    v = mv.movimiento_vertical(c, r, A, E, {"s": (kz, 1e6)}, (kb, 1e6), {"f": P}, gamma=0)[0]
    mu = np.sqrt(2 * kz / (E * A))
    om = kb * A / (E * A * mu)
    rigidez = E * A * mu * (om + np.tanh(mu * H)) / (1 + om * np.tanh(mu * H))
    assert np.isclose(v.w[0], P / rigidez, rtol=1e-3)
    assert np.isclose(v.fuste + v.punta, P)
    assert np.isclose(v.N[0], P) and np.isclose(v.N[-1], v.punta)
    assert np.isclose(v.punta, kb * A * v.w[-1])


def test_hundimiento():
    """Resistencia: dos caras de fuste más la punta"""
    H, A = 10.0, 0.5
    c, r = caso(H, [Fase("f", 0)])
    Q = 2 * 30 * H + 1000 * A
    args = (c, r, A, 30e6, {"s": (1e4, 30)}, (5e4, 1000))
    v = mv.movimiento_vertical(*args, {"f": 0.99 * Q}, gamma=0)[0]
    assert np.isclose(v.utilizacion, 0.99) and np.isclose(v.fuste, 600, rtol=1e-3)
    with pytest.raises(ValueError, match="se hunde"):
        mv.movimiento_vertical(*args, {"f": 1.01 * Q}, gamma=0)


def test_excavar_quita_fuste_y_el_anclaje_empuja_hacia_abajo():
    a = Apoyo("A", 1.5, 20e3, pretension=300, inclinacion=30, separacion=2)
    c, r = caso(14, [Fase("1", 2, instalar=[a]), Fase("2", 6)])
    A, peso = 0.6, 25 * 0.6 * 14
    v = mv.movimiento_vertical(c, r, A, 30e6, {"s": (1e4, 25)}, (5e4, 2000))
    assert [x.nombre for x in v] == ["1", "1 + tesado", "2"]
    assert 0 < v[0].w[0] < v[1].w[0] < v[2].w[0]
    assert np.isclose(v[0].fuste + v[0].punta, peso)
    assert np.isclose(v[1].fuste + v[1].punta, peso + 300 / 2 * np.sin(np.radians(30)))
    for x in v:
        assert np.isclose(x.N[-1], x.punta, atol=1e-3)
    assert np.isclose(v[2].utilizacion, (v[2].fuste + v[2].punta) / (25 * (14 + 8) + 2000 * A))


def test_datos_no_validos():
    c, r = caso(10, [Fase("f", 2)])
    ok = dict(area=0.6, E=30e6, fuste={"s": (1e4, 30)}, punta=(5e4, 1000))
    for mal in (dict(area=0), dict(fuste={}), dict(punta=(0, 10)), dict(cargas={"x": 5})):
        with pytest.raises(ValueError):
            mv.movimiento_vertical(c, r, **{**ok, **mal})
    for args in ((0, {"s": 1e4}), (10, {}), (10, {"s": 0})):
        with pytest.raises(ValueError):
            mv.levantamiento_fondo(c, *args)
    with pytest.raises(ValueError):
        mv.levantamiento_fondo(c, 10, {"s": 1e4}, base=1)
