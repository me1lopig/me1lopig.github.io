# -*- coding: utf-8 -*-
"""
Comprobación geotécnica de muros de contención de hormigón, por metro de muro, según la
Guía de cimentaciones en obras de carretera (Ministerio de Fomento, 3.ª ed., 2009).

La Guía está retirada de los documentos de obligado cumplimiento: la Orden Circular 1/2019
obliga a proyectar con Eurocódigos los muros de la Red de Carreteras del Estado.

Ejes: x = 0 en la arista de la puntera y crece hacia el trasdós; y = 0 en el plano de apoyo y
crece hacia arriba. Unidades: kN, m, kPa y grados. Profundidades desde la coronación.

    muro = Muro(altura=5.5, coronacion=0.4, base=0.6, canto=0.6, puntera=0.9, talon=2.5)
    r = comprobar(muro, [Relleno("Relleno", 0, 19, 21, 32)], Cimiento(19, 21, 34), Acciones(sobrecarga=10))
    print(informe(r))
"""

from dataclasses import dataclass, field, replace
from math import atan, cos, exp, inf, pi, radians, sin, sqrt, tan
from typing import Dict, List, Optional, Sequence

GAMMA_W = 9.81
# Tablas 6.9 y 6.10: casi permanente (F1), característica (F2) y accidental (F3)
EXIGIDOS = {
    "normales": {"hundimiento": (3.0, 2.6, 2.2), "deslizamiento": (1.5, 1.3, 1.1),
                 "vuelco_plastico": (1.5, 1.3, 1.1), "vuelco_rigido": (2.0, 1.8, 1.5)},
    "reducidos": {"hundimiento": (2.6, 2.4, 2.1), "deslizamiento": (1.3, 1.2, 1.05),
                  "vuelco_plastico": (1.3, 1.2, 1.05), "vuelco_rigido": (1.8, 1.6, 1.4)},
}
# Eurocódigo 7 con el anejo nacional español: enfoque 2, resistencias entre gamma_R (tablas A.5 y A.13)
EC7 = {
    "obras": {"otras": {"hundimiento": 1.85, "deslizamiento": 1.1}, "edificacion": {"hundimiento": 2.15, "deslizamiento": 1.1}},
    "pasivo": 2.0,
    # P: pesos. E y EQ: empuje del terreno y del agua, y lo que añade la sobrecarga, horizontal y vertical.
    # Q: sobrecarga sobre el talón. U: subpresión
    "desfavorable": dict(P=1.35, Eh=1.35, Ev=1.35, EQh=1.5, EQv=1.5, Q=1.5, U=1.0),
    "favorable": dict(P=1.0, Eh=1.35, Ev=1.0, EQh=1.5, EQv=0.0, Q=0.0, U=1.35),
    "accidental": dict(P=1.0, Eh=1.0, Ev=1.0, EQh=1.0, EQv=1.0, Q=1.0, U=1.0),
}
NOMBRES = {"deslizamiento": "Deslizamiento", "vuelco_rigido": "Vuelco rígido",
           "vuelco_plastico": "Vuelco plástico", "hundimiento": "Hundimiento"}


# ---------------------------------------------------------------- datos
@dataclass(frozen=True)
class Muro:
    """altura: alzado sobre la zapata. base: espesor en el arranque. desplome: lo que se
    retranquea el intradós de abajo arriba. Sin zapata: canto, puntera y talón nulos."""
    altura: float
    coronacion: float
    base: float
    canto: float = 0.5
    puntera: float = 0.0
    talon: float = 0.0
    desplome: float = 0.0
    gamma: float = 25.0
    tacon: float = 0.0          # profundidad bajo la zapata
    tacon_ancho: float = 0.0
    largo: Optional[float] = None    # longitud del muro; None: indefinida

    def __post_init__(self):
        if not (self.altura > 0 and self.coronacion > 0 and self.gamma > 0):
            raise ValueError("Muro: altura, coronación y peso específico deben ser positivos")
        if min(self.canto, self.puntera, self.talon, self.desplome, self.tacon, self.tacon_ancho) < 0:
            raise ValueError("Muro: hay dimensiones negativas")
        if self.base < self.coronacion + self.desplome - 1e-9:
            raise ValueError("Muro: el espesor en el arranque debe ser al menos la coronación más el desplome")
        if self.canto == 0 and self.puntera + self.talon > 0:
            raise ValueError("Muro: con puntera o talón, la zapata necesita canto")
        if self.tacon > 0 and not 0 < self.tacon_ancho <= self.B:
            raise ValueError("Muro: el ancho del tacón debe estar entre 0 y el de la zapata")
        if self.largo is not None and self.largo < self.B:
            raise ValueError("Muro: la longitud no puede ser menor que el ancho de la zapata")

    @property
    def B(self):
        return self.puntera + self.base + self.talon

    @property
    def H(self):
        return self.altura + self.canto

    @property
    def trasera(self):
        """Lo que avanza el trasdós hacia el terreno de arriba abajo"""
        return max(0.0, self.base - self.coronacion - self.desplome)

    @property
    def x_coronacion(self):
        """Arista trasera de la coronación, donde empieza el terreno"""
        return self.puntera + self.desplome + self.coronacion


@dataclass(frozen=True)
class Relleno:
    """Capa del trasdós. techo: profundidad de su límite superior. La Guía supone sin cohesión
    los rellenos artificiales."""
    nombre: str
    techo: float
    gamma: float
    gamma_sat: float
    phi: float
    c: float = 0.0

    def __post_init__(self):
        if not 0 < self.gamma <= self.gamma_sat:
            raise ValueError(f"{self.nombre}: debe cumplirse 0 < gamma <= gamma_sat")
        if not (0 < self.phi <= 50 and self.c >= 0 and self.techo >= 0):
            raise ValueError(f"{self.nombre}: phi entre 0 y 50 grados; cohesión y techo no negativos")


@dataclass(frozen=True)
class Cimiento:
    """Terreno de apoyo. D: tierras delante, sobre el plano de apoyo. agua: profundidad del
    nivel freático bajo el plano de apoyo. su: activa la comprobación a corto plazo."""
    gamma: float
    gamma_sat: float
    phi: float
    c: float = 0.0
    su: Optional[float] = None
    D: float = 0.0
    agua: Optional[float] = None
    prefabricado: bool = False
    tan_contacto: Optional[float] = None    # None: 0,8 tan(phi)
    c_contacto: Optional[float] = None      # None: c
    talud: float = 0.0                      # grados, pendiente que baja delante del muro
    resguardo: float = 0.0                  # distancia horizontal de la zapata al talud

    def __post_init__(self):
        if not 0 < self.gamma <= self.gamma_sat:
            raise ValueError("Cimiento: debe cumplirse 0 < gamma <= gamma_sat")
        if not (0 <= self.phi <= 50 and self.c >= 0 and self.D >= 0 and self.resguardo >= 0):
            raise ValueError("Cimiento: phi entre 0 y 50 grados; c, D y resguardo no negativos")
        if self.phi == 0 and self.c == 0:
            raise ValueError("Cimiento: hace falta rozamiento o cohesión")
        if self.su is not None and self.su <= 0 or self.agua is not None and self.agua < 0:
            raise ValueError("Cimiento: su debe ser positiva y el agua no puede quedar sobre el plano de apoyo")
        if not 0 <= self.talud < 60:
            raise ValueError("Cimiento: el talud debe estar entre 0 y 60 grados")
        if (self.tan_contacto or 0) < 0 or (self.c_contacto or 0) < 0:
            raise ValueError("Cimiento: los parámetros del contacto no pueden ser negativos")


@dataclass(frozen=True)
class Acciones:
    """sobrecarga: kPa sobre la superficie del terreno. psi1 y psi2: fracción frecuente y casi
    permanente. agua y agua_fallo: profundidad del agua en el trasdós con el drenaje
    funcionando y averiado; None: sin agua, o situación que no se estudia. delta: rozamiento en
    el plano de empuje; None: el talud del terreno en el plano del talón, y 2/3 phi en el trasdós."""
    sobrecarga: float = 0.0
    psi1: float = 1.0
    psi2: float = 1.0
    talud: float = 0.0
    delta: Optional[float] = None
    agua: Optional[float] = None
    agua_fallo: Optional[float] = 0.0
    kh: float = 0.0
    kv: float = 0.0
    pasivo: bool = False
    limite_pasivo: float = 0.10     # fracción de H que se admite como resistencia adicional

    def __post_init__(self):
        if self.sobrecarga < 0 or not (0 <= self.psi1 <= 1 and 0 <= self.psi2 <= 1):
            raise ValueError("Acciones: sobrecarga no negativa y fracciones entre 0 y 1")
        if not 0 <= self.talud < 50 or self.delta is not None and not 0 <= self.delta < 50:
            raise ValueError("Acciones: talud y delta deben estar entre 0 y 50 grados")
        if min(self.agua or 0, self.agua_fallo or 0) < 0:
            raise ValueError("Acciones: el agua no puede quedar por encima de la coronación")
        if not (0 <= self.kh < 0.5 and 0 <= self.kv < 0.5 and 0 <= self.limite_pasivo <= 1):
            raise ValueError("Acciones: coeficientes sísmicos entre 0 y 0,5 y límite del pasivo entre 0 y 1")


# ---------------------------------------------------------------- empujes
def ka(phi, delta=0.0, alfa=0.0, beta=0.0, eta=0.0):
    """
    Coeficiente activo de Coulomb y, con eta = arctan(kh / (1 -+ kv)), de Mononobe-Okabe.
    alfa: inclinación del plano, positiva si las tierras apoyan sobre él. El empuje forma
    delta + alfa con la horizontal. Si beta + eta > phi la cuña no tiene equilibrio.
    """
    f, d, a, b = map(radians, (phi, delta, alfa, beta))
    if b + eta > f + 1e-12:
        if eta == 0:
            raise ValueError(f"El talud del terreno ({beta:g}°) supera el rozamiento del relleno ({phi:g}°)")
        raiz = 0.0      # criterio del Eurocódigo 8-5, anejo E
    else:
        raiz = sqrt(max(0.0, sin(f + d) * sin(f - b - eta) / (cos(d + a + eta) * cos(b - a))))
    return cos(f - a - eta)**2 / (cos(eta) * cos(a)**2 * cos(d + a + eta) * (1 + raiz)**2)


@dataclass
class Tramo:
    """Empuje sobre un plano entre y1 (arriba) e y2: presiones p y agua u por metro de altura"""
    y1: float
    y2: float
    p1: float
    p2: float
    u1: float
    u2: float
    x1: float
    x2: float
    angulo: float    # del empuje con la horizontal, rad
    alfa: float      # del plano con la vertical, rad

    def fuerzas(self):
        """[(horizontal, vertical, x, y)] del terreno y del agua"""
        h, out = self.y1 - self.y2, []
        for a, b, ch, cv in ((self.p1, self.p2, cos(self.angulo), sin(self.angulo)), (self.u1, self.u2, 1.0, tan(self.alfa))):
            E = (a + b) / 2 * h
            if E > 0:
                t = (a + 2 * b) / (3 * (a + b))      # desde arriba, en tanto por uno
                out.append((E * ch, E * cv, self.x1 + t * (self.x2 - self.x1), self.y1 - t * h))
        return out


class _Trasdos:
    """Tensiones en el terreno del trasdós para un nivel de agua"""

    def __init__(self, muro, capas, talud, agua):
        self.m, self.capas, self.beta = muro, capas, talud
        self.yw = -inf if agua is None else muro.H - agua

    def superficie(self, x):
        return self.m.H + max(0.0, x - self.m.x_coronacion) * tan(radians(self.beta))

    def capa(self, y):
        prof, k = self.m.H - y, self.capas[0]
        for c in self.capas:
            if c.techo <= prof + 1e-12:
                k = c
        return k

    def cortes(self, y1, y2, *mas):
        """Niveles entre y1 e y2 donde cambia algo, de arriba abajo"""
        ys = [self.m.H - c.techo for c in self.capas[1:]] + [self.yw, *mas]
        return [y1] + sorted({y for y in ys if y2 + 1e-9 < y < y1 - 1e-9}, reverse=True) + [y2]

    def peso(self, y1, y2):
        """Peso total de una columna entre dos niveles, kPa"""
        s, n = 0.0, self.cortes(y1, y2)
        for a, b in zip(n, n[1:]):
            c = self.capa((a + b) / 2)
            s += (c.gamma_sat if (a + b) / 2 < self.yw else c.gamma) * (a - b)
        return s

    def u(self, y):
        return GAMMA_W * max(0.0, self.yw - y)

    def tramos(self, y1, y2, x1, x2, q, delta, kh=0.0, kv=0.0, virtual=False) -> List[Tramo]:
        """Empuje sobre el plano que va de (x1, y1), en la superficie, a (x2, y2)"""
        sup, alfa = self.superficie(x1), atan((x2 - x1) / (y1 - y2)) if y1 > y2 else 0.0
        a, b = alfa * 180 / pi, self.beta
        fq = cos(alfa) / cos(alfa - radians(b))
        out, n = [], self.cortes(y1, y2)
        for ya, yb in zip(n, n[1:]):
            c, ym = self.capa((ya + yb) / 2), (ya + yb) / 2
            d = min(delta if delta is not None else b if virtual else 2 * c.phi / 3, c.phi)
            eta = 0.0
            if kh:      # bajo el agua, la inercia es la del peso saturado y resiste el sumergido
                eta = atan(kh / (1 - kv) * (c.gamma_sat / (c.gamma_sat - GAMMA_W) if ym < self.yw else 1))
            K = ka(c.phi, d, a, b, eta) * (1 - kv)
            sv = [self.peso(sup, y) - self.u(y) + q * fq for y in (ya, yb)]
            p = [K * s - 2 * c.c * sqrt(K) for s in sv]
            trozos = [(ya, yb, p[0], p[1])]
            if p[0] < 0 < p[1]:         # grieta de tracción
                y0 = ya - (ya - yb) * p[0] / (p[0] - p[1])
                trozos = [(ya, y0, 0.0, 0.0), (y0, yb, 0.0, p[1])]
            elif p[1] < 0 < p[0]:
                y0 = ya - (ya - yb) * p[0] / (p[0] - p[1])
                trozos = [(ya, y0, p[0], 0.0), (y0, yb, 0.0, 0.0)]
            for s1, s2, p1, p2 in trozos:
                xs = [x1 + (x2 - x1) * (y1 - s) / (y1 - y2) for s in (s1, s2)]
                out.append(Tramo(s1, s2, max(p1, 0.0), max(p2, 0.0), self.u(s1), self.u(s2), *xs, radians(d) + alfa, alfa))
        return out

    def tierras(self, x0):
        """Pesos [(W, x, y)] del terreno entre el trasdós (o x0, si es mayor) y el plano del talón"""
        m, out = self.m, []
        if m.talon == 0:
            return out
        sup, tb = self.superficie(m.B), tan(radians(self.beta))

        def izq(y):     # límite izquierdo del terreno a la altura y
            x = m.x_coronacion + ((y - m.H) / tb if y > m.H else m.trasera * (m.H - y) / m.altura)
            return max(x, x0)
        quiebro = []
        if x0 > m.x_coronacion:
            quiebro = [m.H + (x0 - m.x_coronacion) * tb]
            if m.trasera > 0:
                quiebro.append(m.H - (x0 - m.x_coronacion) * m.altura / m.trasera)
        n = self.cortes(sup, m.canto, m.H, *quiebro)
        for a, b in zip(n, n[1:]):
            c, ym, h = self.capa((a + b) / 2), (a + b) / 2, a - b
            g = c.gamma_sat if ym < self.yw else c.gamma
            pts = [(y, izq(y)) for y in (a, ym, b)]
            w = [m.B - x for _, x in pts]
            A = h * (w[0] + 4 * w[1] + w[2]) / 6
            if A > 1e-12:
                sx = h * sum(k * (m.B**2 - x * x) / 2 for k, (_, x) in zip((1, 4, 1), pts)) / 6
                sy = h * sum(k * v * y for k, v, (y, _) in zip((1, 4, 1), w, pts)) / 6
                out.append((g * A, sx / A, sy / A))
        return out


# ---------------------------------------------------------------- hundimiento, 4.5.5
def factores_n(phi):
    if phi == 0:
        return 1.0, pi + 2, 0.0
    t = tan(radians(phi))
    nq = (1 + sin(radians(phi))) / (1 - sin(radians(phi))) * exp(pi * t)
    return nq, (nq - 1) / t, 2 * (nq - 1) * t


def sobrecarga_talud(cim, B, raiz, phi):
    """
    Sobrecarga q y ángulo psi con un talud delante (figura 4.7). M es el punto de la superficie
    que dista L = B* raiz(iq Nq) exp(-2 psi tan phi) de la arista N; psi, la pendiente de NM.
    """
    peso = cim.gamma
    tw, tf = tan(radians(cim.talud)), tan(radians(phi))
    if cim.talud == 0:
        return peso * cim.D, 0.0

    def suelo(s):
        return cim.D - max(0.0, s - cim.resguardo) * tw

    def exceso(s):
        psi = atan(max(0.0, -suelo(s)) / s)
        return sqrt(s * s + min(0.0, suelo(s))**2) - B * raiz * exp(-2 * psi * tf)
    lo, hi = 1e-9, max(B * raiz, 1e-6)
    for _ in range(80):
        s = (lo + hi) / 2
        lo, hi = (s, hi) if exceso(s) < 0 else (lo, s)
    psi = atan(max(0.0, -suelo(s)) / s)
    if psi == 0:                        # M queda por encima del plano de apoyo
        L, base = s, lambda x: 0.0
    else:
        L, base = s / cos(psi), lambda x: -x * tan(psi)
    if cim.agua is not None and -suelo(s) > cim.agua:
        peso = cim.gamma_sat - GAMMA_W  # M queda bajo el agua: todo el peso sumergido, del lado seguro
    # Área entre la superficie y la recta NM, y su momento: polígono de dos trapecios
    pts = [0.0, min(cim.resguardo, s), s]
    W = Mx = 0.0
    for a, b in zip(pts, pts[1:]):
        if b > a:
            m = (a + b) / 2
            h = [suelo(x) - base(x) for x in (a, m, b)]
            W += peso * (b - a) * (h[0] + 4 * h[1] + h[2]) / 6
            Mx += peso * (b - a) * (h[0] * a + 4 * h[1] * m + h[2] * b) / 6
    return max(0.0, 2 * Mx / L**2), psi


def presion_hundimiento(cim: Cimiento, B, tan_d, H=0.0, largo=None, corto=False, hw=None) -> dict:
    """Presión vertical de hundimiento para un ancho equivalente B y una carga de inclinación tan_d"""
    phi, c = (0.0, cim.su) if corto else (cim.phi, cim.c)
    nq, nc, ng = factores_n(phi)
    if cim.prefabricado:
        ng /= 2
    if phi > 0:
        iq = max(0.0, 1 - 0.7 * tan_d)**3
        ic = max(0.0, (iq * nq - 1) / (nq - 1))
        ig = max(0.0, 1 - tan_d)**3
    else:
        iq, ig, r = 1.0, 0.0, H / (B * c)
        ic = 0.0 if r > 1 else (1 + sqrt(1 - r)) / 2      # H > B c: desliza antes
    s = B / largo if largo else 0.0
    sq, sg = 1 + s * nq / nc, 1 - 0.3 * s
    q, psi = sobrecarga_talud(cim, B, sqrt(iq * nq), phi)
    tq = max(0.0, 1 - 0.5 * tan(psi))**5
    tc = max(0.0, (tq * nq - 1) / (nq - 1)) if phi > 0 else 1 - 0.4 * psi
    gs = cim.gamma_sat - GAMMA_W
    g = cim.gamma if hw is None else min(cim.gamma, gs + 0.6 * (cim.gamma - gs) * hw / B)
    partes = (q * nq * iq * sq * tq, c * nc * ic * sq * tc, 0.5 * g * B * ng * ig * sg * tq)
    return dict(p=sum(partes), partes=partes, N=(nq, nc, ng), i=(iq, ic, ig), s=(sq, sq, sg), t=(tq, tc, tq),
                q=q, psi=psi, gamma=g)


def presion_ec7(cim: Cimiento, B, H, V, largo=None, corto=False, hw=None) -> dict:
    """Anejo D del Eurocódigo 7, con la fuerza según B. El peso con agua y el talud, como la guía
    del Ministerio con Eurocódigo 7"""
    phi, c = (0.0, cim.su) if corto else (cim.phi, cim.c)
    nq, nc, ng = factores_n(phi)
    s, t = B / largo if largo else 0.0, tan(radians(phi))
    iq = ig = sq = 1.0
    if phi > 0:
        m, x = (2 + s) / (1 + s), max(0.0, 1 - H / (V + B * c / t))
        iq, ig = x**m, x**(m + 1)
        ic = max(0.0, iq - (1 - iq) / (nc * t))
        sq = 1 + s * sin(radians(phi))
        sc = (sq * nq - 1) / (nq - 1)
    else:
        r = H / (B * c)
        ic, sc = 0.0 if r > 1 else (1 + sqrt(1 - r)) / 2, 1 + 0.2 * s
    sg = 1 - 0.3 * s
    q, psi = sobrecarga_talud(cim, B, sqrt(iq * nq), phi)
    tq = max(0.0, 1 - 0.5 * tan(psi))**5
    tc = max(0.0, (tq * nq - 1) / (nq - 1)) if phi > 0 else 1 - 0.4 * psi
    gs = cim.gamma_sat - GAMMA_W
    g = cim.gamma if hw is None else min(cim.gamma, gs + (cim.gamma - gs) * hw / (1.5 * B))
    partes = (q * nq * iq * sq * tq, c * nc * ic * sc * tc, 0.5 * g * B * ng * ig * sg * tq)
    return dict(p=sum(partes), partes=partes, N=(nq, nc, ng), i=(iq, ic, ig), s=(sq, sc, sg), t=(tq, tc, tq),
                q=q, psi=psi, gamma=g)


# ---------------------------------------------------------------- comprobaciones
@dataclass
class Comprobacion:
    modo: str
    F: float
    exigido: float
    hipotesis: str

    @property
    def cumple(self):
        return self.F >= self.exigido - 1e-9


@dataclass
class Combinacion:
    """Resultado de una combinación. Las comprobaciones llevan la peor de sus hipótesis:
    sobrecarga sobre el talón o solo detrás, y sentido del sismo vertical."""
    nombre: str
    grupo: int                                  # 0: casi permanente; 1: característica; 2: accidental
    comprobaciones: Dict[str, Comprobacion]
    base: dict                                  # solicitación en el plano de apoyo, hipótesis de hundimiento
    esfuerzos: dict
    tramos: List[Tramo]
    hipotesis: List[dict] = field(default_factory=list)

    @property
    def cumple(self):
        return all(c.cumple for c in self.comprobaciones.values())


@dataclass
class Resultados:
    muro: Muro
    capas: List[Relleno]
    cimiento: Cimiento
    acciones: Acciones
    combinaciones: List[Combinacion]
    avisos: List[str]

    @property
    def cumple(self):
        return all(c.cumple for c in self.combinaciones)

    def critica(self, modo) -> Combinacion:
        """Combinación con menos margen, F / exigido, en un modo de fallo"""
        return min(self.combinaciones, key=lambda c: c.comprobaciones[modo].F / c.comprobaciones[modo].exigido)


def _pesos_muro(m: Muro):
    """[(W, x, y)]: alzado en tres piezas, zapata y tacón"""
    y, h, out = m.canto, m.altura, []
    out.append((m.desplome * h / 2 * m.gamma, m.puntera + 2 * m.desplome / 3, y + h / 3))
    out.append((m.coronacion * h * m.gamma, m.puntera + m.desplome + m.coronacion / 2, y + h / 2))
    out.append((m.trasera * h / 2 * m.gamma, m.x_coronacion + m.trasera / 3, y + h / 3))
    out.append((m.B * m.canto * m.gamma, m.B / 2, y / 2))
    out.append((m.tacon * m.tacon_ancho * m.gamma, m.B - m.tacon_ancho / 2, -m.tacon / 2))
    return [p for p in out if p[0] > 0]


def _planos(m: Muro, t: _Trasdos):
    """Plano de empuje: el vertical por el talón o, sin talón, el trasdós (alzado y canto)"""
    if m.talon > 0:
        return [(t.superficie(m.B), 0.0, m.B, m.B, True)]
    p = [(m.H, m.canto, m.x_coronacion, m.B, False)]
    return p + [(m.canto, 0.0, m.B, m.B, False)] if m.canto > 0 else p


def _empuje(t, planos, q, delta, kh=0.0, kv=0.0):
    out = []
    for y1, y2, x1, x2, virtual in planos:
        if x1 == x2 and not virtual:    # canto de la zapata: el terreno sigue por encima
            out += _recorta(t.tramos(t.m.H, y2, x1, x2, q, delta, kh, kv), y1)
        else:
            out += t.tramos(y1, y2, x1, x2, q, delta, kh, kv, virtual)
    return out


def _recorta(tramos, y):
    """Parte de los tramos por debajo de la altura y"""
    out = []
    for a in tramos:
        if a.y2 >= y - 1e-12:
            continue
        if a.y1 > y:
            k = (a.y1 - y) / (a.y1 - a.y2)
            a = Tramo(y, a.y2, a.p1 + k * (a.p2 - a.p1), a.p2, a.u1 + k * (a.u2 - a.u1), a.u2,
                      a.x1 + k * (a.x2 - a.x1), a.x2, a.angulo, a.alfa)
        out.append(a)
    return out


def _suma(fuerzas):
    """(H, V, momento de H, momento de V) respecto a la arista de la puntera"""
    return tuple(sum(v) for v in zip((0.0,) * 4, *((h, v, h * y, v * x) for h, v, x, y in fuerzas)))


def _incremento(estatico, sismico, y0, altura, x):
    """Incremento sísmico del empuje, aplicado a 0,6 veces la altura desde y0"""
    a = _suma(f for t in estatico for f in t.fuerzas()[:1] if t.p1 + t.p2 > 0)
    b = _suma(f for t in sismico for f in t.fuerzas()[:1] if t.p1 + t.p2 > 0)
    return (b[0] - a[0], b[1] - a[1], x, y0 + 0.6 * altura)


def comprobar(muro: Muro, rellenos: Sequence[Relleno], cimiento: Cimiento, acciones: Acciones = Acciones(),
              exigidos: str = "normales", norma: str = "guia", obra: str = "otras") -> Resultados:
    """Comprueba el muro en todas las combinaciones que piden los datos. norma: 'guia' o 'ec7';
    obra, solo en el Eurocódigo 7: 'otras' (carreteras) o 'edificacion'"""
    if norma not in ("guia", "ec7") or obra not in EC7["obras"]:
        raise ValueError("La norma es 'guia' o 'ec7', y la obra, 'otras' o 'edificacion'")
    if exigidos not in EXIGIDOS:
        raise ValueError("Los coeficientes exigidos son 'normales' o 'reducidos'")
    capas = sorted(rellenos, key=lambda c: c.techo)
    if not capas or capas[0].techo != 0:
        raise ValueError("La primera capa del trasdós debe tener techo = 0")
    if len({c.techo for c in capas}) < len(capas):
        raise ValueError("Hay dos capas del trasdós con el mismo techo")
    for c in capas:
        if acciones.talud > c.phi:
            raise ValueError(f"{c.nombre}: el talud del terreno ({acciones.talud:g}°) supera su rozamiento ({c.phi:g}°)")
    a = acciones
    lista = [("Casi permanente", 0, a.psi2, a.agua, 0.0, False), ("Característica", 1, 1.0, a.agua, 0.0, False)]
    if cimiento.su is not None:
        lista.append(("Corto plazo", 1, a.psi2, a.agua, 0.0, True))
    if a.agua_fallo is not None and a.agua_fallo < (inf if a.agua is None else a.agua) and a.agua_fallo < muro.H:
        lista.append(("Accidental: fallo del drenaje", 2, a.psi1, a.agua_fallo, 0.0, False))
    if a.kh > 0:
        lista.append(("Accidental: sismo", 2, a.psi2, a.agua, a.kh, False))
    if norma == "ec7":      # casi permanente y característica se juntan en la persistente, con la sobrecarga entera
        combis = [_combinacion_ec7(muro, capas, cimiento, a, EC7["obras"][obra], "Persistente" if g < 2 and not corto else n,
                                   0 if g < 2 else 2, 1.0 if g < 2 else psi, agua, kh, corto)
                  for n, g, psi, agua, kh, corto in lista if n != "Casi permanente"]
    else:
        combis = [_combinacion(muro, capas, cimiento, a, EXIGIDOS[exigidos], *x) for x in lista]
    return Resultados(muro, capas, cimiento, a, combis, _avisos(muro, capas, cimiento, a, combis, norma == "ec7"))


def _combinacion_ec7(m, capas, cim, a, obra, nombre, grupo, psi, agua, kh, corto):
    """Enfoque 2: acciones mayoradas desde el principio, cada una según empuje o sujete. Los esfuerzos
    y los tramos siguen siendo los característicos. F: resistencia entre acción, las dos de cálculo"""
    c = _combinacion(m, capas, cim, a, EXIGIDOS["normales"], nombre, grupo, psi, agua, kh, corto)
    t, q = _Trasdos(m, capas, a.talud, agua), psi * a.sobrecarga
    planos = _planos(m, t)
    zona_q = m.B - m.x_coronacion if m.talon > 0 else 0.0
    con_empuje = [f for s in c.tramos for f in s.fuerzas()]
    sin_empuje = [f for s in _empuje(t, planos, 0.0, a.delta) for f in s.fuerzas()] if q > 0 else con_empuje
    casos = [("", EC7["accidental"])] if grupo == 2 else [
        ("vertical desfavorable", EC7["desfavorable"]), ("vertical favorable", EC7["favorable"])]
    hipotesis = []
    for nom, f in casos:
        for signo in ([1, -1] if kh and a.kv else [0]):
            kv = signo * a.kv
            for con_q in ([False, True] if q > 0 and zona_q > 0 and f["Q"] > 0 else [False]):
                fs = [(kh * W, f["P"] * (1 - kv) * W, x, y) for W, x, y in _pesos_muro(m) + t.tierras(0.0)]
                if con_q:
                    fs.append((0.0, f["Q"] * q * zona_q / cos(radians(a.talud)), m.x_coronacion + zona_q / 2, 0.0))
                ev = [(f["Eh"] * H, f["Ev"] * V, x, y) for H, V, x, y in sin_empuje]
                if q > 0:
                    ev += [(k * f["EQh"] * H, k * f["EQv"] * V, x, y) for k, v in ((1, con_empuje), (-1, sin_empuje)) for H, V, x, y in v]
                if kh:
                    ev.append(_incremento(c.tramos, _empuje(t, planos, q, a.delta, kh, kv), 0.0, planos[0][0],
                                          m.B if m.talon > 0 else m.x_coronacion + m.trasera / 2))
                h = _hipotesis_ec7(m, t, cim, a, fs + ev, _suma(ev), f, con_q, corto, obra)
                txt = [nom] if nom else []
                if q > 0 and zona_q > 0:
                    txt.append("sobrecarga también sobre el talón" if con_q else "sobrecarga solo detrás del muro")
                if kv:
                    txt.append("sismo vertical hacia " + ("arriba" if kv > 0 else "abajo"))
                h["texto"] = ", ".join(txt)
                hipotesis.append(h)
    peor = {k: min(hipotesis, key=lambda h: h["F"][k]) for k in ("deslizamiento", "hundimiento")}
    comp = {k: Comprobacion(k, h["F"][k], 1.0, h["texto"]) for k, h in peor.items()}
    return Combinacion(nombre, grupo, comp, peor["hundimiento"], c.esfuerzos, c.tramos, hipotesis)


def _hipotesis_ec7(m, t, cim, a, fuerzas, E, f, con_q, corto, obra):
    U = f["U"] * t.u(0.0) * m.B / 2
    H, Vt, Mh, Mt = _suma(fuerzas)

    def apoyo(V, Mv):
        x = (Mv - Mh) / V if V > 0 else None
        return x, 0.0 if x is None else max(0.0, 2 * min(x, m.B - x))
    V, Mv = Vt - U, Mt - U * 2 * m.B / 3
    Be = apoyo(V, Mv)[1]
    Vh, Mvh = (Vt, Mt) if corto else (V, Mv)    # sin drenaje, en tensiones totales: sin descontar la subpresión
    x, B = apoyo(Vh, Mvh)
    F = dict(deslizamiento=0.0, hundimiento=0.0)
    out = dict(H=H, V=Vh, Vd=V, Mv=Mvh, Mh=Mh, U=U, E=E[:2], con_q=con_q, F=F, x=x, e=None if x is None else m.B / 2 - x, B=B,
               tan_d=H / Vh if Vh > 0 else inf, sigma=None, contacto=0.0, hundimiento=None, p=inf, d=None, R=0.0, Rv=0.0, Rh=0.0)
    if V > 0:
        if a.pasivo:
            g = cim.gamma if cim.agua is None or cim.agua >= m.tacon else cim.gamma_sat - GAMMA_W
            kp = tan(radians(45 + (0 if corto else cim.phi) / 2))**2
            out["R"] = min(kp * g * (cim.D + m.tacon)**2 / 2 / EC7["pasivo"], a.limite_pasivo * H)
        tc = cim.tan_contacto
        if tc is None:
            tc = min(0.8 * tan(radians(cim.phi)), tan(radians(2 * cim.phi / 3)) if cim.prefabricado else inf)
        gr = obra["deslizamiento"]
        out["Rh"] = (min(Be * cim.su / gr, 0.4 * V) if corto else V * tc / gr) + out["R"]
        F["deslizamiento"] = out["Rh"] / H if H > 0 else inf
    if B > 1e-6:
        out["hundimiento"] = presion_ec7(cim, B, H, Vh, m.largo, corto, 0.0 if t.u(0.0) > 0 else cim.agua)
        out["p"] = Vh / B
        out["Rv"] = out["hundimiento"]["p"] * B / obra["hundimiento"]
        F["hundimiento"] = out["Rv"] / Vh
    return out


def _combinacion(m, capas, cim, a, tabla, nombre, grupo, psi, agua, kh, corto):
    t, q = _Trasdos(m, capas, a.talud, agua), psi * a.sobrecarga
    planos = _planos(m, t)
    estatico = _empuje(t, planos, q, a.delta)
    zona_q = m.B - m.x_coronacion if m.talon > 0 else 0.0
    opciones = [False, True] if q > 0 and zona_q > 0 else [False]
    hipotesis = []
    for signo in ([1, -1] if kh and a.kv else [0]):
        kv = signo * a.kv
        sismico = _empuje(t, planos, q, a.delta, kh, kv) if kh else None
        for con_q in opciones:
            h = _hipotesis(m, t, cim, a, estatico, sismico, planos, q, con_q, zona_q, kh, kv, corto, tabla, grupo)
            txt = []
            if len(opciones) > 1:
                txt.append("sobrecarga también sobre el talón" if con_q else "sobrecarga solo detrás del muro")
            if kv:
                txt.append("sismo vertical hacia " + ("arriba" if kv > 0 else "abajo"))
            h["texto"] = " y ".join(txt)
            hipotesis.append(h)
    comp = {}
    for modo in NOMBRES:
        peor = min(hipotesis, key=lambda h: h["F"][modo])
        comp[modo] = Comprobacion(modo, peor["F"][modo], tabla[modo][grupo], peor["texto"])
    base = min(hipotesis, key=lambda h: h["F"]["hundimiento"])
    esf = {k: max((h["esfuerzos"][k] for h in hipotesis), key=lambda e: abs(e["M"])) for k in ("alzado", "puntera", "talon")}
    esf["alzado"] = dict(esf["alzado"], ley=max((h["esfuerzos"]["ley"] for h in hipotesis), key=lambda l: abs(l[-1]["M"])))
    return Combinacion(nombre, grupo, comp, base, esf, estatico, hipotesis)


def _hipotesis(m, t, cim, a, estatico, sismico, planos, q, con_q, zona_q, kh, kv, corto, tabla, grupo):
    # Verticales: pesos, sobrecarga y empujes. Horizontales: empujes e inercias
    muro, tierras = _pesos_muro(m), t.tierras(0.0)
    fuerzas = [(kh * W, (1 - kv) * W, x, y) for W, x, y in muro + tierras]
    if con_q:
        fuerzas.append((0.0, q * zona_q / cos(radians(a.talud)), m.x_coronacion + zona_q / 2, 0.0))
    empujes = [f for s in estatico for f in s.fuerzas()]
    if sismico:
        alto = planos[0][0]
        empujes.append(_incremento(estatico, sismico, 0.0, alto, m.B if m.talon > 0 else m.x_coronacion + m.trasera / 2))
    u_talon = t.u(0.0)
    U = u_talon * m.B / 2                       # subpresión triangular: nula en la puntera
    H, V, Mh, Mv = _suma(fuerzas + empujes)
    V, Mv = V - U, Mv - U * 2 * m.B / 3
    out = dict(H=H, V=V, Mv=Mv, Mh=Mh, U=U, E=_suma(empujes)[:2], con_q=con_q)
    F = out["F"] = dict.fromkeys(NOMBRES, 0.0)
    if V <= 0:
        out.update(x=None, e=None, B=0.0, tan_d=inf, sigma=None, contacto=0.0, hundimiento=None, p=inf, d=None,
                   esfuerzos=_esfuerzos(m, t, a, q, con_q, kh, kv, None, u_talon, 0.0))
        return out
    x = (Mv - Mh) / V
    Be, tan_d = max(0.0, 2 * min(x, m.B - x)), H / V
    # 4.6 Deslizamiento
    if corto:
        fc, cc = 0.0, cim.su
    else:
        fc, cc = 0.8 * tan(radians(cim.phi)), cim.c
        if cim.prefabricado:
            fc, cc = min(fc, 0.6), 0.0
        fc = fc if cim.tan_contacto is None else cim.tan_contacto
        cc = cc if cim.c_contacto is None else cim.c_contacto
    R = 0.0
    if a.pasivo:
        prof, kp = cim.D + m.tacon, tan(radians(45 + (0 if corto else cim.phi) / 2))**2
        g = cim.gamma if cim.agua is None or cim.agua >= m.tacon else cim.gamma_sat - GAMMA_W
        R = min(kp * g * prof**2 / 2, a.limite_pasivo * H)
    F["deslizamiento"] = (V * fc + Be * cc + R) / H if H > 0 else inf
    # 4.7 Vuelco rígido, sobre la arista
    F["vuelco_rigido"] = Mv / Mh if Mh > 0 else inf
    # 4.5.5 Hundimiento y 4.7.1 vuelco plástico, con el eje de giro retranqueado
    hw = 0.0 if u_talon > 0 else cim.agua
    hun = d = None
    if Be > 1e-6:
        hun = presion_hundimiento(cim, Be, tan_d, H, m.largo, corto, hw)
        F["hundimiento"] = hun["p"] / (V / Be)
        fd = tabla["deslizamiento"][grupo]
        p = presion_hundimiento(cim, Be, fd * tan_d, fd * H, m.largo, corto, hw)["p"]
        d = V / (2 * p) if p > 0 else inf
        F["vuelco_plastico"] = max(0.0, V * (Mv / V - d) / Mh) if Mh > 0 else inf
    # Tensiones en la base: ley lineal, sin tracciones
    e, sigma, contacto = m.B / 2 - x, None, 0.0
    if 0 < x < m.B:
        if abs(e) <= m.B / 6 + 1e-12:
            sigma, contacto = (V / m.B * (1 + 6 * e / m.B), V / m.B * (1 - 6 * e / m.B)), m.B
        else:
            contacto = 1.5 * Be
            sigma = (2 * V / contacto, 0.0) if e > 0 else (0.0, 2 * V / contacto)
    out.update(x=x, e=e, B=Be, tan_d=tan_d, sigma=sigma, contacto=contacto, hundimiento=hun, p=V / Be if Be > 1e-6 else inf, d=d, R=R,
               esfuerzos=_esfuerzos(m, t, a, q, con_q, kh, kv, sigma, u_talon, contacto))
    return out


# ---------------------------------------------------------------- esfuerzos para el armado
def _esfuerzos(m, t, a, q, con_q, kh, kv, sigma, u_talon, contacto):
    """
    Esfuerzos característicos: ley en el alzado y secciones de arranque de puntera y talón.
    M positivo tracciona el trasdós del alzado, la cara inferior de la puntera y la superior del talón.
    """
    delta = a.delta if a.delta is not None else (a.talud if m.talon > 0 else None)
    est = t.tramos(m.H, m.canto, m.x_coronacion, m.x_coronacion + m.trasera, q, delta)
    sis = t.tramos(m.H, m.canto, m.x_coronacion, m.x_coronacion + m.trasera, q, delta, kh, kv) if kh else None
    ley, n = [], 40
    for i in range(n + 1):
        z = m.altura * i / n
        y, xi, xt = m.H - z, m.puntera + m.desplome * (m.altura - z) / m.altura, m.x_coronacion + m.trasera * z / m.altura
        xc = (xi + xt) / 2
        fs = [f for s in _encima(est, y) for f in s.fuerzas()]
        if sis and z > 0:
            fs.append(_incremento(_encima(est, y), _encima(sis, y), y, z, xt - m.trasera * 0.6 * z / m.altura))
        r = z / m.altura
        for W, x, yy in ((m.desplome * r * z / 2, xi + 2 * m.desplome * r / 3, y + z / 3), (m.coronacion * z, m.puntera + m.desplome + m.coronacion / 2, y + z / 2),
                         (m.trasera * r * z / 2, m.x_coronacion + m.trasera * r / 3, y + z / 3)):
            fs.append((kh * W * m.gamma, (1 - kv) * W * m.gamma, x, yy))
        ley.append(dict(z=z, espesor=xt - xi, N=sum(f[1] for f in fs), V=sum(f[0] for f in fs),
                        M=sum(f[0] * (f[3] - y) - f[1] * (f[2] - xc) for f in fs)))
    cero = dict(M=0.0, V=0.0)
    out = dict(ley=ley, alzado={k: ley[-1][k] for k in "NVM"}, puntera=cero, talon=cero)
    if sigma is None:
        return out
    s1, s2 = sigma

    def reaccion(x):        # efectiva más subpresión
        if contacto >= m.B:
            r = s1 + (s2 - s1) * x / m.B
        else:
            r = max(0.0, s1 * (1 - x / contacto) if s1 > 0 else s2 * (1 - (m.B - x) / contacto))
        return r + u_talon * x / m.B

    def integra(x0, x1, brazo):
        """Fuerza y momento de la reacción entre x0 y x1: exactos, por tramos lineales"""
        c = contacto if s1 > 0 else m.B - contacto
        xs, f, mo = [x0] + ([c] if x0 < c < x1 else []) + [x1], 0.0, 0.0
        for a_, b_ in zip(xs, xs[1:]):
            r = [reaccion(x) for x in (a_ + 1e-12, (a_ + b_) / 2, b_ - 1e-12)]
            f += (b_ - a_) * (r[0] + 4 * r[1] + r[2]) / 6
            mo += (b_ - a_) * (r[0] * brazo(a_) + 4 * r[1] * brazo((a_ + b_) / 2) + r[2] * brazo(b_)) / 6
        return f, mo
    if m.puntera > 0:
        f, mo = integra(0.0, m.puntera, lambda x: m.puntera - x)
        w = m.puntera * m.canto * m.gamma * (1 - kv)
        out["puntera"] = dict(V=f - w, M=mo - w * m.puntera / 2)
    if m.talon > 0:
        xb = m.B - m.talon
        f, mo = integra(xb, m.B, lambda x: x - xb)
        cargas = [((1 - kv) * W, x) for W, x, _ in t.tierras(xb)] + [((1 - kv) * m.talon * m.canto * m.gamma, xb + m.talon / 2)]
        if con_q:
            cargas.append((q * m.talon / cos(radians(a.talud)), xb + m.talon / 2))
        plano = _planos(m, t)
        ev = [f for s in _empuje(t, plano, q, a.delta) for f in s.fuerzas()]
        if kh:
            ev.append(_incremento(_empuje(t, plano, q, a.delta), _empuje(t, plano, q, a.delta, kh, kv), 0.0, plano[0][0], m.B))
        cargas.append((sum(f[1] for f in ev), m.B))
        out["talon"] = dict(V=sum(w for w, _ in cargas) - f, M=sum(w * (x - xb) for w, x in cargas) - mo)
    return out


def _encima(tramos, y):
    """Parte de los tramos por encima de la altura y"""
    out = []
    for s in tramos:
        if s.y1 <= y + 1e-12:
            continue
        if s.y2 < y:
            k = (s.y1 - y) / (s.y1 - s.y2)
            s = Tramo(s.y1, y, s.p1, s.p1 + k * (s.p2 - s.p1), s.u1, s.u1 + k * (s.u2 - s.u1), s.x1, s.x1 + k * (s.x2 - s.x1), s.angulo, s.alfa)
        out.append(s)
    return out


def _avisos(m, capas, cim, a, combis, ec7=False):
    out = []
    b = combis[0].base
    if ec7:
        if any(h["e"] is None or abs(h["e"]) > m.B / 3 for c in combis for h in c.hipotesis):
            out.append("Con las acciones mayoradas la excentricidad pasa de un tercio del ancho: el Eurocódigo 7 pide precauciones "
                       "especiales, como contar con 10 cm de tolerancia en las dimensiones")
    elif b["e"] is not None and abs(b["e"]) > m.B / 6 + 1e-9:
        out.append("En la combinación casi permanente la resultante sale del núcleo central: la Guía recomienda que quede dentro")
    if any(c.base["x"] is None or not 0 < c.base["x"] < m.B for c in combis):
        out.append("En alguna combinación la resultante cae fuera de la zapata: el muro vuelca")
    if any((c.base["hundimiento"] or {}).get("psi", 0) > radians(30) for c in combis):
        out.append("Con esta pendiente delante del muro el estudio de la estabilidad global es inexcusable")
    if a.agua_fallo is None:
        out.append("No se estudia el fallo del drenaje. Conviene hacerlo, salvo que se justifique que no puede fallar" if ec7 else
                   "No se estudia el fallo del drenaje: la Guía lo pide como situación accidental, salvo que se justifique otra cosa")
    if ec7 and a.kh > 0:
        out.append("Con Eurocódigos, el sismo se comprueba con el Eurocódigo 8-5, que aquí no se aplica. Esta combinación, con acciones "
                   "sin mayorar y las resistencias del Eurocódigo 7, es solo orientativa")
    if any(c.c > 0 for c in capas):
        t = _Trasdos(m, [replace(c, c=0.0) for c in capas], a.talud, a.agua)
        con, sin_c = (sum(f[0] for s in ts for f in s.fuerzas()) for ts in (
            combis[0].tramos, _empuje(t, _planos(m, t), (1.0 if ec7 else a.psi2) * a.sobrecarga, a.delta)))
        if con < 0.8 * sin_c:
            out.append(f"La cohesión del trasdós baja el empuje un {100 * (1 - con / sin_c):.0f} %, de {sin_c:.0f} a {con:.0f} kN/m. "
                       "Puede perderse con el agua o las grietas, y la Guía supone sin cohesión los rellenos artificiales: comprueba también con c = 0")
    if cim.talud > atan(0.10) * 180 / pi or a.talud > atan(0.10) * 180 / pi:
        out.append("Terreno con pendiente mayor del 10 %: hay que comprobar además la estabilidad global")
    if a.kh > 0 and any(radians(a.talud) + atan(a.kh / (1 - a.kv)) > radians(c.phi) for c in capas):
        out.append("Con este sismo el talud del terreno no es estable: Mononobe-Okabe se calcula con el criterio del Eurocódigo 8")
    return out


def informe(r: Resultados) -> str:
    """Tabla de texto con los coeficientes de cada combinación"""
    lin = [f"{'Combinación':32}" + "".join(f"{n:>20}" for n in (NOMBRES[k] for k in r.combinaciones[0].comprobaciones))]
    for c in r.combinaciones:
        lin.append(f"{c.nombre:32}" + "".join(f"{x.F:9.2f} ≥ {x.exigido:.2f} {'sí' if x.cumple else 'NO'}".rjust(20)
                                              for x in c.comprobaciones.values()))
    return "\n".join(lin + [""] + r.avisos + ["Falta comprobar la estabilidad global y el armado."])
