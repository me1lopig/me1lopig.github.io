# -*- coding: utf-8 -*-
"""
Contraste con casos publicados: [1] a [3], resueltos con Rido o por Terrasol con el mismo método,
coeficientes de reacción; [4], a mano por equilibrio límite.

[1] Sanhueza, C. (2008). Tesis doctoral, UPM. Capítulo 3, tablas 3.1 a 3.7.
    https://oa.upm.es/1167/1/CAROLA_XIMENA_SANHUEZA_PLAZA.pdf
[2] Cuira, F. y Simon, B. (2014). Le modèle Kranz. JNGG2014, figura 5 y tabla 1.
    https://www.cfmr-roches.org/sites/default/files/jngg/175.pdf
[3] Cálculo retrospectivo del coeficiente de balasto horizontal en pantallas del Metro
    de Sevilla (2015). Informes de la Construcción 67 (538), e084.
    https://informesdelaconstruccion.revistas.csic.es/index.php/informesdelaconstruccion/article/download/4224/4878
[4] Navarro Carrasco, S. (2022). Colección de ejercicios de Geotecnia y cimentaciones. UPCT.
    https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5
"""

import sys
from pathlib import Path

import numpy as np
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from pantallas import SECO, Apoyo, Calculo, Estrato, Fase, Pantalla


def giro(f):
    return 1000 * np.abs(np.gradient(f.u, f.z)).max()


@pytest.mark.parametrize("empotramiento, u, M, theta, pasivo", [(5.2, 74.33, 327.08, 8.277, 0.64),
                                                                (6.0, 22.09, 326.77, 2.571, 0.47)])
def test_upm_voladizo(empotramiento, u, M, theta, pasivo):
    """[1] Voladizo de 5 m en arena, frente a Rido"""
    s = Estrato("suelo", 0, 21, 21, 30, 0, 50e3, k0=0.5)
    f = Calculo(Pantalla(5 + empotramiento, 1.28e6), [s], [Fase("5 m", 5)], dz=0.05).calcular().fases[0]
    assert np.isclose(1000 * f.u[0], u, rtol=0.04)
    assert np.isclose(-f.M.min(), M, rtol=0.01)
    assert np.isclose(giro(f), theta, rtol=0.04)
    assert np.isclose(f.pasivo_movilizado, pasivo, atol=0.01)


def test_upm_un_apoyo():
    """[1] Excavación de 5 m con un apoyo a 0,5 m, frente a Rido"""
    s = Estrato("suelo", 0, 20, 20, 35, 0, 150e3, k0=0.426)
    fases = [Fase("1 m", 1, instalar=[Apoyo("P", 0.5, 4.8e6)]), Fase("5 m", 5)]
    f = Calculo(Pantalla(7.1, 1.28e6), [s], fases, dz=0.05).calcular().fases[-1]
    i = f.M.argmax()
    assert np.isclose(f.M[i], 68.63, rtol=0.01) and np.isclose(f.z[i], 3.5, atol=0.2)
    assert np.isclose(1000 * f.u.max(), 0.396, rtol=0.02) and np.isclose(f.z[f.u.argmax()], 4.5, atol=0.2)
    assert np.isclose(f.V_inf.max(), 35.11, rtol=0.01) and np.isclose(-f.V.min(), 36.77, rtol=0.02)
    assert np.isclose(giro(f), 0.142, rtol=0.02)
    assert np.isclose(f.pasivo_movilizado, 0.62, atol=0.01)
    assert np.isclose(f.apoyos["P"], 35.79, rtol=0.06)


@pytest.mark.parametrize("L, EI, k, agua, u, M, T", [(10, 1e5, 6.5e3, SECO, 21, 176, 97),
                                                     (13, 4e5, 1e4, 3.0, 22, 440, 175)])
def test_kranz_con_tirante(L, EI, k, agua, u, M, T):
    """
    [2] Pantalla de 8 m con un tirante, sin y con agua, frente a Terrasol. Ka y Kp de
    Kérisel y Absi para phi = 32 y delta = 2/3 phi, en horizontal e interpolados entre
    30 y 35 grados. La excavación previa al tirante, 2,5 m, no se publica.
    """
    s = Estrato("arena", 0, 20, 20, 32, 0, 40e3, ka=0.259, kp=5.8)
    fases = [Fase("2,5 m", 2.5, instalar=[Apoyo("T", 2, k, inclinacion=20)]), Fase("8 m", 8)]
    f = Calculo(Pantalla(L, EI), [s], fases, agua_inicial=agua).calcular().fases[-1]
    assert np.isclose(1000 * f.u.max(), u, rtol=0.05)
    assert np.isclose(f.M.max(), M, rtol=0.02)
    assert np.isclose(f.axiles["T"], T, rtol=0.03)


def sevilla(nombre, techo, gamma, c, phi, kh):
    # delta = phi/3, agua a 5 m y E = 30 GPa son hipótesis: el artículo no los publica
    return Estrato(nombre, techo, gamma, gamma, phi, c, kh, delta_a=phi / 3, delta_p=phi / 3)


def test_metro_de_sevilla_blas_infante():
    """[3] Rampa en voladizo en seis fases: movimiento en cabeza y a la cota del fondo, frente a Rido"""
    est = [sevilla("relleno", 0, 19, 10, 25, 22e3), sevilla("arena", 3, 21, 5, 34, 40e3), sevilla("grava", 17, 21, 0, 37, 46e3)]
    exc = [3.5, 4.2, 4.9, 5.6, 6.3, 7.0]
    r = Calculo(Pantalla.continua(20, 0.8, 30e6), est, [Fase(str(h), h) for h in exc], agua_inicial=5).calcular()
    cabeza = [1000 * f.u[0] for f in r.fases]
    fondo = [1000 * np.interp(h, f.z, f.u) for h, f in zip(exc, r.fases)]
    assert np.allclose(cabeza, [1.0, 1.3, 2.3, 4.6, 9.0, 16.9], rtol=0.03, atol=0.1)
    assert np.allclose(fondo, [0.6, 0.7, 1.1, 1.8, 3.2, 5.5], rtol=0.03, atol=0.1)


@pytest.mark.parametrize("L, h, u, estratos", [
    (33, 1.5, 0.3, [("relleno", 0, 19, 10, 25, 22e3), ("arena", 2, 21, 5, 34, 40e3), ("grava", 15, 21, 0, 37, 46e3), ("marga", 23, 20, 40, 28, 35e3)]),
    (32, 2.0, 0.5, [("relleno", 0, 19, 10, 25, 22e3), ("arcilla", 1, 20, 15, 28, 28e3), ("grava", 10, 21, 0, 37, 46e3), ("marga", 19.5, 20, 40, 28, 35e3)])])
def test_metro_de_sevilla_primera_fase(L, h, u, estratos):
    """[3] Plaza de Cuba y San Bernardo, solo la fase en voladizo: no se publican los puntales"""
    r = Calculo(Pantalla.continua(L, 1.0, 30e6), [sevilla(*e) for e in estratos], [Fase("1", h)], agua_inicial=5).calcular()
    assert np.isclose(1000 * r.fases[0].u.max(), u, atol=0.05)


def upct(H, clava, phi, gamma, gamma_sat, c=0, q=0, agua=SECO, agua_exc=None, z=None, k=2e4, kh=4e4, EI=5.4e5):
    """[4] Rankine con el pasivo al 60 %. EI, kh y la rigidez del anclaje son hipótesis: el libro no los usa"""
    ka = np.tan(np.radians(45 - phi / 2))**2
    s = Estrato("suelo", 0, gamma, gamma_sat, phi, c, kh, ka=ka, kp=0.6 / ka)
    fases = [Fase("previa", z + 0.2, sobrecarga=q, instalar=[Apoyo("A", z, k)])] if z else []
    fases.append(Fase("final", H, sobrecarga=q, agua_excavacion=agua_exc))
    return Calculo(Pantalla(H + clava, EI), [s], fases, agua_inicial=agua, dz=0.05).calcular().fases[-1]


@pytest.mark.parametrize("kh, EI", [(1e4, 1e5), (4e4, 5.4e5), (2e5, 1.28e6)])
def test_upct_23a_voladizo(kh, EI):
    """[4] El enunciado dice phi = 30, pero la solución usa 25. El flector no depende de las rigideces"""
    f = upct(4, 9, 25, 18, 18, kh=kh, EI=EI)
    i = f.M.argmin()
    assert np.isclose(-f.M[i], 343.87, rtol=0.002) and np.isclose(f.z[i], 8.40, atol=0.06)


def test_upct_23b_anclada_base_libre():
    f = upct(4, 3.30, 25, 18, 18, z=1)
    assert np.isclose(f.M.max(), 73.02, rtol=0.005) and np.isclose(f.apoyos["A"], 49.89, rtol=0.005)
    assert np.isclose(f.z[f.M.argmax()], 3.70, atol=0.06)
    with pytest.raises(ValueError, match="no hay equilibrio"):
        upct(4, 3.25, 25, 18, 18, z=1)


def test_upct_24_la_clava_publicada_no_basta():
    """[4] 7,20 m no cumple la ecuación del libro, cuya solución es 11,76 m; el mínimo con la inversión bajo el giro es 12,20 m"""
    t = 11.761
    assert np.isclose((5 / 9 + 5 / 3) * (3.3 + t)**3, (0.6 * 5 + 5 / 3) * t**3, rtol=1e-3)
    with pytest.raises(ValueError, match="no hay equilibrio"):
        upct(3.3, 8.65, 30, 20, 20, agua=0, agua_exc=3.3)
    assert upct(3.3, 12.3, 30, 20, 20, agua=0, agua_exc=3.3).pasivo_movilizado > 0.75


def test_upct_25_cohesion():
    """[4] El libro da 461,8 con triángulos simplificados. Aquí, estática con las leyes de Rankine completas"""
    H, ka, c = 6.0, np.tan(np.radians(29))**2, 5
    kp, z = 0.6 / ka, np.linspace(0, 12, 120001)
    p = np.maximum(19 * ka * z - 2 * c * ka**0.5, 0) - np.where(z > H, 19 * kp * (z - H) + 2 * c * kp**0.5, 0)
    M = np.cumsum(np.cumsum(p)) * z[1]**2
    assert np.isclose(-upct(H, 7.75, 32, 19, 19, c=c).M.min(), M.max(), rtol=0.002)


def test_upct_26_anclada_con_agua():
    """[4] Peso saturado 21,96 para tener el sumergido del libro, que toma 10 kN/m3 para el agua"""
    datos = dict(phi=30, gamma=19.65, gamma_sat=21.96, q=10, agua=7.5, agua_exc=7.5, z=1.5)
    assert np.isclose(upct(7.5, 6.5, **datos).apoyos["A"], 176.29, rtol=0.005)
    with pytest.raises(ValueError, match="no hay equilibrio"):
        upct(7.5, 6.35, **datos)


@pytest.mark.parametrize("k, M, T", [(2e4, 63.1, 46.1), (1e4, 56.7, 43.6)])
def test_upct_23c_pie_empotrado_no_coincide(k, M, T):
    """[4] El libro da 52,49 y 41,81 con el punto de momento nulo fijo. Se guardan los valores del motor que cita el README"""
    f = upct(4, 6, 25, 18, 18, z=1, k=k)
    assert np.isclose(f.M.max(), M, atol=0.1) and np.isclose(f.apoyos["A"], T, atol=0.1)
