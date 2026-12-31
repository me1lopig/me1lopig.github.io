# -*- coding: utf-8 -*-
"""
Movimientos del terreno y movimiento vertical de la pantalla.

Tres cálculos independientes, a partir de los resultados de pantallas.py:

    asientos_trasdos       empírico: Hsieh y Ou (1998)
    levantamiento_fondo    elástico: descarga de Boussinesq y módulo por estrato
    movimiento_vertical    barra sobre muelles elastoplásticos de fuste y punta

No están acoplados entre sí ni con el cálculo de esfuerzos. Son estimaciones para
una primera valoración, bastante menos fiables que los esfuerzos.

Unidades: kN y m, por metro de pantalla.

Referencias
-----------
Hsieh, P.G. y Ou, C.Y. (1998). Shape of ground surface settlement profiles caused
by excavation. Canadian Geotechnical Journal 35, 1004-1017.
"""

from dataclasses import dataclass
from math import pi, radians, sqrt, tan
from typing import Dict, List, Optional, Tuple

import numpy as np

from pantallas import GAMMA_W, Calculo, Resultados, newton


# ---------------------------------------------------------------------------
# Asientos en el trasdós
# ---------------------------------------------------------------------------

def perfil_asiento(d, He, forma):
    """
    Asiento / asiento máximo a la distancia d de la pantalla (Hsieh y Ou, 1998).

    'voladizo' (spandrel): máximo junto a la pantalla.
    'concavo': 0,5 en la pantalla, máximo a 0,5 He.
    En los dos casos queda un 10 % a 2 He y se anula a 4 He.
    """
    r = np.asarray(d, float) / He
    if forma == "concavo":
        return np.interp(r, [0, 0.5, 2, 4], [0.5, 1, 0.1, 0])
    if forma == "voladizo":
        return np.interp(np.sqrt(r), [0, sqrt(2), 2], [1, 0.1, 0])
    raise ValueError("La forma debe ser 'auto', 'concavo' o 'voladizo'")


@dataclass
class Asientos:
    """
    x             distancia a la pantalla (m)
    fases         asiento de cada fase (m), positivo hacia abajo
    formas        perfil usado en cada fase
    envolvente    máximo de todas las fases
    """
    x: np.ndarray
    fases: Dict[str, np.ndarray]
    formas: Dict[str, str]
    envolvente: np.ndarray

    def edificio(self, x1: float, x2: float) -> Tuple[float, float, float]:
        """Asiento en x1 y x2 (m) y distorsión angular entre ambos, la peor de todas las fases"""
        if not 0 <= x1 < x2:
            raise ValueError("Debe cumplirse 0 <= x1 < x2")
        s1, s2 = np.interp([x1, x2], self.x, self.envolvente)
        peor = max(abs(np.subtract(*np.interp([x1, x2], self.x, s))) for s in self.fases.values())
        return float(s1), float(s2), float(peor / (x2 - x1))


def asientos_trasdos(res: Resultados, relacion: float = 1.0, forma: str = "auto") -> Asientos:
    """
    Asientos del terreno tras la pantalla.

    relacion : asiento máximo / movimiento horizontal máximo. Lo habitual es entre
        0,5 y 1,0; por defecto, el valor alto.
    forma : 'auto', 'concavo' o 'voladizo'. En 'auto' se comparan áreas de la
        deformada: Ac es la mayor de las fases sin apoyos y As lo que la supera;
        el perfil es cóncavo si As >= 1,6 Ac.

    No incluye los asientos por ejecutar la pantalla, por rebajar el nivel freático
    ni por vibraciones, que pueden ser mayores.
    """
    if not relacion > 0:
        raise ValueError("La relación debe ser positiva")
    x = np.linspace(0, 4 * max(res.fases[-1].excavacion, 1e-3), 401)
    fases, formas, Ac = {}, {}, 0.0
    for f in res.fases:
        u = np.maximum(f.u, 0)
        area = float(np.sum((u[1:] + u[:-1]) / 2 * np.diff(f.z)))
        if not f.apoyos:
            Ac = max(Ac, area)
        tipo = forma
        if forma == "auto":
            tipo = "concavo" if f.apoyos and area - Ac >= 1.6 * Ac else "voladizo"
        formas[f.nombre] = tipo
        s = np.zeros_like(x)
        if f.excavacion > 0:
            s = relacion * u.max() * perfil_asiento(x, f.excavacion, tipo)
        fases[f.nombre] = s
    return Asientos(x, fases, formas, np.max(list(fases.values()), axis=0))


# ---------------------------------------------------------------------------
# Levantamiento del fondo
# ---------------------------------------------------------------------------

def influencia_esquina(b, l, z):
    """
    Tensión vertical / carga bajo la esquina de un rectángulo b x l cargado
    uniformemente, a la profundidad z > 0 (Boussinesq).
    """
    r1, r2 = l**2 + z**2, b**2 + z**2
    r3 = np.sqrt(l**2 + b**2 + z**2)
    return (np.arctan2(l * b, z * r3) + l * b * z / r3 * (1 / r1 + 1 / r2)) / (2 * pi)


@dataclass
class Levantamiento:
    """
    x             posición en el ancho de la excavación, desde la pantalla (m)
    fases         levantamiento de cada fase (m), positivo hacia arriba, medido desde
                  el inicio de la obra
    profundidad   cota hasta la que se integra en cada fase (m)
    """
    x: np.ndarray
    fases: Dict[str, np.ndarray]
    profundidad: Dict[str, float]


def levantamiento_fondo(calc: Calculo, ancho: float, modulos: Dict[str, float],
                        largo: Optional[float] = None, base: Optional[float] = None) -> Levantamiento:
    """
    Levantamiento elástico del fondo por la descarga de la excavación.

    ancho, largo : planta de la excavación (m); sin largo, es una zanja indefinida
    modulos : módulo edométrico de DESCARGA de cada estrato, {nombre: kPa}
    base : cota de un sustrato rígido. Sin ella se integra hasta donde la descarga
        baja al 20 % de la tensión vertical efectiva inicial

    Usa la descarga total, sin descontar la variación de la presión de agua, y no
    cuenta con que la pantalla sujete el terreno: es una estimación alta. No
    comprueba la rotura del fondo.
    """
    if not (ancho > 0 and (largo is None or largo > 0)):
        raise ValueError("Las dimensiones de la excavación deben ser positivas")
    E = _por_estrato(calc, modulos, "modulos")
    if np.any(E <= 0):
        raise ValueError("Los módulos deben ser positivos")
    L2 = 1e4 * ancho if largo is None else largo / 2
    x = np.linspace(0, ancho, 41)
    techos = np.array([e.techo for e in calc.estratos])
    zw0 = calc.agua_inicial
    fases, prof = {}, {}
    for f in calc.fases:
        h = f.excavacion
        if h == 0:
            fases[f.nombre], prof[f.nombre] = np.zeros_like(x), 0.0
            continue
        q = float(calc.tension_total(0, zw0, 0, [h])[0])
        q -= GAMMA_W * max(h - calc.nivel_agua_excavacion(f), 0)  # agua que queda en la excavación
        fin = h + 10 * ancho if base is None else base
        if fin <= h:
            raise ValueError(f"Fase '{f.nombre}': la base rígida queda por encima del fondo")
        # Puntos medios, más juntos cerca del fondo y cortados en los cambios de estrato
        cortes = h + (fin - h) * np.linspace(0, 1, 1501)**2
        cortes = np.unique(np.r_[cortes, techos[(techos > h) & (techos < fin)]])
        z, dz = (cortes[1:] + cortes[:-1]) / 2, np.diff(cortes)

        def descarga(x, z):
            return 2 * q * (influencia_esquina(x, L2, z) + influencia_esquina(ancho - x, L2, z))

        if base is None:
            efectiva = calc.tension_total(0, zw0, 0, z) - GAMMA_W * np.maximum(z - zw0, 0)
            pequena = descarga(ancho / 2, z) < 0.2 * efectiva
            n = int(pequena.argmax()) if pequena.any() else len(z)
            z, dz = z[:n], dz[:n]
        capa = np.searchsorted(techos, z, side="right") - 1
        fases[f.nombre] = (descarga(x[:, None], z) / E[capa]) @ dz
        prof[f.nombre] = float(z[-1] + dz[-1] / 2) if len(z) else h
    return Levantamiento(x, fases, prof)


# ---------------------------------------------------------------------------
# Movimiento vertical de la pantalla
# ---------------------------------------------------------------------------

@dataclass
class Vertical:
    """
    z, w, N       profundidad (m), movimiento (m, positivo hacia abajo) y axil
                  (kN/m, compresión positiva)
    fuste, punta  carga que toma cada uno (kN/m)
    utilizacion   carga vertical / resistencia de fuste más punta
    """
    nombre: str
    z: np.ndarray
    w: np.ndarray
    N: np.ndarray
    fuste: float
    punta: float
    utilizacion: float


def movimiento_vertical(calc: Calculo, res: Resultados, area: float, E: float,
                        fuste: Dict[str, Tuple[float, float]], punta: Tuple[float, float],
                        cargas: Optional[Dict[str, float]] = None, gamma: float = 25.0) -> List[Vertical]:
    """
    Movimiento vertical por el peso, la componente vertical de los anclajes y las
    cargas en cabeza. Al excavar se pierde el fuste de esa cara.

    area : sección de la pantalla (m2 por metro): el canto, en un muro continuo
    E : módulo de la pantalla (kPa)
    fuste : {estrato: (rigidez en kN/m3, resistencia unitaria en kPa)}, por cara
    punta : (rigidez en kN/m3, resistencia unitaria en kPa)
    cargas : {fase: carga en cabeza en kN/m}; se mantiene hasta que otra fase la cambie
    gamma : peso específico de la pantalla (kN/m3)

    El cero es la situación con la pantalla hecha y sin excavar. No incluye el
    rozamiento negativo del trasdós ni el arrastre por el levantamiento del fondo.
    """
    kz, tau = _por_estrato(calc, fuste, "fuste").T
    if not (area > 0 and E > 0 and gamma >= 0):
        raise ValueError("area y E deben ser positivos, y gamma no negativo")
    if np.any(kz <= 0) or np.any(tau < 0) or punta[0] <= 0 or punta[1] < 0:
        raise ValueError("Las rigideces deben ser positivas y las resistencias no negativas")
    cargas = dict(cargas or {})
    sobran = set(cargas) - {f.nombre for f in res.fases}
    if sobran:
        raise ValueError(f"No existe la fase {sorted(sobran)}")

    z, n, L = calc.z, len(calc.z), np.diff(calc.z)
    kz, tau, wg = kz[calc._capa], tau[calc._capa], calc.wg
    K, B = np.zeros((n, n)), np.zeros((len(calc.zg), n))
    peso = np.zeros(n)
    for i in range(n - 1):
        K[i:i + 2, i:i + 2] += E * area / L[i] * np.array([[1, -1], [-1, 1]])
        for g in (2 * i, 2 * i + 1):
            s = (calc.zg[g] - z[i]) / L[i]
            B[g, i:i + 2] = 1 - s, s
        peso[i:i + 2] += gamma * area * L[i] / 2
    inclinacion = {a.nombre: a.inclinacion for f in calc.fases for a in f.instalar}
    nudo = {a.nombre: int(np.abs(z - a.z).argmin()) for f in calc.fases for a in f.instalar}

    w = np.zeros(n)
    t = np.zeros((2, len(calc.zg)))           # fuste en trasdós y excavación
    qp, P, salida = 0.0, 0.0, []
    # El primer paso, sin nombre, da el estado antes de excavar
    pasos = [(None, 0.0, {})] + [(f.nombre, f.excavacion, f.apoyos) for f in res.fases]
    for nombre, exc, apoyos in pasos:
        P = cargas.get(nombre, P)
        ext = peso.copy()
        ext[0] += P
        for a, T in apoyos.items():
            ext[nudo[a]] += T * tan(radians(inclinacion[a]))
        limite = np.array([tau, np.where(calc.zg > exc, tau, 0)])
        contacto = np.array([np.ones_like(tau), calc.zg > exc])

        def resistencia(v):
            dw = v - w
            tr = t + kz * (B @ dw) * contacto
            q = qp + punta[0] * dw[-1]
            elastico = (np.abs(tr) < limite) * contacto
            return (np.clip(tr, -limite, limite), kz * elastico.sum(0),
                    np.clip(q, 0, punta[1]), punta[0] * (0 < q < punta[1]))

        def respuesta(v):
            tr, kt, q, kq = resistencia(v)
            F = ext - B.T @ (wg * tr.sum(0))
            F[-1] -= q * area

            def tangente():
                Kt = (B.T * (wg * (kt + 1e-6 * kz))) @ B
                Kt[-1, -1] += area * (kq + 1e-6 * punta[0])
                return Kt
            return F, tangente

        capacidad = float((wg * limite).sum() + punta[1] * area)
        nuevo, _ = newton(K, respuesta, w, 1e-8 * ext.sum() + 1e-12, lambda v: np.abs(v).max() > z[-1])
        if nuevo is None:
            raise ValueError(f"Fase '{nombre or 'inicial'}': la pantalla se hunde. La carga vertical "
                             f"({ext.sum():.0f} kN/m) supera la resistencia ({capacidad:.0f} kN/m)")
        t, _, qp, _ = resistencia(nuevo)
        w = nuevo
        if nombre is None:
            w0 = w
            continue
        # Axil por equilibrio desde la cabeza, justo debajo de cada nudo
        N, puntual = np.zeros(n), ext - peso
        for i in range(n):
            if i:
                g = slice(2 * i - 2, 2 * i)
                N[i] = N[i - 1] + gamma * area * L[i - 1] - (wg[g] * t[:, g]).sum()
            N[i] += puntual[i]
        salida.append(Vertical(nombre, z, w - w0, N, float((wg * t).sum()), float(qp * area),
                               float(ext.sum() / capacidad)))
    return salida


def _por_estrato(calc, datos, nombre):
    faltan = [e.nombre for e in calc.estratos if e.nombre not in datos]
    if faltan:
        raise ValueError(f"Faltan datos en '{nombre}' para: {', '.join(faltan)}")
    return np.array([datos[e.nombre] for e in calc.estratos], float)
