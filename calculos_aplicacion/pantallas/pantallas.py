# -*- coding: utf-8 -*-
"""
Motor de cálculo de esfuerzos en pantallas de contención, por fases.

La pantalla es una viga (elementos finitos de Bernoulli) entre dos terrenos. Cada
terreno es un lecho de muelles elastoplásticos: el empuje varía con el movimiento
según el balasto kh, siempre entre el activo y el pasivo. Cada fase parte de los
empujes y movimientos de la anterior.

Unidades: kN y m. Todo se refiere a 1 m de pantalla. Valores característicos: el
motor no aplica coeficientes de seguridad.

Convenio de signos
------------------
z    profundidad desde la cabeza de la pantalla, positiva hacia abajo. El terreno
     del trasdós está a z = 0.
u    movimiento horizontal, positivo hacia la excavación.
M    positivo si tracciona la cara de la excavación (intradós).
V    dM/dz.
T    carga de un apoyo, positiva si empuja la pantalla contra el terreno
     (puntal comprimido o anclaje traccionado).
"""

from dataclasses import dataclass, field, replace
from math import cos, floor, pi, radians, sin, sqrt
from typing import Dict, List, Optional, Sequence

import numpy as np

GAMMA_W = 9.81
SECO = float("inf")  # nivel freático inexistente
MARGEN = 1.5  # por debajo de este coeficiente se avisa: pasivo, fondo y sifonamiento


# ---------------------------------------------------------------------------
# Datos
# ---------------------------------------------------------------------------

def ka_coulomb(phi: float, delta: float = 0.0) -> float:
    """Coeficiente de empuje activo, componente horizontal. Ángulos en grados."""
    f, d = radians(phi), radians(delta)
    return cos(f)**2 / (1 + sqrt(sin(f + d) * sin(f) / cos(d)))**2


def kp_coulomb(phi: float, delta: float = 0.0) -> float:
    """Coeficiente de empuje pasivo, componente horizontal. Ángulos en grados."""
    f, d = radians(phi), radians(delta)
    return cos(f)**2 / (1 - sqrt(sin(f + d) * sin(f) / cos(d)))**2


@dataclass
class Estrato:
    """
    Estrato horizontal, desde z = techo hasta el techo del siguiente.

    gamma, gamma_sat   pesos específicos aparente y saturado (kN/m3)
    phi, c             rozamiento (grados) y cohesión (kPa)
    kh                 módulo de balasto horizontal (kN/m3)
    delta_a, delta_p   rozamiento tierras-muro en activo y pasivo (grados)
    k0                 empuje al reposo; por defecto 1 - sen(phi), o 1 sin drenaje
    ka, kp             si se dan, sustituyen a los de Coulomb (componente horizontal)
    k_min              empuje mínimo, como fracción de la tensión vertical
    drenado            False: tensiones totales, con phi = 0 y c = cu. El agua no se
                       suma aparte en ese estrato, y k0 se aplica a la tensión total
    """
    nombre: str
    techo: float
    gamma: float
    gamma_sat: float
    phi: float
    c: float
    kh: float
    delta_a: float = 0.0
    delta_p: float = 0.0
    k0: Optional[float] = None
    ka: Optional[float] = None
    kp: Optional[float] = None
    k_min: float = 0.0
    drenado: bool = True

    def __post_init__(self):
        n = f"Estrato '{self.nombre}'"
        if not (0 < self.gamma <= self.gamma_sat):
            raise ValueError(f"{n}: debe cumplirse 0 < gamma <= gamma_sat")
        if not (0 <= self.phi < 50 and self.c >= 0 and self.kh > 0 and self.k_min >= 0):
            raise ValueError(f"{n}: phi entre 0 y 50 grados, c y k_min no negativos y kh positivo")
        if not (0 <= self.delta_a <= self.phi and 0 <= self.delta_p <= self.phi):
            raise ValueError(f"{n}: delta_a y delta_p deben estar entre 0 y phi")
        if not self.drenado and self.phi != 0:
            raise ValueError(f"{n}: sin drenaje se calcula con phi = 0 y c = cu")
        if self.k0 is None:
            self.k0 = 1 - sin(radians(self.phi)) if self.drenado else 1.0
        if self.ka is None:
            self.ka = ka_coulomb(self.phi, self.delta_a)
        if self.kp is None:
            self.kp = kp_coulomb(self.phi, self.delta_p)
        if not 0 < self.ka <= self.kp:
            raise ValueError(f"{n}: debe cumplirse 0 < ka <= kp")


@dataclass
class Pantalla:
    """Pantalla de longitud total (m) y rigidez EI (kNm2 por metro)."""
    longitud: float
    EI: float

    def __post_init__(self):
        if not (self.longitud > 0 and self.EI > 0):
            raise ValueError("La longitud y la rigidez EI deben ser positivas")

    @classmethod
    def continua(cls, longitud: float, canto: float, E: float) -> "Pantalla":
        """Muro pantalla de hormigón. E en kPa."""
        return cls(longitud, E * canto**3 / 12)

    @classmethod
    def pilotes(cls, longitud: float, diametro: float, separacion: float, E: float) -> "Pantalla":
        """Pilotes con separación entre ejes. El terreno se trata como continuo."""
        return cls(longitud, E * pi * diametro**4 / 64 / separacion)


@dataclass(eq=False)
class Apoyo:
    """
    Puntal, anclaje o forjado a la profundidad z.

    k            rigidez axial EA/L de cada unidad (kN/m)
    pretension   carga axial de tesado de cada unidad (kN)
    inclinacion  ángulo con la horizontal (grados)
    separacion   distancia horizontal entre unidades (m)
    bilateral    False: puntal o anclaje, que se descarga si la pantalla se separa.
                 True: forjado unido a la pantalla, trabaja en los dos sentidos
    """
    nombre: str
    z: float
    k: float
    pretension: float = 0.0
    inclinacion: float = 0.0
    separacion: float = 1.0
    bilateral: bool = False

    def __post_init__(self):
        if not (self.k > 0 and self.separacion > 0 and self.pretension >= 0
                and 0 <= self.inclinacion < 90):
            raise ValueError(f"Apoyo '{self.nombre}': datos no válidos")

    @property
    def k_h(self) -> float:
        """Rigidez horizontal por metro de pantalla"""
        return self.k * cos(radians(self.inclinacion))**2 / self.separacion

    @property
    def p_h(self) -> float:
        """Componente horizontal de la pretensión por metro de pantalla"""
        return self.pretension * cos(radians(self.inclinacion)) / self.separacion

    def axial(self, t_h: float) -> float:
        """Carga axial de cada unidad (kN) a partir de la horizontal por metro"""
        return t_h * self.separacion / cos(radians(self.inclinacion))


@dataclass
class Fase:
    """
    Fase constructiva. Orden dentro de la fase: se retiran apoyos y se excava, y
    DESPUÉS se colocan y tesan los apoyos nuevos.

    excavacion       profundidad del fondo de excavación
    agua_trasdos     nivel freático; None = el de la fase anterior
    agua_excavacion  None = el inicial, rebajado al fondo si queda por encima
    sobrecarga       uniforme en el trasdós (kPa); None = la de la fase anterior
    filtracion       True: el agua fluye bajo el pie, con pérdida de carga lineal
                     (terreno homogéneo). False: hidrostática a cada lado
    """
    nombre: str
    excavacion: float
    agua_trasdos: Optional[float] = None
    agua_excavacion: Optional[float] = None
    sobrecarga: Optional[float] = None
    filtracion: bool = False
    instalar: Sequence[Apoyo] = ()
    retirar: Sequence[str] = ()


# ---------------------------------------------------------------------------
# Resultados
# ---------------------------------------------------------------------------

@dataclass
class ResultadoFase:
    """
    z, u, V, M             en los nudos. En un apoyo V salta: vale V justo encima y
                           V_inf justo debajo
    zg                     profundidad de los puntos donde se calculan los empujes
    empuje_trasdos, empuje_excavacion, agua_trasdos, agua_excavacion   (kPa, en zg)
    activo_trasdos, pasivo_excavacion   límites (kPa, en zg)
    apoyos                 carga horizontal por metro de cada apoyo (kN/m)
    axiles                 carga axial de cada unidad (kN)
    pasivo_movilizado      empuje / pasivo disponible bajo la excavación
    fondo                  coeficiente frente a la rotura del fondo; None si el pie no está
                           en un estrato sin drenaje
    sifonamiento           peso del terreno / empuje del flujo que sube; None sin filtración
    """
    nombre: str
    excavacion: float
    z: np.ndarray
    u: np.ndarray
    V: np.ndarray
    V_inf: np.ndarray
    M: np.ndarray
    zg: np.ndarray
    empuje_trasdos: np.ndarray
    empuje_excavacion: np.ndarray
    agua_trasdos: np.ndarray
    agua_excavacion: np.ndarray
    activo_trasdos: np.ndarray
    pasivo_excavacion: np.ndarray
    apoyos: Dict[str, float]
    axiles: Dict[str, float]
    pasivo_movilizado: float
    iteraciones: int
    avisos: List[str] = field(default_factory=list)
    fondo: Optional[float] = None
    sifonamiento: Optional[float] = None


@dataclass
class Resultados:
    fases: List[ResultadoFase]

    @property
    def z(self) -> np.ndarray:
        return self.fases[0].z

    def envolvente(self, magnitud: str):
        """Mínimo y máximo por nudo de 'M', 'V' o 'u' entre todas las fases."""
        if magnitud not in ("M", "V", "u"):
            raise ValueError("La magnitud debe ser 'M', 'V' o 'u'")
        v = [getattr(f, magnitud) for f in self.fases]
        if magnitud == "V":
            v += [f.V_inf for f in self.fases]
        return np.min(v, axis=0), np.max(v, axis=0)

    def carga_maxima_apoyos(self) -> Dict[str, float]:
        """Carga horizontal máxima de cada apoyo (kN/m)"""
        out: Dict[str, float] = {}
        for f in self.fases:
            for n, t in f.apoyos.items():
                out[n] = max(out.get(n, t), t)
        return out


# ---------------------------------------------------------------------------
# Cálculo
# ---------------------------------------------------------------------------

def rigidez_viga(L, EI):
    """Rigidez de un elemento de viga de Bernoulli, con grados de libertad [u1, giro1, u2, giro2]"""
    return EI / L**3 * np.array([[12, 6*L, -12, 6*L],
                                 [6*L, 4*L**2, -6*L, 2*L**2],
                                 [-12, -6*L, 12, -6*L],
                                 [6*L, 2*L**2, -6*L, 4*L**2]])


def newton(K, respuesta, a, tol, diverge):
    """
    Resuelve K a = F(a) con búsqueda lineal. respuesta(a) devuelve F y una función
    que da la rigidez tangente de los muelles. Devuelve (None, it) si no hay solución.
    """
    F, tangente = respuesta(a)
    R = F - K @ a
    for it in range(1, 201):
        d = np.linalg.solve(K + tangente(), R)
        g0, s, lo, hi = R @ d, 1.0, 0.0, 1.0
        for _ in range(40):
            F, tangente = respuesta(a + s * d)
            R = F - K @ (a + s * d)
            g = R @ d
            if g < -0.1 * g0:
                hi = s
            elif s < 1 and g > 0.1 * g0:
                lo = s
            else:
                break
            s = (lo + hi) / 2
        a = a + s * d
        if diverge(a):
            break
        if np.all(np.abs(R) < tol):
            return a, it
    return None, it


def _coma(x):
    """Dos decimales, sin redondear hacia arriba"""
    return f"{floor(x * 100 + 1e-7) / 100:.2f}".replace(".", ",")


class _Lado:
    """Terreno a un lado de la pantalla, en los puntos de Gauss."""

    def __init__(self, calc, sentido):
        self.c, self.sentido = calc, sentido  # +1 si u > 0 comprime este terreno
        self.p = self.sv = self.pa = self.pp = self.agua = None
        self.contacto = None
        self.u0 = np.zeros(len(calc.zg))

    def carga(self, nivel, zw, q, extra_agua):
        """
        Agua y límites para un nivel de terreno. extra_agua: presión debida a la
        filtración. Devuelve la nueva tensión vertical y si hay sifonamiento.
        """
        c, z = self.c, self.c.zg
        self.contacto = z > nivel
        total = c.tension_total(nivel, zw, q)
        agua = GAMMA_W * np.maximum(z - zw, 0) + extra_agua
        dren = c.dato("drenado").astype(bool)
        sv = np.where(dren, total - agua, total)
        sifon = bool(np.any(sv[self.contacto] < -1e-6))
        sv = np.where(self.contacto, np.maximum(sv, 0), 0)
        self.agua = np.where(self.contacto & ~dren, 0, agua)
        ka, kp, coh = c.dato("ka"), c.dato("kp"), c.dato("c")
        pa = np.maximum(ka * sv - 2 * coh * np.sqrt(ka), c.dato("k_min") * sv)
        pp = kp * sv + 2 * coh * np.sqrt(kp)
        self.pa = np.where(self.contacto, np.maximum(pa, 0), 0)
        self.pp = np.where(self.contacto, np.maximum(pp, self.pa), 0)
        return sv, sifon

    def empuje(self, u):
        """Empuje y rigidez para el movimiento u (en los puntos de Gauss)"""
        p = self.base + self.sentido * self.c.dato("kh") * (u - self.u0)
        elastico = self.contacto & (p > self.pa) & (p < self.pp)
        return np.clip(p, self.pa, self.pp), np.where(elastico, self.c.dato("kh"), 0.0)

    def nueva_fase(self, nivel, zw, q, extra_agua):
        """El cambio de tensión vertical modifica el empuje con k0"""
        sv, sifon = self.carga(nivel, zw, q, extra_agua)
        self.base = self.p + self.c.dato("k0") * (sv - self.sv)
        self.sv = sv
        return sifon

    def guardar(self, u):
        self.p, _ = self.empuje(u)
        self.base, self.u0 = self.p, u.copy()


class Calculo:
    """
    Cálculo por fases.

    Parameters
    ----------
    pantalla : Pantalla
    estratos : lista de Estrato, el primero con techo = 0
    fases : lista de Fase
    agua_inicial : nivel freático antes de excavar; SECO si no hay
    dz : tamaño máximo de los elementos (m)
    """

    def __init__(self, pantalla: Pantalla, estratos: Sequence[Estrato], fases: Sequence[Fase],
                 agua_inicial: float = SECO, dz: float = 0.10):
        self.pantalla, self.fases = pantalla, list(fases)
        self.estratos = sorted(estratos, key=lambda e: e.techo)
        self.agua_inicial = agua_inicial
        self._validar(dz)
        self._mallar(dz)

    # -- preparación -------------------------------------------------------

    def _validar(self, dz):
        H = self.pantalla.longitud
        if not self.estratos or self.estratos[0].techo != 0:
            raise ValueError("El primer estrato debe tener techo = 0")
        if len({e.techo for e in self.estratos}) < len(self.estratos):
            raise ValueError("Hay dos estratos con el mismo techo")
        if not self.fases:
            raise ValueError("Falta definir al menos una fase")
        if not dz > 0:
            raise ValueError("dz debe ser positivo")
        previa, activos, usados = 0.0, set(), set()
        for f in self.fases:
            if not previa <= f.excavacion < H:
                raise ValueError(f"Fase '{f.nombre}': la excavación debe estar entre {previa} m "
                                 f"(fase anterior) y el pie de la pantalla ({H} m)")
            previa = f.excavacion
            for n in f.retirar:
                if n not in activos:
                    raise ValueError(f"Fase '{f.nombre}': el apoyo '{n}' no está colocado")
                activos.remove(n)
            for a in f.instalar:
                if a.nombre in usados:
                    raise ValueError(f"Apoyo '{a.nombre}' repetido")
                if not 0 <= a.z <= f.excavacion:
                    raise ValueError(f"Apoyo '{a.nombre}': a z = {a.z} m aún no se ha excavado "
                                     f"en la fase '{f.nombre}'")
                activos.add(a.nombre)
                usados.add(a.nombre)
            if f.sobrecarga is not None and f.sobrecarga < 0:
                raise ValueError(f"Fase '{f.nombre}': la sobrecarga no puede ser negativa")

    def _mallar(self, dz):
        H = self.pantalla.longitud
        cortes = [0.0, H, self.agua_inicial] + [e.techo for e in self.estratos]
        for f in self.fases:
            cortes += [f.excavacion] + [a.z for a in f.instalar]
            cortes += [w for w in (f.agua_trasdos, f.agua_excavacion) if w is not None]
        cortes = np.unique(np.round([c for c in cortes if 0 <= c <= H], 6))
        z = [np.linspace(a, b, int(np.ceil((b - a) / dz - 1e-9)) + 1)[:-1]
             for a, b in zip(cortes, cortes[1:])]
        self.z = np.append(np.concatenate(z), H)

        n, L = len(self.z), np.diff(self.z)
        self.K = np.zeros((2 * n, 2 * n))
        self.B = np.zeros((2 * (n - 1), 2 * n))  # u en los puntos de Gauss = B a
        self.zg = np.zeros(2 * (n - 1))
        self.wg = np.repeat(L / 2, 2)
        for i in range(n - 1):
            edof = np.arange(2 * i, 2 * i + 4)  # u y giro de cada nudo
            self.K[np.ix_(edof, edof)] += rigidez_viga(L[i], self.pantalla.EI)
            for j, s in enumerate(((1 - 1 / sqrt(3)) / 2, (1 + 1 / sqrt(3)) / 2)):
                g = 2 * i + j
                self.zg[g] = self.z[i] + s * L[i]
                self.B[g, edof] = [1 - 3*s**2 + 2*s**3, L[i] * (s - 2*s**2 + s**3),
                                       3*s**2 - 2*s**3, L[i] * (s**3 - s**2)]
        techos = np.array([e.techo for e in self.estratos])
        self._capa = np.searchsorted(techos, self.zg, side="right") - 1
        self._datos = {}

    def dato(self, nombre):
        """Propiedad del estrato en cada punto de Gauss"""
        if nombre not in self._datos:
            v = np.array([getattr(e, nombre) for e in self.estratos], float)
            self._datos[nombre] = v[self._capa]
        return self._datos[nombre]

    def nivel_agua_excavacion(self, fase):
        if fase.agua_excavacion is None:
            return max(self.agua_inicial, fase.excavacion)
        return fase.agua_excavacion

    def tension_total(self, nivel, zw, q, z=None):
        """Tensión vertical total con el terreno en 'nivel'; por defecto, en los puntos de Gauss"""
        z = self.zg if z is None else np.asarray(z, float)
        s = q + GAMMA_W * max(nivel - zw, 0) * np.ones_like(z)  # agua libre sobre el fondo
        fondos = [e.techo for e in self.estratos[1:]] + [np.inf]
        for e, fondo in zip(self.estratos, fondos):
            a, b = max(e.techo, nivel), np.minimum(z, fondo)
            seco = np.maximum(np.minimum(b, zw) - a, 0)
            s += e.gamma * seco + e.gamma_sat * (np.maximum(b - a, 0) - seco)
        return s

    def _filtracion(self, fase, zwt, zwe):
        """Presiones de agua añadidas en cada lado por el flujo bajo el pie"""
        cero = np.zeros_like(self.zg)
        H, entrada = self.pantalla.longitud, max(zwe, fase.excavacion)
        if not fase.filtracion or zwt >= H or entrada >= H or zwe <= zwt:
            return cero, cero
        i = (zwe - zwt) / ((H - zwt) + (H - entrada))
        return (-i * GAMMA_W * np.maximum(self.zg - zwt, 0),
                i * GAMMA_W * np.maximum(self.zg - entrada, 0))

    def _fondo(self, fase, zwt, zwe, q):
        """
        Rotura del fondo por debajo del pie, sin drenaje: 5,14 su entre la diferencia de
        tensión vertical total a los dos lados, al nivel del pie. No cuenta la adherencia
        ni las dimensiones de la excavación, del lado de la seguridad.
        """
        H = self.pantalla.longitud
        e = [e for e in self.estratos if e.techo <= H][-1]
        if e.drenado or fase.excavacion <= 0:
            return None
        neta = float((self.tension_total(0.0, zwt, q, [H]) - self.tension_total(fase.excavacion, zwe, 0.0, [H]))[0])
        return (pi + 2) * e.c / neta if neta > 0 else None

    def _sifonamiento(self, fase, zwe, extra):
        """Peso sumergido del terreno bajo la excavación entre la presión del flujo. La menor con z"""
        g = (extra > 0) & (self.zg > fase.excavacion) & self.dato("drenado").astype(bool)
        if not g.any():
            return None
        peso = self.tension_total(fase.excavacion, zwe, 0.0) - GAMMA_W * np.maximum(self.zg - zwe, 0)
        return float(np.min(peso[g] / extra[g]))

    # -- solución ----------------------------------------------------------

    def _fuerzas(self, a):
        """Fuerzas nodales sobre la pantalla y rigidez tangente de terreno y apoyos"""
        u = self.B @ a
        pt, kt = self.trasdos.empuje(u)
        pe, ke = self.excav.empuje(u)
        neta = pt + self.trasdos.agua - pe - self.excav.agua
        F = self.B.T @ (self.wg * neta)
        kn = np.zeros(len(a))
        for ap, (i, ref, fija) in self.apoyos.items():
            t, k = self._carga_apoyo(ap, a[2 * i], ref, fija)
            F[2 * i] -= t
            kn[2 * i] += k
        return F, kt + ke, kn

    @staticmethod
    def _carga_apoyo(ap, u, ref, fija):
        if fija:  # durante el tesado la carga es constante
            return ap.p_h, 0.0
        t = ap.p_h + ap.k_h * (u - ref)
        return (t, ap.k_h) if t > 0 or ap.bilateral else (0.0, 0.0)

    def _resolver(self, a, nombre):
        """
        Newton con búsqueda lineal. Los muelles solo pierden rigidez al plastificar,
        así que la energía es convexa y, si hay equilibrio, se alcanza.
        """
        H = self.pantalla.longitud
        kh = self.dato("kh") * (self.trasdos.contacto.astype(float) + self.excav.contacto)
        escala = max(self.wg @ (self.trasdos.empuje(self.B @ a)[0] + self.trasdos.agua
                                + self.excav.agua), sum(p.p_h for p in self.apoyos), 1e-3)
        fallo = ValueError(f"Fase '{nombre}': no hay equilibrio. Falta empotramiento o apoyos")
        BT = self.B.T

        def respuesta(a):
            F, ks, kn = self._fuerzas(a)
            # El término 1e-6 evita una matriz singular si todo está plastificado
            return F, lambda: (BT * (self.wg * (ks + 1e-6 * kh))) @ self.B + np.diag(kn)

        tol = 1e-8 * escala * np.tile([1.0, H], len(self.z))
        a, it = newton(self.K, respuesta, a, tol, lambda a: np.abs(a[0::2]).max() > H)
        if a is None:
            raise fallo
        return a, it

    def _resultado(self, a, it, nombre, excavacion, avisos, fondo, sifonamiento):
        u = self.B @ a
        pt, _ = self.trasdos.empuje(u)
        pe, _ = self.excav.empuje(u)
        carga = self.wg * (pt + self.trasdos.agua - pe - self.excav.agua)
        n = len(self.z)
        T, apoyos, axiles, avisos = np.zeros(n), {}, {}, list(avisos)
        for ap, (i, ref, fija) in self.apoyos.items():
            t, _ = self._carga_apoyo(ap, a[2 * i], ref, fija)
            T[i] += t
            apoyos[ap.nombre], axiles[ap.nombre] = t, ap.axial(t)
            if t == 0 and not fija and ap.k_h * abs(a[2 * i] - ref) + ap.p_h > 1e-3:
                avisos.append(f"El apoyo '{ap.nombre}' se ha descargado")

        # Esfuerzos por equilibrio, desde la cabeza: dV/dz = -carga, dM/dz = V
        V, V_inf, M = np.zeros(n), np.zeros(n), np.zeros(n)
        for i in range(n):
            V_inf[i] = V[i] + T[i]
            if i < n - 1:
                c, brazo = carga[2*i:2*i + 2], self.z[i + 1] - self.zg[2*i:2*i + 2]
                V[i + 1] = V_inf[i] - c.sum()
                M[i + 1] = M[i] + V_inf[i] * (self.z[i + 1] - self.z[i]) - c @ brazo
        disponible = self.wg @ self.excav.pp
        movil = float(self.wg @ pe / disponible) if disponible > 0 else 1.0
        # En arcilla el reposo ya es buena parte del pasivo: se pide además que se haya gastado la mitad de lo que queda
        reposo = self.wg @ np.minimum(self.dato("k0") * self.excav.sv, self.excav.pp)
        if excavacion > 0 and movil > 1 / MARGEN and self.wg @ pe - reposo > 0.5 * (disponible - reposo):
            avisos.append(f"Se moviliza el {100 * movil:.0f} % del pasivo: queda poco margen antes de que ceda el pie. "
                          "Más empotramiento, o un apoyo más bajo, lo aumentan")
        return ResultadoFase(
            nombre, excavacion, self.z, a[0::2].copy(), V, V_inf, M, self.zg, pt, pe,
            self.trasdos.agua, self.excav.agua, self.trasdos.pa, self.excav.pp, apoyos, axiles,
            movil, it, avisos, fondo, sifonamiento)

    def calcular(self) -> Resultados:
        """Calcula todas las fases en orden."""
        self.trasdos, self.excav = _Lado(self, -1), _Lado(self, +1)
        self.apoyos: Dict = {}
        for lado in (self.trasdos, self.excav):  # terreno en reposo, igual a ambos lados
            sv, _ = lado.carga(0.0, self.agua_inicial, 0.0, 0.0)
            lado.sv = sv
            lado.p = np.clip(self.dato("k0") * sv, lado.pa, lado.pp)
        a, salida = np.zeros(2 * len(self.z)), []
        zwt, q = self.agua_inicial, 0.0

        for f in self.fases:
            zwt = zwt if f.agua_trasdos is None else f.agua_trasdos
            zwe = self.nivel_agua_excavacion(f)
            q = q if f.sobrecarga is None else f.sobrecarga
            self.apoyos = {p: e for p, e in self.apoyos.items() if p.nombre not in f.retirar}
            extra_t, extra_e = self._filtracion(f, zwt, zwe)
            self.trasdos.nueva_fase(0.0, zwt, q, extra_t)
            sifon = self.excav.nueva_fase(f.excavacion, zwe, 0.0, extra_e)
            avisos = ["Tensión efectiva nula bajo la excavación: riesgo de sifonamiento"] if sifon else []
            fondo, flujo = self._fondo(f, zwt, zwe, q), self._sifonamiento(f, zwe, extra_e)
            if flujo is not None and flujo < MARGEN and not sifon:
                avisos.append(f"Poco margen frente al sifonamiento: coeficiente {_coma(flujo)}, y suele pedirse {_coma(MARGEN)}")
            if fondo is not None and fondo < MARGEN:
                avisos.append(f"Poco margen frente a la rotura del fondo: coeficiente {_coma(fondo)}, y suele pedirse "
                              f"{_coma(MARGEN)}. Es una estimación simplificada: compruébala aparte")
            a, it = self._resolver(a, f.nombre)
            self._guardar(a)
            salida.append(self._resultado(a, it, f.nombre, f.excavacion, avisos, fondo, flujo))

            if f.instalar:
                tesar = [p for p in f.instalar if p.pretension > 0]
                nudo = {p.nombre: int(np.abs(self.z - p.z).argmin()) for p in f.instalar}
                for p in f.instalar:
                    self.apoyos[p] = (nudo[p.nombre], a[2 * nudo[p.nombre]], p.pretension > 0)
                if tesar:
                    nombre = f"{f.nombre} + tesado"
                    a, it = self._resolver(a, nombre)
                    self._guardar(a)
                    salida.append(self._resultado(a, it, nombre, f.excavacion, avisos, fondo, flujo))
                    for p in tesar:  # se bloquea: a partir de aquí actúa su rigidez
                        self.apoyos[p] = (nudo[p.nombre], a[2 * nudo[p.nombre]], False)
        return Resultados(salida)

    def _guardar(self, a):
        u = self.B @ a
        self.trasdos.guardar(u)
        self.excav.guardar(u)


def clava_justa(calc: Calculo, factor: float = 1.2) -> bool:
    """
    True si, con la clava dividida por 'factor', alguna fase se queda sin equilibrio. Hace
    falta sobre todo en voladizo: el pie gira, trabaja hacia los dos lados y el pasivo
    movilizado, que es una media, no avisa aunque la pantalla esté cerca del límite.
    """
    H, e = calc.pantalla.longitud, max(f.excavacion for f in calc.fases)
    corta = replace(calc.pantalla, longitud=e + (H - e) / factor)
    try:
        Calculo(corta, calc.estratos, calc.fases, calc.agua_inicial).calcular()
    except ValueError as x:
        if "no hay equilibrio" not in str(x):
            raise
        return True
    return False
