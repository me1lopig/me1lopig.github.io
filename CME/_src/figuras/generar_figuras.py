"""Dibuja las figuras estáticas en SVG (solo biblioteca estándar).
Lienzos de 460 de ancho y letra de 15, para que los rótulos se lean también en el móvil."""
import math
from pathlib import Path
D = Path(__file__).parent
AZ, TI, RO, OC, GR, CL = "#1f4e79", "#22303c", "#b23a2b", "#a8641f", "#8d949b", "#e3edf7"

def svg(nombre, w, h, cuerpo, etiqueta):
    (D / nombre).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{etiqueta}" '
        f'font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="{TI}"><defs>'
        + "".join(f'<marker id="{i}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>' for i, c in (("f", TI), ("r", RO), ("a", AZ), ("o", OC)))
        + f'</defs><rect width="{w}" height="{h}" fill="#fff"/>{cuerpo}</svg>', encoding="utf-8")

def t(x, y, s, a="start", **k):
    return f'<text x="{x}" y="{y}" text-anchor="{a}"' + "".join(f' {c.replace("_","-")}="{v}"' for c, v in k.items()) + f'>{s}</text>'
def p(d, relleno="none", c=TI, g=1.3, m=""): return f'<path d="{d}" fill="{relleno}" stroke="{c}" stroke-width="{g}" stroke-linejoin="round" stroke-linecap="round" {m}/>'
def rect(x, y, w, h, f, c=TI, g=1.3, m=""): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" stroke="{c}" stroke-width="{g}" {m}/>'
IDS = {RO: "r", AZ: "a", OC: "o", TI: "f"}
def fl(x1, y1, x2, y2, c=RO, g=2.4): return p(f"M{x1},{y1} L{x2},{y2}", c=c, g=g, m=f'marker-end="url(#{IDS[c]})"')
def cota(x1, y1, x2, y2): return p(f"M{x1},{y1} L{x2},{y2}", g=1.1, m='marker-start="url(#f)" marker-end="url(#f)"')
def sub(a, b): return f'{a}<tspan dy="4" font-size="11">{b}</tspan>'
def nudo(x, y, r=4.5, f=AZ, c="#fff"): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" stroke="{c}" stroke-width="1.3"/>'
def linea(*q, c=AZ, g=3.2): return p("M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in q), c=c, g=g)
def giro(x, y, r=15, c=RO):       # giro antihorario
    a, b = math.radians(-50), math.radians(200)
    return p(f"M{x+r*math.cos(a):.1f},{y-r*math.sin(a):.1f} A{r},{r} 0 1 0 {x+r*math.cos(b):.1f},{y-r*math.sin(b):.1f}", c=c, g=2, m=f'marker-end="url(#{IDS[c]})"')
def suelo(x, y, w=34, ang=0):     # línea de terreno rayada, con (x, y) en el centro
    s = p(f"M{-w/2},0 H{w/2}", g=1.8) + "".join(p(f"M{-w/2+4+k*7},0 l-5,7", c=GR, g=1.1) for k in range(int(w // 7)))
    return f'<g transform="translate({x},{y}) rotate({ang})">{s}</g>'
def articulado(x, y, movil=False, ang=0):
    s = p("M0,0 L-10,16 H10 z", "#fff", g=1.6)
    if movil: s += f'<circle cx="-6" cy="20" r="3.6" fill="#fff" stroke="{TI}" stroke-width="1.4"/><circle cx="6" cy="20" r="3.6" fill="#fff" stroke="{TI}" stroke-width="1.4"/>'
    return f'<g transform="translate({x},{y}) rotate({ang})">{s}</g>' + suelo(x - math.sin(math.radians(ang)) * (24 if movil else 16), y + math.cos(math.radians(ang)) * (24 if movil else 16), 32, ang)

def fig1():
    s = ""
    def cab(x, y, a, b): return t(x, y, a, "middle", font_weight=700) + t(x, y + 18, b, "middle", font_size=13.5, fill="#51606e")
    # articulada plana
    s += cab(115, 22, "Articulada plana", "2 gdl por nudo: u, v")
    I = [(35 + 40 * k, 132) for k in range(5)]; S = [(55 + 40 * k, 86) for k in range(4)]
    for a, b in zip(I, I[1:]): s += linea(a, b, g=2.4)
    for a, b in zip(S, S[1:]): s += linea(a, b, g=2.4)
    for k in range(4): s += linea(I[k], S[k], I[k+1], g=2.4)
    s += articulado(*I[0]) + articulado(*I[4], movil=True) + "".join(f'<circle cx="{x}" cy="{y}" r="4" fill="#fff" stroke="{AZ}" stroke-width="1.8"/>' for x, y in I + S)
    s += "".join(fl(x, 56, x, 78) for x in (95, 135))
    # pórtico plano
    s += cab(345, 22, "Pórtico plano", "3 gdl por nudo: u, v, θ")
    for x in (275, 345, 415): s += linea((x, 160), (x, 60)) + suelo(x, 160)
    for y in (60, 110): s += linea((275, y), (415, y))
    s += "".join(nudo(x, y) for x in (275, 345, 415) for y in (60, 110))
    # emparrillado
    s += cab(115, 216, "Emparrillado", "3 gdl por nudo: w, θx, θy")
    P = lambda i, j: (52 + 38 * i + 17 * j, 330 - 22 * j + 7 * i)
    for i in range(4): s += linea(P(i, 0), P(i, 3), g=2.6)
    for j in range(4): s += linea(P(0, j), P(3, j), g=2.6)
    for i, j in ((1, 1), (2, 1), (1, 2), (2, 2)): x, y = P(i, j); s += fl(x, y - 32, x, y - 6)
    # pórtico espacial
    s += cab(345, 216, "Pórtico espacial", "6 gdl por nudo")
    Q = lambda i, j, k: (278 + 74 * i + 36 * j, 380 - 26 * j - 48 * k)
    for k in (1, 2):
        for j in (0, 1): s += linea(Q(0, j, k), Q(1, j, k), g=2.6, c=AZ if j == 0 else "#7f9dbb")
        for i in (0, 1): s += linea(Q(i, 0, k), Q(i, 1, k), g=2.6)
    for i in (0, 1):
        for j in (1, 0): s += linea(Q(i, j, 0), Q(i, j, 2), g=2.6, c=AZ if j == 0 else "#7f9dbb") + suelo(*Q(i, j, 0), 24)
    s += "".join(nudo(*Q(i, j, k), 4) for i in (0, 1) for j in (0, 1) for k in (1, 2))
    svg("t1/fig-1-1-tipos.svg", 460, 400, s, "Cuatro tipos de estructuras de barras: articulada plana, pórtico plano, emparrillado y pórtico espacial, con sus grados de libertad por nudo")

def fig2():
    s = ""; pasos = [("Estructura real", "geometría, material, uniones, terreno"), ("Modelo", "ejes de las barras, vínculos y cargas"), ("Discretización", "barras unidas en un número finito de nudos"), ("Sistema de ecuaciones", "F = K u"), ("Resultados", "movimientos, esfuerzos y reacciones")]
    for i, (a, b) in enumerate(pasos):
        y = 14 + i * 74
        s += rect(96, y, 330, 50, CL if i else "#f6efe2", AZ if i else OC, 1.5, 'rx="8"') + t(261, y + 21, a, "middle", font_weight=700) + t(261, y + 40, b, "middle", font_size=14)
        if i < 4: s += fl(261, y + 51, 261, y + 72, TI, 1.8)
    s += p("M96,335 H48 V39 H92", c=RO, g=2, m='marker-end="url(#r)"') + f'<text transform="translate(38,187) rotate(-90)" text-anchor="middle" fill="{RO}" font-weight="600">validación</text>'
    svg("t1/fig-1-2-modelo.svg", 460, 372, s, "De la estructura real al modelo, la discretización, el sistema de ecuaciones y los resultados, que se validan con la estructura real")

def fig3():
    s = ""; cx = [80, 230, 380]
    def cab(x, y, *l): return "".join(t(x, y + 17 * i, q, "middle", font_weight=700 if i == 0 else 400, font_size=15 if i == 0 else 13.5) for i, q in enumerate(l))
    s += cab(80, 20, "Empotramiento", "3 reacciones") + linea((80, 60), (80, 118)) + suelo(80, 118) + fl(26, 118, 58, 118) + fl(80, 168, 80, 132) + giro(80, 104, 19)
    s += cab(230, 20, "Articulado fijo", "2 reacciones") + linea((230, 60), (230, 110)) + articulado(230, 110) + fl(174, 112, 212, 112) + fl(230, 174, 230, 140)
    s += cab(380, 20, "Articulado móvil", "1 reacción") + linea((380, 60), (380, 106)) + articulado(380, 106, True) + fl(380, 178, 380, 144)
    s += p("M14,194 H446", c="#d6e2ee", g=1.2)
    s += cab(80, 218, "Emp. deslizante", "2 reacciones") + linea((80, 258), (80, 304)) + p("M62,304 H98", g=2.4) + "".join(f'<circle cx="{x}" cy="309" r="4" fill="#fff" stroke="{TI}" stroke-width="1.4"/>' for x in (68, 80, 92)) + suelo(80, 314) + fl(80, 362, 80, 328) + giro(80, 290, 19)
    s += cab(230, 218, "Nudo rígido", "conserva el ángulo") + linea((186, 330), (226, 290), (274, 330)) + p("M186,330 Q196,300 222,278 Q252,292 284,322", c=RO, g=1.8, m='stroke-dasharray="5 4"') + nudo(226, 290, 5.5)
    s += cab(380, 218, "Nudo articulado", "gira cada barra") + linea((336, 330), (376, 290), (424, 330)) + p("M336,330 Q346,310 370,279 M370,279 Q412,298 434,322", c=RO, g=1.8, m='stroke-dasharray="5 4"') + f'<circle cx="376" cy="290" r="5.5" fill="#fff" stroke="{AZ}" stroke-width="2.2"/>'
    svg("t1/fig-1-3-vinculos.svg", 460, 372, s, "Apoyos en el plano con sus reacciones: empotramiento, tres; articulado fijo, dos; articulado móvil, una; empotramiento deslizante, dos. Nudo rígido y nudo articulado")

def ejes(x, y, ang, c, n1, n2, L=44, d=(6, 5), q1=(0, 0), q2=(0, 0)):
    a = math.radians(ang); x1, y1 = x + L*math.cos(a), y - L*math.sin(a); x2, y2 = x - L*math.sin(a), y - L*math.cos(a)
    return fl(x, y, f"{x1:.1f}", f"{y1:.1f}", c, 2) + fl(x, y, f"{x2:.1f}", f"{y2:.1f}", c, 2) + t(f"{x1+d[0]*math.cos(a)+2+q1[0]:.1f}", f"{y1-d[0]*math.sin(a)+5+q1[1]:.1f}", n1, fill=c, font_weight=600) + t(f"{x2-8*math.sin(a)+q2[0]:.1f}", f"{y2-8*math.cos(a)+2+q2[1]:.1f}", n2, "middle", fill=c, font_weight=600)

def fig4():
    s = ejes(26, 330, 0, TI, "X", "Y", 46)
    N = [(110, 290), (110, 170), (270, 110), (380, 230)]
    s += linea(*N) + suelo(*N[0])
    s += articulado(380, 230, True, -35)
    s += ejes(110, 170, 0, RO, "x", "y", 46)
    a = math.degrees(math.atan2(60, 160)); mx, my = 178, 144.5
    s += ejes(mx, my, a, AZ, "x′", "y′", 44, q1=(-10, 20))
    s += ejes(380, 230, 35, OC, sub("x", "n"), sub("y", "n"), 44, q2=(-14, 8))
    s += "".join(nudo(*q, 5) for q in N[1:])
    s += t(100, 336, "de referencia", font_weight=600) + t(100, 354, "sitúa la estructura", font_size=13.5)
    s += t(16, 88, "global", fill=RO, font_weight=600) + t(16, 106, "movimientos", font_size=13.5) + t(16, 122, "de los nudos", font_size=13.5)
    s += t(196, 40, "local", fill=AZ, font_weight=600) + t(196, 58, "propio de cada barra", font_size=13.5)
    s += t(308, 296, "nodal", fill=OC, font_weight=600) + t(308, 314, "para un apoyo inclinado", font_size=13.5)
    svg("t1/fig-1-4-ejes.svg", 474, 366, s, "Pórtico con sus cuatro sistemas de coordenadas: de referencia, global en un nudo, local en una barra y nodal en un apoyo inclinado")

def fig5():
    N = {1: (110, 270), 2: (110, 165), 3: (260, 50), 5: (260, 165), 4: (260, 270)}
    s = "".join(linea(N[a], N[b]) for a, b in ((1, 2), (2, 3), (2, 5), (5, 3), (4, 5))) + suelo(*N[1]) + suelo(*N[4])
    for n, (x, y) in N.items():
        if n in (2, 3, 5): s += fl(x, y, x + 40, y) + fl(x, y, x, y - 40) + giro(x, y, 15) + nudo(x, y, 5)
    for n, dx, dy in ((1, -22, 0), (2, -30, 6), (3, -30, -8), (5, 14, 24), (4, 24, 0)): x, y = N[n]; s += f'<circle cx="{x+dx}" cy="{y+dy-5}" r="11" fill="{CL}"/>' + t(x + dx, y + dy, n, "middle", font_weight=700)
    s += t(330, 214, "5 nudos, 5 barras", font_weight=600, font_size=14) + t(330, 234, "gdl = 3 · 3 = 9", fill=RO, font_weight=600, font_size=14) + t(330, 254, "GH = 6", fill=OC, font_weight=600, font_size=14)
    svg("t1/fig-1-5-portico.svg", 460, 292, s, "Pórtico plano de cinco nudos y cinco barras con dos empotramientos y los tres grados de libertad de cada nudo libre")

def fig6():
    s = ""; C = {"E": ("Equilibrio", CL, AZ), "L": ("Comportamiento", "#f3f4f6", TI), "C": ("Compatibilidad", "#f6efe2", OC)}
    def fila(y, tit, orden, inc, c):
        q = t(12, y, tit, font_weight=700, fill=c) + t(448, y, inc, "end", font_size=14)
        for i, k in enumerate(orden):
            n, f, b = C[k]; x = 12 + i * 152; q += rect(x, y + 14, 130, 40, f, b, 1.5, 'rx="7"') + t(x + 65, y + 39, f"{i+1}. {n}", "middle", font_size=13.5)
            if i < 2: q += fl(x + 131, y + 34, x + 150, y + 34, TI, 1.8)
        return q
    s += fila(26, "Isostática", "ELC", "esfuerzos → deform. → movim.", TI)
    s += fila(116, "Método de la compatibilidad", "ELC", "incógnitas: fuerzas", OC)
    s += fila(206, "Método del equilibrio", "LCE", "incógnitas: movimientos", AZ)
    s += t(230, 292, "En los dos métodos, el sistema de ecuaciones sale del paso 3", "middle", font_size=14)
    svg("t1/fig-1-6-metodos.svg", 460, 304, s, "Orden en que se usan el equilibrio, el comportamiento y la compatibilidad en una estructura isostática y en los dos métodos")

def pared(x, y, h=54, izq=True):
    s = p(f"M{x},{y-h/2} V{y+h/2}", g=2.2); d = -1 if izq else 1
    return s + "".join(p(f"M{x},{y-h/2+4+k*9} l{d*8},{8}", c=GR, g=1.1) for k in range(int(h // 9)))
def barra2(y, xa=60, xb=230, xc=390, dx=0): return rect(xa, y - 13, xb - xa + dx, 26, CL, AZ, 1.6) + rect(xb + dx, y - 8, xc - xb, 16, CL, AZ, 1.6)

def fig7():
    s = t(12, 20, "Problema", font_weight=700) + pared(60, 62) + barra2(62) + pared(390, 62, izq=False) + fl(230, 62, 278, 62) + t(262, 46, "F", fill=RO, font_weight=700) + t(140, 67, sub("k", "1"), "middle") + t(334, 67, sub("k", "2"), "middle", font_size=14)
    s += t(12, 118, "Método del equilibrio: la incógnita es u", font_weight=700, fill=AZ) + pared(60, 160) + barra2(160, dx=16) .replace('width="160"', 'width="144"') + pared(390, 160, izq=False)
    s += p("M230,136 V192", c=GR, g=1.2, m='stroke-dasharray="4 3"') + fl(230, 188, 246, 188, AZ, 2) + t(252, 193, "u", fill=AZ, font_weight=700)
    s += t(12, 226, "Método de la compatibilidad: la incógnita es X", font_weight=700, fill=OC)
    s += pared(60, 266) + barra2(266, dx=16) + fl(246, 266, 292, 266) + t(276, 250, "F", fill=RO, font_weight=700) + p("M390,240 V292", c=GR, g=1.2, m='stroke-dasharray="4 3"') + t(414, 262, sub("u", "0"), fill=OC, font_weight=700) + fl(390, 288, 406, 288, OC, 2)
    s += pared(60, 330) + barra2(330) + fl(390, 330, 430, 330, OC) + t(436, 335, "X", fill=OC, font_weight=700) + t(26, 335, "+", "middle", font_size=20)
    svg("t1/fig-1-7-dos-metodos.svg", 460, 362, s, "Barra de dos tramos entre dos apoyos con una fuerza en la unión. En un método la incógnita es el movimiento u, y en el otro la reacción X del apoyo que se libera")

def fig8():
    y = 74
    s = pared(50, y, 70) + rect(50, y - 20, 190, 40, CL, AZ, 1.6) + rect(240, y - 11, 142, 22, CL, AZ, 1.6)
    s += nudo(240, y, 5) + nudo(382, y, 5) + fl(240, y, 292, y) + fl(382, y, 440, y) + t(274, y - 26, "35 kN", "middle", fill=RO, font_weight=700) + t(414, y - 14, "70 kN", "middle", fill=RO, font_weight=700)
    s += t(145, 26, "A₁ = 2000 mm²", "middle", font_size=14) + t(330, 26, "A₂ = 1000 mm²", "middle", font_size=14)
    s += t(236, y + 40, "1", "middle", font_weight=700) + t(382, y + 40, "2", "middle", font_weight=700) + cota(50, 136, 240, 136) + cota(240, 136, 382, 136) + t(145, 156, "2,0 m", "middle") + t(311, 156, "1,5 m", "middle")
    svg("t1/fig-1-8-ejemplo.svg", 460, 168, s, "Barra de acero de dos tramos empotrada a la izquierda, con 35 kN en la unión y 70 kN en el extremo")

# ---------- Tema 2 ----------
def rot(x, y, a, r, d=0):          # punto a distancia r según el ángulo a (grados) y d en la perpendicular
    q = math.radians(a); return x + r*math.cos(q) - d*math.sin(q), y - r*math.sin(q) - d*math.cos(q)
def fr(x, y, a, r0, r1, c=RO, g=2.2):
    (x1, y1), (x2, y2) = rot(x, y, a, r0), rot(x, y, a, r1); return fl(f"{x1:.1f}", f"{y1:.1f}", f"{x2:.1f}", f"{y2:.1f}", c, g)
def rotulo(x, y, a, r, s, c=RO, d=0, an="middle", **k):
    q, w = rot(x, y, a, r, d); return t(f"{q:.1f}", f"{w+5:.1f}", s, an, fill=c, font_weight=600, **k)
def barra_ij(I, J, art=False, g=5):
    s = linea(I, J, g=g)
    return s + "".join(f'<circle cx="{x}" cy="{y}" r="6" fill="#fff" stroke="{AZ}" stroke-width="2.2"/>' if art else nudo(x, y, 6) for x, y in (I, J))

def fig21():
    s = ""; A = 28
    def caso(x0, y0, art, global_, tit, sub1):
        I = (x0, y0); J = rot(x0, y0, A, 112); q = t(x0 + 55, y0 - 142, tit, "middle", font_weight=700) + t(x0 + 55, y0 - 124, sub1, "middle", font_size=13.5, fill="#51606e")
        q += barra_ij(I, (round(J[0], 1), round(J[1], 1)), art); a = 0 if global_ else A; c = RO if global_ else AZ; D = "Δ" if global_ else "δ"
        for (x, y), n in ((I, "I"), (J, "J")):
            q += fr(x, y, a, 8, 38, c) + fr(x, y, a + 90, 8, 38, c)
            q += rotulo(x, y, a, 58 if n == "J" else 54, sub(D, n + "x"), c, 0 if n == "J" else -15) + (rotulo(x, y, 90, 52, sub(D, n + "y"), c) if global_ else rotulo(x, y, a + 90, 48, sub(D, n + "y"), c, 14 if n == "I" else 12))
            if not art: q += giro(x, y, 17, OC) + rotulo(x, y, a - 90 if n == "J" else a - 125, 30, sub("θ", n), OC)
        return q
    s += caso(64, 172, True, False, "Biarticulada", "ejes locales") + caso(280, 172, True, True, "Biarticulada", "ejes globales")
    s += caso(64, 372, False, False, "Rígida", "ejes locales") + caso(280, 372, False, True, "Rígida", "ejes globales")
    svg("t2/fig-2-1-ejes.svg", 460, 412, s, "Movimientos de los extremos de una barra biarticulada y de una barra rígida, en ejes locales y en ejes globales")

def fig22():
    s = ""
    def doble(x1, y1, x2, y2, c): return fl(x1, y1, x2, y2, c, 2) + fl(x1, y1, x1 + (x2-x1)*.8, y1 + (y2-y1)*.8, c, 2)
    s += t(230, 22, "Emparrillado: plano x′y′ horizontal", "middle", font_weight=700)
    I, J = (110, 96), (312, 128); s += barra_ij(I, J)
    for (x, y), n in ((I, "I"), (J, "J")):
        s += doble(x + 8, y + 1.3, x + 54, y + 8.5, OC) + t(x + (76 if n == "J" else 44), y + (18 if n == "J" else 28), sub("φ", n + "x"), "middle", fill=OC, font_weight=600)
        s += doble(x + 6, y - 5, x + 36, y - 34, OC) + t(x + 52, y - 36, sub("φ", n + "y"), "middle", fill=OC, font_weight=600)
        s += fl(x, y - 8, x, y - 48) + t(x - 12, y - 40, sub("δ", n + "z"), "end", fill=RO, font_weight=600)
    s += p("M14,168 H446", c="#d6e2ee", g=1.2) + t(230, 194, "Barra espacial", "middle", font_weight=700)
    I, J = (110, 290), (312, 322); s += barra_ij(I, J)
    for (x, y), n in ((I, "I"), (J, "J")):
        s += doble(x + 8, y + 1.3, x + 66, y + 10.5, OC) + fl(x + 8, y + 1.3, x + 38, y + 6) + t(x + 104 if n == "J" else x + 72, y + 16 if n == "J" else y + 34, f'<tspan fill="{RO}">{sub("δ", n+"x")}</tspan><tspan dy="-4">, </tspan><tspan fill="{OC}">{sub("φ", n+"x")}</tspan>', "middle", font_weight=600)
        s += doble(x, y - 8, x, y - 66, OC) + fl(x, y - 8, x, y - 36) + t(x - 10, y - 52, f'<tspan fill="{RO}">{sub("δ", n+"y")}</tspan><tspan dy="-4">, </tspan><tspan fill="{OC}">{sub("φ", n+"y")}</tspan>', "end", font_weight=600)
        s += doble(x - 6, y + 5, x - 46, y + 40, OC) + fl(x - 6, y + 5, x - 26, y + 22.5) + t(x - 44, y + 58, f'<tspan fill="{RO}">{sub("δ", n+"z")}</tspan><tspan dy="-4">, </tspan><tspan fill="{OC}">{sub("φ", n+"z")}</tspan>', "middle", font_weight=600)
    s += t(230, 412, "Flecha doble: giro alrededor de ese eje", "middle", font_size=14, fill="#51606e")
    svg("t2/fig-2-2-espacio.svg", 460, 424, s, "Barra de emparrillado con dos giros y un desplazamiento por extremo, y barra espacial con tres desplazamientos y tres giros por extremo")

def viga(y, w, x0=70, x1=300, esc=1):   # deformada w(s) hacia arriba
    return p("M" + " L".join(f"{x0+(x1-x0)*k/40:.1f},{y-esc*w(k/40):.1f}" for k in range(41)), c=AZ, g=3.2)
def fig23():
    s = ""
    def caso(y, w, esc, carga, *txt):
        q = pared(70, y, 50) + p(f"M70,{y} H300", c=GR, g=1.4, m='stroke-dasharray="5 4"') + viga(y, w, esc=esc) + carga
        return q + "".join(t(330, y - 22 + 21 * i, x, font_size=14.5) for i, x in enumerate(txt))
    s += t(12, 22, "1. Voladizo con una fuerza unidad en J", font_weight=700)
    s += caso(82, lambda r: (3*r*r - r**3) / 2, 30, fl(300, 100, 300, 58), "v = L³/3EI", "θ = L²/2EI") + t(286, 116, "1", fill=RO, font_weight=700)
    s += t(12, 146, "2. Voladizo con un momento unidad en J", font_weight=700)
    s += caso(206, lambda r: r*r, 30, giro(300, 176, 17), "v = L²/2EI", "θ = L/EI") + t(272, 166, "1", fill=RO, font_weight=700)
    s += t(12, 256, "3. Equilibrio: las fuerzas en I salen de las de J", font_weight=700) + barra_ij((90, 322), (300, 322))
    for x, n in ((90, "I"), (300, "J")): s += fl(x, 314, x, 282) + fl(x + 7, 322, x + 42, 322) + giro(x, 322, 19) + t(x - 16 if n == "I" else x + 18, 288, sub("P′", n + "y"), "end" if n == "I" else "start", fill=RO, font_weight=600) + t(x + 48, 318 if n == "J" else 344, sub("P′", n + "x"), fill=RO, font_weight=600) + t(x - 26, 352, sub("M", n), "middle", fill=RO, font_weight=600)
    s += cota(90, 372, 300, 372) + t(195, 390, "L", "middle")
    svg("t2/fig-2-3-deduccion.svg", 460, 402, s, "Voladizo con una fuerza unidad y con un momento unidad en el extremo J, y equilibrio de la barra completa")

def fig24():
    s = t(12, 22, "Fuerzas en los extremos (positivas según los ejes)", font_weight=700) + barra_ij((120, 82), (320, 82))
    for x, n in ((120, "I"), (320, "J")): s += fl(x, 74, x, 40) + fl(x + 7, 82, x + 44, 82) + giro(x, 82, 19)
    s += t(110, 50, sub("P′", "Iy"), "end", fill=RO, font_weight=600) + t(330, 50, sub("P′", "Jy"), fill=RO, font_weight=600) + t(172, 76, sub("P′", "Ix"), fill=RO, font_weight=600) + t(370, 87, sub("P′", "Jx"), fill=RO, font_weight=600) + t(92, 114, sub("M", "I"), "end", fill=RO, font_weight=600) + t(292, 114, sub("M", "J"), "end", fill=RO, font_weight=600)
    s += t(12, 154, "Esfuerzos positivos en una rebanada", font_weight=700) + rect(190, 184, 80, 54, CL, AZ, 1.8)
    s += fl(188, 211, 146, 211, AZ) + fl(272, 211, 314, 211, AZ) + t(132, 216, "N", "end", fill=AZ, font_weight=700) + t(328, 216, "N", fill=AZ, font_weight=700)
    s += fl(180, 236, 180, 186, AZ) + fl(280, 186, 280, 236, AZ) + t(180, 178, "V", "middle", fill=AZ, font_weight=700) + t(280, 256, "V", "middle", fill=AZ, font_weight=700)
    s += p("M112,176 A44,44 0 0 0 112,246", c=OC, g=2.2, m='marker-start="url(#o)"') + p("M348,176 A44,44 0 0 1 348,246", c=OC, g=2.2, m='marker-start="url(#o)"') + t(76, 216, "M", "end", fill=OC, font_weight=700) + t(384, 216, "M", fill=OC, font_weight=700)
    svg("t2/fig-2-4-convenios.svg", 460, 268, s, "Fuerzas en los extremos de una barra, positivas según los ejes, y esfuerzos positivos en una rebanada: axil de tracción, cortante y flector que tracciona la fibra inferior")

def fig25():
    O = (110, 250); A = 32; s = ""
    s += fl(*O, 330, 250, RO, 2) + fl(*O, 110, 60, RO, 2) + t(338, 255, "x", fill=RO, font_weight=700) + t(110, 50, "y", "middle", fill=RO, font_weight=700)
    X, Y = rot(*O, A, 235), rot(*O, A + 90, 175); s += fl(*O, f"{X[0]:.1f}", f"{X[1]:.1f}", AZ, 2) + fl(*O, f"{Y[0]:.1f}", f"{Y[1]:.1f}", AZ, 2) + t(X[0] + 8, X[1], "x′", fill=AZ, font_weight=700) + t(Y[0] - 4, Y[1] - 8, "y′", "middle", fill=AZ, font_weight=700)
    a = rot(*O, A, 165); b = rot(*O, A, 165, 70)
    s += p(f"M{a[0]:.1f},{a[1]:.1f} L{b[0]:.1f},{b[1]:.1f}", c=AZ, g=1.4, m='stroke-dasharray="5 4"') + p(f"M{b[0]:.1f},{b[1]:.1f} V250 M{b[0]:.1f},{b[1]:.1f} H110", c=RO, g=1.4, m='stroke-dasharray="5 4"')
    s += fl(*O, f"{b[0]:.1f}", f"{b[1]:.1f}", TI, 3) + rotulo(*O, A, 95, sub("u′", "x"), AZ, -16) + t(a[0] + 2, (a[1] + b[1]) / 2 + 2, sub("u′", "y"), fill=AZ, font_weight=600) + t((110 + b[0]) / 2 + 12, 270, sub("u", "x"), "middle", fill=RO, font_weight=600) + t(98, (250 + b[1]) / 2 + 20, sub("u", "y"), "end", fill=RO, font_weight=600)
    s += p(f"M{O[0]+46},{O[1]} A46,46 0 0 0 {rot(*O, A, 46)[0]:.1f},{rot(*O, A, 46)[1]:.1f}", g=1.4) + t(O[0] + 56, O[1] - 12, "α", font_weight=700)
    s += t(300, 60, "el mismo vector,", font_size=14) + t(300, 78, "dos parejas de", font_size=14) + t(300, 96, "componentes", font_size=14)
    svg("t2/fig-2-5-giro.svg", 460, 286, s, "Un mismo desplazamiento con sus componentes en ejes globales y en ejes locales girados un ángulo alfa")

def fig26():
    N = {1: (70, 290), 2: (70, 182), 3: (214, 74), 5: (214, 182), 4: (214, 290)}; s = ""
    for a, b in ((1, 2), (2, 5), (5, 3), (4, 5)): s += linea(N[a], N[b], c="#a9bccf", g=3)
    s += linea(N[2], N[3], g=5) + suelo(*N[1]) + suelo(*N[4]) + "".join(nudo(*N[n], 5) for n in (2, 3, 5))
    for n, dx, dy in ((1, -24, -2), (2, -22, -6), (3, 20, -8), (5, 20, 6), (4, 24, -2)): x, y = N[n]; s += f'<circle cx="{x+dx}" cy="{y+dy-5}" r="11" fill="{CL}"/>' + t(x + dx, y + dy, n, "middle", font_weight=700)
    s += cota(70, 322, 214, 322) + t(142, 340, "4 m", "middle") + cota(262, 74, 262, 182) + t(270, 133, "3 m") + cota(262, 182, 262, 290) + t(270, 241, "3 m") + t(126, 112, "L = 5 m", "end", fill=AZ, font_weight=700)
    for i, x in enumerate(("Barra 2-3", "A = 80 cm²", "I = 6000 cm⁴", "E = 210 GPa", "cos α = 0,8", "sen α = 0,6")): s += t(330, 110 + 24 * i, x, font_weight=700 if i == 0 else 400)
    svg("t2/fig-2-6-ejemplo.svg", 460, 352, s, "Pórtico de cinco nudos con la barra 2-3 resaltada, de 4 metros en horizontal y 3 en vertical")

# ---------- Tema 3 ----------
def punto5(x0, y0, e): return {n: (x0 + e * x, y0 - e * y) for n, (x, y) in {1: (0, 0), 2: (0, 3), 3: (4, 6), 4: (4, 0), 5: (4, 3)}.items()}
BARRAS5 = ((1, 2, "a"), (2, 3, "b"), (5, 2, "c"), (5, 3, "d"), (5, 4, "e"))
def num_nudo(x, y, n): return f'<circle cx="{x:.1f}" cy="{y - 5:.1f}" r="11" fill="{CL}"/>' + t(f"{x:.1f}", f"{y:.1f}", n, "middle", font_weight=700)

def fig31():
    N = punto5(70, 262, 40); s = suelo(*N[1]) + suelo(*N[4])
    for i, j, n in BARRAS5:
        (a, b), (c, d) = N[i], N[j]; mx, my = a + 0.62 * (c - a), b + 0.62 * (d - b); s += linea(N[i], N[j]) + fl(f"{a+.5*(c-a):.1f}", f"{b+.5*(d-b):.1f}", f"{mx:.1f}", f"{my:.1f}", AZ, 2.2)
        dx, dy = {"a": (-17, 9), "b": (-12, -10), "c": (0, 23), "d": (17, 9), "e": (17, 9)}[n]; s += t((a + c) / 2 + dx, (b + d) / 2 + dy, n, "middle", fill=AZ, font_weight=700, font_style="italic")
    s += "".join(nudo(*N[n], 5) for n in (2, 3, 5)) + num_nudo(44, 262, 1) + num_nudo(46, 138, 2) + num_nudo(252, 24, 3) + num_nudo(258, 262, 4) + num_nudo(253, 150, 5)
    s += fl(292, 262, 330, 262, RO, 2) + fl(292, 262, 292, 224, RO, 2) + t(336, 267, "x", fill=RO, font_weight=700) + t(292, 216, "y", "middle", fill=RO, font_weight=700)
    for k, (x, g) in enumerate((("5 nudos", 700), ("3 movimientos por nudo", 400), ("5 barras", 700), ("la flecha va de I a J", 400))): s += t(292, 40 + 24 * k + (8 if k > 1 else 0), x, font_weight=g, font_size=14)
    svg("t3/fig-3-1-modelo.svg", 460, 292, s, "Pórtico de cinco nudos numerados y cinco barras, a, b, c, d y e, con una flecha que indica su sentido")

def fig32():
    s = t(16, 24, "Barras separadas del nudo 2", font_weight=700); O = (190, 158)
    s += nudo(*O, 9) + num_nudo(O[0] - 20, O[1] - 12, 2) + fl(O[0] - 92, O[1], O[0] - 14, O[1], TI, 3) + t(O[0] - 98, O[1] + 5, sub("F", "2"), "end", font_weight=700)
    for a, n, dx, dy, bx, by in ((-90, "a", 14, 6, 16, 6), (36.87, "b", -6, -13, -14, -10), (0, "c", 0, 24, 0, 22)):
        p1, p2, p3 = rot(*O, a, 34), rot(*O, a, 74), rot(*O, a, 150); s += linea(p2, p3, g=5) + fr(*p2, a, 0, -34, RO, 2.4)
        m, q = rot(*O, a, 52), rot(*O, a, 118); s += t(f"{m[0]+dx:.1f}", f"{m[1]+dy:.1f}", f'P<tspan dy="4" font-size="11">2</tspan><tspan dy="-11" font-size="11">{n}</tspan>', "start" if n == "a" else "middle", fill=RO, font_weight=700) + t(f"{q[0]+bx:.1f}", f"{q[1]+by:.1f}", n, "middle", fill=AZ, font_weight=700, font_style="italic")
    s += t(24, 282, "Nudo 2:", font_weight=700) + t(24, 306, f'F<tspan dy="4" font-size="11">2</tspan><tspan dy="-4"> es la suma de</tspan>') + t(24, 330, "las tres fuerzas P")
    svg("t3/fig-3-2-nudo.svg", 460, 344, s, "Nudo 2 con la fuerza exterior y los extremos de las barras a, b y c, cada uno con la fuerza que recibe del nudo")

def fig33():
    A, B, C = (80, 60), (80, 210), (280, 210); s = pared(80, 60) + pared(80, 210) + linea(A, C) + linea(B, C)
    s += nudo(*A, 5.5, "#fff", AZ) + nudo(*B, 5.5, "#fff", AZ) + nudo(*C, 5.5, "#fff", AZ) + num_nudo(104, 52, 1) + num_nudo(100, 200, 2) + num_nudo(300, 206, 3)
    s += fl(280, 220, 280, 262) + t(290, 252, "30 kN", fill=RO, font_weight=700) + cota(80, 288, 280, 288) + t(180, 306, "4 m", "middle") + cota(38, 60, 38, 210) + t(30, 140, "3 m", "end")
    s += t(196, 128, "1", fill=AZ, font_weight=700, font_style="italic") + t(180, 232, "2", "middle", fill=AZ, font_weight=700, font_style="italic")
    for k, x in enumerate(("A = 10 cm²", "E = 210 GPa", "en las dos barras")): s += t(330, 70 + 24 * k, x)
    svg("t3/fig-3-3-mensula.svg", 460, 318, s, "Ménsula de dos barras articuladas, una inclinada de 5 metros y otra horizontal de 4, con 30 kilonewtons hacia abajo en su extremo")

def fig34():
    N = punto5(110, 300, 40); s = suelo(*N[1]) + suelo(*N[4]) + "".join(linea(N[i], N[j]) for i, j, _ in BARRAS5) + "".join(nudo(*N[n], 5) for n in (2, 3, 5))
    s += num_nudo(84, 300, 1) + num_nudo(96, 206, 2) + num_nudo(296, 64, 3) + num_nudo(298, 300, 4) + num_nudo(293, 188, 5) + fl(44, 180, 100, 180) + t(66, 170, "30 kN", "middle", fill=RO, font_weight=700) + fl(270, 8, 270, 50) + t(262, 26, "60 kN", "end", fill=RO, font_weight=700)
    s += cota(110, 330, 270, 330) + t(190, 348, "4 m", "middle") + cota(326, 60, 326, 180) + t(334, 125, "3 m") + cota(326, 180, 326, 300) + t(334, 245, "3 m")
    for k, x in enumerate(("Todas:", "A = 80 cm²", "I = 6000 cm⁴", "E = 210 GPa")): s += t(368, 150 + 24 * k, x, font_size=14, font_weight=700 if k == 0 else 400)
    svg("t3/fig-3-4-ejemplo.svg", 460, 360, s, "Pórtico empotrado en 1 y en 4, con 30 kilonewtons horizontales en el nudo 2 y 60 verticales hacia abajo en el 3")

def resuelve5(EA=1.68e6, EI=12600.0, F={(2, 0): 30.0, (3, 1): -60.0}, ini={}, imp={}):   # cálculo propio, independiente del motor de la web (sin numpy)
    X = {1: (0, 0), 2: (0, 3), 3: (4, 6), 4: (4, 0), 5: (4, 3)}; lib = [(n, k) for n in (2, 3, 5) for k in range(3)]; pos = {g: i for i, g in enumerate(lib)}
    A = [[0.0] * 10 for _ in lib]; datos = []
    for g_, v_ in F.items(): A[pos[g_]][9] += v_
    # ini[barra] = (N0, M10, M20, V0): axil y momentos con los nudos bloqueados, y cortante de viga apoyada en cada extremo (según y′)
    for i, j, n in BARRAS5:       # deformaciones de la barra: alargamiento y giros respecto a la cuerda
        dx, dy = X[j][0] - X[i][0], X[j][1] - X[i][1]; L = math.hypot(dx, dy); c, z = dx / L, dy / L
        g = [(i, 0), (i, 1), (i, 2), (j, 0), (j, 1), (j, 2)]; B = [[-c, -z, 0, c, z, 0], [-z / L, c / L, 1, z / L, -c / L, 0], [-z / L, c / L, 0, z / L, -c / L, 1]]; D = [[EA / L, 0, 0], [0, 4 * EI / L, 2 * EI / L], [0, 2 * EI / L, 4 * EI / L]]
        DB = [[sum(D[r][q] * B[q][m] for q in range(3)) for m in range(6)] for r in range(3)]; q0 = list(ini.get(n, (0, 0, 0, 0))); q0[:3] = [q0[r] + sum(DB[r][m] * imp.get(g[m], 0.0) for m in range(6)) for r in range(3)]; datos.append((n, i, j, L, c, z, g, DB, q0)); v0 = [-z * q0[3], c * q0[3], 0] * 2
        for m in range(6):
            if g[m] in pos: A[pos[g[m]]][9] -= sum(B[q][m] * q0[q] for q in range(3)) + v0[m]
        for r in range(6):
            for m in range(6):
                if g[r] in pos and g[m] in pos: A[pos[g[r]]][pos[g[m]]] += sum(B[q][r] * DB[q][m] for q in range(3))
    for k in range(9):
        for r in range(9):
            if r != k: f = A[r][k] / A[k][k]; A[r] = [a - f * b for a, b in zip(A[r], A[k])]
    u = {g: A[i][9] / A[i][i] for g, i in pos.items()}; res = {}
    for n, i, j, L, c, z, g, DB, q0 in datos: q = [q0[r] + sum(DB[r][m] * u.get(g[m], 0.0) for m in range(6)) for r in range(3)]; res[n] = dict(i=i, j=j, L=L, c=c, s=z, N=q[0], MI=-q[1], MJ=q[2], V=(q[1] + q[2]) / L)
    return X, u, res

def fig35():
    X, u, res = resuelve5(); s = t(92, 20, "Deformada (×100)", "middle", font_weight=700) + t(330, 20, "Flectores (kN·m)", "middle", font_weight=700); E1, E2 = 27, 44
    P = lambda x0, x, y: (x0 + (E2 if x0 > 100 else E1) * x, 316 - (E2 if x0 > 100 else E1) * y)
    for n, b in res.items(): s += p("M%.1f,%.1f L%.1f,%.1f" % (*P(28, *X[b["i"]]), *P(28, *X[b["j"]])), c=GR, g=1.5, m='stroke-dasharray="5 4"')
    for n, b in res.items():
        d = [u.get((b[k], q), 0.0) for k in "ij" for q in range(3)]; c, z, L = b["c"], b["s"], b["L"]; a1, v1, a2, v2 = c * d[0] + z * d[1], -z * d[0] + c * d[1], c * d[3] + z * d[4], -z * d[3] + c * d[4]; q = []
        for k in range(25): r = k / 24; v = v1 * (1 - 3*r*r + 2*r**3) + d[2] * L * (r - 2*r*r + r**3) + v2 * (3*r*r - 2*r**3) + d[5] * L * (r**3 - r*r); a = a1 + (a2 - a1) * r; x, y = X[b["i"]]; q.append(P(28, x + c * (L * r + 100 * a) - z * 100 * v, y + z * (L * r + 100 * a) + c * 100 * v))
        s += linea(*q, g=3.4)
    s += "".join(nudo(*P(28, X[n][0] + 100 * u[n, 0], X[n][1] + 100 * u[n, 1]), 4.5) for n in (2, 3, 5)) + suelo(*P(28, 0, 0)) + suelo(*P(28, 4, 0)); x0 = 226; rot_ = ""
    for n, b in res.items():
        (xi, yi), (xj, yj) = P(x0, *X[b["i"]]), P(x0, *X[b["j"]]); nx, ny = b["s"], b["c"]; f = 1.0   # lado traccionado: −y′
        Q = lambda r, m: (xi + (xj - xi) * r + nx * m * f, yi + (yj - yi) * r + ny * m * f); m1, m2 = b["MI"], b["MJ"]; r0 = m1 / (m1 - m2) if m1 * m2 < 0 else None
        for r1, a, r2, c in ([(0, m1, r0, 0), (r0, 0, 1, m2)] if r0 else [(0, m1, 1, m2)]): s += p("M%.1f,%.1f L%.1f,%.1f L%.1f,%.1f L%.1f,%.1f z" % (*Q(r1, 0), *Q(r1, a), *Q(r2, c), *Q(r2, 0)), CL, AZ, 1.2)
        s += linea((xi, yi), (xj, yj), c=TI, g=2.6)
        for r, m in ((0, m1), (1, m2)):
            if abs(m) > 1: g = 1 if m > 0 else -1; r_ = {("b", 0): 0.3, ("c", 1): 0.76, ("c", 0): 0.1, ("d", 0): 0.14, ("e", 0): 0.12, ("a", 1): 0.66}.get((n, r), r); x, y = Q(r_, m + g * (15 if abs(nx) > 0.5 else 11)); rot_ += t(f"{x:.1f}", f"{y + 5:.1f}", f"{abs(m):.1f}".replace(".", ","), "middle", font_size=13, fill=AZ, font_weight=700, paint_order="stroke", stroke="#fff", stroke_width=4)
    s += "".join(nudo(*P(x0, *X[n]), 4, TI) for n in (2, 3, 5)) + suelo(*P(x0, 0, 0)) + suelo(*P(x0, 4, 0)) + rot_
    svg("t3/fig-3-5-resultados.svg", 460, 336, s, "A la izquierda, el pórtico deformado hacia la derecha. A la derecha, los momentos flectores dibujados en el lado traccionado")

# ---------- Tema 4 ----------
def reparto(x1, x2, y, alto=26, n=6, c=RO): return p(f"M{x1},{y-alto} H{x2}", c=c, g=1.6) + "".join(fl(f"{x1+(x2-x1)*k/n:.1f}", y - alto, f"{x1+(x2-x1)*k/n:.1f}", y - 4, c, 1.6) for k in range(n + 1))
def arco(x, y, s=1, r=14, c=OC):    # momento antihorario (s = 1) u horario (s = -1)
    a, b = (math.radians(-50), math.radians(200)) if s > 0 else (math.radians(230), math.radians(-20))
    return p(f"M{x+r*math.cos(a):.1f},{y-r*math.sin(a):.1f} A{r},{r} 0 1 {0 if s > 0 else 1} {x+r*math.cos(b):.1f},{y-r*math.sin(b):.1f}", c=c, g=2, m=f'marker-end="url(#{IDS[c]})"')

def fig41():
    s = ""
    def base(x, y, tit, bloq=False):
        A, B, C, E_ = (x + 50, y + 150), (x + 50, y + 66), (x + 160, y + 66), (x + 160, y + 150); q = t(x + 105, y + 18, tit, "middle", font_weight=700, font_size=14) + linea(A, B, C, E_) + suelo(*A, 28) + suelo(*E_, 28)
        return q + "".join(rect(v[0] - 7, v[1] - 7, 14, 14, TI) if bloq else nudo(*v, 5) for v in (B, C)), B, C
    b, B, C = base(0, 0, "Estructura real"); s += b + reparto(B[0] + 4, C[0] - 4, B[1] - 3) + fl(B[0] - 40, B[1], B[0] - 8, B[1])
    b, B, C = base(230, 0, "(a) Cargas en los nudos"); s += b + fl(B[0] - 40, B[1], B[0] - 8, B[1])
    b, B, C = base(0, 186, "(b1) Nudos bloqueados", True); s += b + reparto(B[0] + 10, C[0] - 10, B[1] - 3)
    s += fl(B[0] - 24, B[1] + 34, B[0] - 24, B[1] - 2, OC, 2.2) + fl(C[0] + 24, C[1] + 34, C[0] + 24, C[1] - 2, OC, 2.2) + arco(B[0] - 24, B[1] - 20, 1, 11) + arco(C[0] + 24, C[1] - 20, -1, 11)
    b, B, C = base(230, 186, "(b2) Fuerzas equivalentes"); s += b + fl(B[0], B[1] - 42, B[0], B[1] - 8) + fl(C[0], C[1] - 42, C[0], C[1] - 8) + arco(B[0] - 24, B[1] - 14, -1, 11, RO) + arco(C[0] + 24, C[1] - 14, 1, 11, RO)
    s += t(228, 96, "=", "middle", font_size=20, font_weight=700) + t(446, 96, "+", "middle", font_size=20, font_weight=700) + t(228, 282, "+", "middle", font_size=20, font_weight=700)
    svg("t4/fig-4-1-superposicion.svg", 460, 360, s, "Un pórtico con carga en la viga y en un nudo se descompone en tres estados: cargas en los nudos, nudos bloqueados y fuerzas equivalentes")

def fig42():
    s = ""; X0, X1 = 90, 330
    def viga(y, tit, art=False): return t(16, y - 62, tit, font_weight=700) + pared(X0, y, 44) + linea((X0, y), (X1, y), g=4) + (nudo(X1 - 5, y, 5.5, "#fff", AZ) if art else "") + pared(X1, y, 44, False)
    def reac(y, vi, mi, vj, mj, d=26):
        q = fl(X0 - 30, y + 46, X0 - 30, y + 10, OC, 2.2) + t(X0 - 30, y + 62, vi, "middle", fill=OC, font_weight=600, font_size=14) + arco(X0 - 30, y - 12, 1, 12) + t(X0 - 30, y - 32, mi, "middle", fill=OC, font_weight=600, font_size=14)
        q += fl(X1 + 30, y + 46, X1 + 30, y + 10, OC, 2.2) + t(X1 + 30, y + 62, vj, "middle", fill=OC, font_weight=600, font_size=14)
        return q + (arco(X1 + 30, y - 12, -1, 12) + t(X1 + 30, y - 32, mj, "middle", fill=OC, font_weight=600, font_size=14) if mj else "")
    s += viga(84, "Carga repartida") + reparto(X0 + 4, X1 - 4, 82, 24, 8) + t(X1 - 90, 50, "q", "end", fill=RO, font_weight=700) + reac(84, "qL/2", "qL²/12", "qL/2", "qL²/12")
    s += viga(230, "Carga en el centro") + fl(210, 182, 210, 226) + t(218, 200, "P", fill=RO, font_weight=700) + reac(230, "P/2", "PL/8", "P/2", "PL/8")
    s += viga(376, "Extremo J articulado", True) + reparto(X0 + 4, X1 - 4, 374, 24, 8) + t(X1 - 90, 342, "q", "end", fill=RO, font_weight=700) + reac(376, "5qL/8", "qL²/8", "3qL/8", "")
    svg("t4/fig-4-2-empotramiento.svg", 460, 452, s, "Fuerzas de empotramiento de una barra con carga repartida, con carga en el centro y con un extremo articulado")

def fig43():
    x1, x2, x3, y = 40, 268, 420, 84; s = pared(x1, y, 48) + linea((x1, y), (x3, y), g=4) + reparto(x1 + 4, x2, y - 2, 28, 9) + articulado(x2, y + 3, True) + articulado(x3, y + 3) + nudo(x2, y, 5) + nudo(x3, y, 5.5, "#fff", AZ)
    s += t((x1 + x2) / 2, 40, "20 kN/m", "middle", fill=RO, font_weight=700) + num_nudo(58, y + 27, 1) + num_nudo(x2 - 26, y + 27, 2) + num_nudo(x3 - 26, y + 27, 3) + cota(x1, 150, x2, 150) + t((x1 + x2) / 2, 168, "6 m", "middle") + cota(x2, 150, x3, 150) + t((x2 + x3) / 2, 168, "4 m", "middle") + t(230, 200, "EI = 12 600 kN·m² en toda la viga", "middle", font_size=14)
    svg("t4/fig-4-4-viga.svg", 460, 212, s, "Viga empotrada en el nudo 1, con un rodillo en el 2 y articulada en el 3, con vanos de 6 y 4 metros y 20 kilonewtons por metro en el primero")

def fig44():
    s = ""; y1, y2, ym = 52, 152, 102
    def perf(x, a, b, tit, la, lb, c=RO, f="#f6dcd8"):
        q = t(x + 30, 28, tit, "middle", font_weight=700, font_size=14)
        if a * b < 0: q += p(f"M{x},{y1} L{x+a},{y1} L{x},{ym} z", f, c, 1.5) + p(f"M{x},{ym} L{x},{y2} L{x+b},{y2} z", "#cfe0f1", AZ, 1.5)
        else: q += p(f"M{x},{y1} L{x+a},{y1} L{x+b},{y2} L{x},{y2} z", f, c, 1.5)
        return q + p(f"M{x},{y1-6} V{y2+6}", g=2) + (t(x + a + 6, y1 + 8, la, fill=c, font_weight=700, font_size=14) if la else "") + (t(x + b + (6 if b > 0 else -6), y2 + 2, lb, "start" if b > 0 else "end", fill=c if b > 0 else AZ, font_weight=700, font_size=14) if lb else "")
    s += rect(22, y1, 16, y2 - y1, CL, AZ, 1.6) + cota(12, y1, 12, y2) + t(12, 172, "h", "middle") + perf(66, 62, 22, "Temperatura", sub("T", "s"), sub("T", "i")) + t(166, 108, "=", "middle", font_size=20, font_weight=700) + perf(196, 42, 42, "Media", sub("T", "m"), "") + t(286, 108, "+", "middle", font_size=20, font_weight=700) + perf(352, 24, -24, "Gradiente", sub("hT", "g") + '<tspan dy="-4">/2</tspan>', "")
    # efectos en una barra libre
    s += t(16, 212, "La media alarga la barra:", font_weight=700, font_size=14) + rect(70, 226, 220, 20, CL, AZ, 1.6) + p("M290,226 h26 v20 h-26", "#f6dcd8", RO, 1.5) + t(326, 242, sub("α T", "m") + '<tspan dy="-4"> L</tspan>', fill=RO, font_weight=700)
    s += t(16, 284, "El gradiente la curva:", font_weight=700, font_size=14); top, bot = [], []
    for k in range(25): r = k / 24; x = 70 + 220 * r; v = 26 * 4 * r * (1 - r); top.append(f"{x:.1f},{324-v:.1f}"); bot.append(f"{x:.1f},{344-v:.1f}")
    s += p("M70,334 H290", c=GR, g=1.3, m='stroke-dasharray="5 4"') + p("M" + " L".join(top) + " L" + " L".join(bot[::-1]) + " z", CL, AZ, 1.6) + t(326, 324, "curvatura", fill=RO, font_weight=700, font_size=14) + t(326, 343, sub("α T", "g"), fill=RO, font_weight=700)
    svg("t4/fig-4-3-temperatura.svg", 460, 360, s, "Una temperatura lineal en el canto es la suma de una media, que alarga la barra, y de un gradiente, que la curva hacia la cara caliente")

def fig45():
    N = punto5(110, 296, 40); s = suelo(*N[1]) + "".join(linea(N[i], N[j]) for i, j, _ in BARRAS5) + "".join(nudo(*N[n], 5) for n in (2, 3, 5)) + reparto(N[2][0] + 6, N[5][0] - 6, N[2][1] - 3, 22, 6)
    s += num_nudo(84, 296, 1) + num_nudo(88, 178, 2) + num_nudo(292, 58, 3) + num_nudo(298, 296, 4) + num_nudo(293, 184, 5)
    s += t(182, 100, "H3: +30 °C", "end", fill=OC, font_weight=700) + t(190, 198, "H1: 20 kN/m", "middle", fill=RO, font_weight=700) + suelo(270, 330) + p("M270,296 V328", c=GR, g=1.3, m='stroke-dasharray="4 3"') + fl(286, 300, 286, 330, OC, 2.2) + t(296, 324, "H2: 10 mm", fill=OC, font_weight=700)
    for k, x in enumerate(("Todas las barras:", "A = 80 cm²", "I = 6000 cm⁴", "E = 210 GPa", "α = 1,2·10⁻⁵ °C⁻¹")): s += t(326, 92 + 23 * k, x, font_size=14, font_weight=700 if k == 0 else 400)
    svg("t4/fig-4-5-ejemplo.svg", 460, 350, s, "Pórtico con tres hipótesis: carga repartida en la viga 2-5, descenso de 10 milímetros del apoyo 4 y calentamiento de 30 grados en la barra 2-3")

ACC = {"H1": dict(F={}, ini={"c": (0, -20 * 16 / 12, 20 * 16 / 12, -40)}), "H2": dict(F={}, imp={(4, 1): -0.01}), "H3": dict(F={}, ini={"b": (-1.68e6 * 1.2e-5 * 30, 0, 0, 0)})}
# En c (de 5 a 2) el eje y′ apunta hacia abajo: con la carga hacia +y′, P′y = −qL/2, M_I = −qL²/12 y M_J = +qL²/12
def fig46():
    s = ""; e = 25
    for k, (h, tit) in enumerate((("H1", "H1 · carga"), ("H2", "H2 · asiento"), ("H3", "H3 · calor"))):
        X, u, res = resuelve5(**ACC[h]); x0 = 28 + 152 * k; P = lambda x, y: (x0 + e * x, 196 - e * y); s += t(x0 + 50, 18, tit, "middle", font_weight=700, font_size=14); mx = max(max(abs(b["MI"]), abs(b["MJ"])) for b in res.values()); f = 17 / mx; rot_ = ""
        for n, b in res.items():
            (xi, yi), (xj, yj) = P(*X[b["i"]]), P(*X[b["j"]]); q = 20 if (h, n) == ("H1", "c") else 0; L = b["L"]
            m = [b["MI"] + (b["MJ"] - b["MI"]) * r - q * L * L / 2 * r * (1 - r) for r in [i / 40 for i in range(41)]]; pt = [(xi + (xj - xi) * i / 40 + b["s"] * v * f, yi + (yj - yi) * i / 40 + b["c"] * v * f) for i, v in enumerate(m)]
            s += p(f"M{xi:.1f},{yi:.1f} L" + " L".join(f"{a:.1f},{c:.1f}" for a, c in pt) + f" L{xj:.1f},{yj:.1f} z", CL, AZ, 1.1) + linea((xi, yi), (xj, yj), c=TI, g=2.2)
        s += "".join(nudo(*P(*X[n]), 3.4, TI) for n in (2, 3, 5)) + suelo(*P(0, 0), 24) + suelo(*P(4, 0), 24)
        c = res["c"]; mc = max((c["MI"], c["MJ"]), key=abs); es = lambda v: f"{abs(v):.1f}".replace(".", ",")
        s += t(x0 + 50, 232, "base 1: " + es(res["a"]["MI"]), "middle", font_size=13.5, fill=AZ, font_weight=600) + t(x0 + 50, 251, "base 4: " + es(res["e"]["MJ"]), "middle", font_size=13.5, fill=AZ, font_weight=600) + t(x0 + 50, 270, "viga: " + es(mc), "middle", font_size=13.5, fill=AZ, font_weight=600)
    svg("t4/fig-4-6-resultados.svg", 460, 284, s, "Momentos flectores del pórtico en cada una de las tres hipótesis, dibujados en el lado traccionado")

# ---------- Tema 5 ----------
def resorte(x1, y1, x2, y2, c=OC, n=5, a=6):
    L = math.hypot(x2 - x1, y2 - y1); ux, uy = (x2 - x1) / L, (y2 - y1) / L; q = [(x1, y1), (x1 + ux * L * .15, y1 + uy * L * .15)]
    for k in range(2 * n): r = .15 + .7 * (k + .5) / (2 * n); z = a if k % 2 else -a; q.append((x1 + ux * L * r - uy * z, y1 + uy * L * r + ux * z))
    return p("M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in q + [(x1 + ux * L * .85, y1 + uy * L * .85), (x2, y2)]), c=c, g=2)
def espiral(x, y, r=15, c=OC): return p("M" + " L".join(f"{x+(3+(r-3)*k/40)*math.cos(k/40*4.5*math.pi):.1f},{y+(3+(r-3)*k/40)*math.sin(k/40*4.5*math.pi):.1f}" for k in range(41)), c=c, g=1.9)

def fig51():
    O, A = (210, 176), 30; s = linea((40, 66), (112, 66), O) + nudo(112, 66, 5) + articulado(*O, True, -A) + nudo(*O, 5.5)
    s += fr(*O, 0, 0, 120, RO, 2) + fr(*O, 90, 0, 110, RO, 2) + fr(*O, A, 0, 150, AZ, 2.4) + fr(*O, A + 90, 0, 100, AZ, 2.4)
    s += rotulo(*O, 0, 134, "x", RO) + rotulo(*O, 90, 122, "y", RO) + rotulo(*O, A, 170, sup("x", "n"), AZ) + rotulo(*O, A + 90, 112, sup("y", "n"), AZ)
    e = rot(*O, A, 56); s += p(f"M{O[0]+56},{O[1]} A56,56 0 0 0 {e[0]:.1f},{e[1]:.1f}", g=1.4) + rotulo(*O, A / 2, 70, "α", TI)
    s += t(262, 250, "se mueve según", fill=AZ, font_size=14) + t(378, 250, sup("x", "n"), fill=AZ, font_weight=700, font_size=14) + t(262, 270, "reacción según", fill=AZ, font_size=14) + t(372, 270, sup("y", "n"), fill=AZ, font_weight=700, font_size=14)
    svg("t5/fig-5-1-inclinado.svg", 460, 284, s, "Apoyo de rodillo sobre un plano inclinado un ángulo alfa, con los ejes globales x e y, y los ejes del apoyo, paralelo y perpendicular al plano")
def sup(a, b): return f'{a}<tspan dy="-6" font-size="11">{b}</tspan>'

def fig52():
    A, B, C = (80, 56), (80, 206), (280, 206); s = pared(80, 56) + pared(80, 206) + linea(A, C) + linea(B, C) + articulado(*C, True, -36.87)
    for v in (A, B, C): s += nudo(*v, 5.5, "#fff", AZ)
    s += num_nudo(104, 48, 1) + num_nudo(100, 196, 2) + num_nudo(262, 182 - 12, 3) + fl(280, 140, 280, 196) + t(290, 160, "30 kN", fill=RO, font_weight=700)
    s += fr(*C, 36.87, 14, 104, AZ, 2) + rotulo(*C, 36.87, 122, sup("x", "n"), AZ) + cota(80, 286, 280, 286) + t(180, 304, "4 m", "middle") + cota(38, 56, 38, 206) + t(30, 136, "3 m", "end")
    s += t(168, 110, "1", fill=AZ, font_weight=700, font_style="italic") + t(170, 228, "2", "middle", fill=AZ, font_weight=700, font_style="italic")
    for k, x in enumerate(("A = 10 cm²", "E = 210 GPa", "cos α = 0,8", "sen α = 0,6")): s += t(350, 230 + 21 * k, x, font_size=14)
    svg("t5/fig-5-2-mensula.svg", 460, 318, s, "La ménsula de dos barras del tema 3, con el nudo 3 apoyado en un rodillo sobre un plano inclinado con coseno 0,8 y seno 0,6")

def fig53():
    s = t(105, 24, "Cimentación real", "middle", font_weight=700, font_size=14) + t(335, 24, "Modelo", "middle", font_weight=700, font_size=14)
    s += p("M16,150 H78 M132,150 H196", g=1.8) + "".join(p(f"M{x},150 l-6,8", c=GR, g=1.1) for x in list(range(24, 80, 12)) + list(range(140, 198, 12))) + rect(92, 50, 26, 120, CL, AZ, 1.8) + rect(56, 170, 98, 26, CL, AZ, 1.8)
    s += '<g transform="rotate(5 105 196) translate(0 10)">' + rect(56, 170, 98, 26, "none", RO, 1.6, 'stroke-dasharray="5 4"') + rect(92, 50, 26, 120, "none", RO, 1.6, 'stroke-dasharray="5 4"') + "</g>"
    O = (335, 150); s += linea((335, 50), O, g=5) + resorte(335, 156, 335, 214) + suelo(335, 214) + resorte(329, 150, 262, 150) + suelo(262, 150, 34, 90) + espiral(*O) + nudo(*O, 4.5)
    s += t(350, 192, sub("k", "y"), fill=OC, font_weight=700) + t(292, 136, sub("k", "x"), "middle", fill=OC, font_weight=700) + t(358, 142, sub("k", "θ"), fill=OC, font_weight=700)
    svg("t5/fig-5-3-elastico.svg", 460, 240, s, "Una zapata que se asienta, se desplaza y gira se modeliza con dos muelles de desplazamiento y uno de giro en la base del pilar")

def fig54():
    s = t(115, 24, "Rótula", "middle", font_weight=700) + t(345, 24, "Deslizadera", "middle", font_weight=700)
    for x0 in (30, 260): s += pared(x0, 100, 48)
    s += linea((30, 100), (178, 100), g=5) + linea((192, 60), (192, 140), g=5, c="#a9bccf") + nudo(185, 100, 6, "#fff", RO) + giro(150, 100, 17) + t(150, 70, sub("θ", "J") + '<tspan dy="-4"> libre</tspan>', "middle", fill=RO, font_weight=700, font_size=14) + t(110, 172, sub("M", "J") + '<tspan dy="-4"> = 0</tspan>', "middle", font_weight=700)
    s += linea((260, 100), (402, 100), g=5) + p("M404,78 V122", c=AZ, g=3) + p("M414,78 V122", c="#a9bccf", g=3) + "".join(f'<circle cx="409" cy="{y}" r="3.4" fill="#fff" stroke="{RO}" stroke-width="1.8"/>' for y in (84, 100, 116)) + linea((414, 100), (440, 100), g=5, c="#a9bccf") + fl(386, 92, 386, 60) + t(376, 72, sub("v", "J") + '<tspan dy="-4"> libre</tspan>', "end", fill=RO, font_weight=700, font_size=14) + t(340, 172, "V = 0", "middle", font_weight=700)
    svg("t5/fig-5-4-libertades.svg", 460, 190, s, "Barra con una rótula en el extremo J, que libera el giro, y barra con una deslizadera, que libera el desplazamiento transversal")

def fig55():
    N = punto5(40, 306, 36); up = 62; M = {n: (x, y - up) for n, (x, y) in N.items()}; s = ""
    for a, b in ((2, 3), (5, 3)): s += linea(M[a], M[b], c=OC, g=4)
    for a, b in ((1, 2), (5, 2), (5, 4)): s += linea(N[a], N[b], g=4)
    s += suelo(*N[1]) + suelo(*N[4]) + "".join(p(f"M{N[n][0]},{N[n][1]-7} V{M[n][1]+7}", c=GR, g=1.4, m='stroke-dasharray="4 4"') + nudo(*N[n], 5) + nudo(*M[n], 5, OC) for n in (2, 5)) + nudo(*M[3], 5, OC)
    s += num_nudo(M[3][0] + 22, M[3][1], 3) + num_nudo(18, N[2][1] + 8, 2) + num_nudo(18, M[2][1] + 4, 2) + num_nudo(208, N[5][1] + 8, 5) + num_nudo(208, M[5][1] + 6, 5) + num_nudo(16, 306, 1) + num_nudo(212, 306, 4)
    s += t(248, 58, "S1: barras b y d", fill=OC, font_weight=700) + t(248, 82, "El nudo 3 es interior:", font_size=14) + t(248, 102, "se condensa.", font_size=14) + t(248, 232, "S2: barras a, c y e", fill=AZ, font_weight=700) + t(248, 256, "Los nudos 2 y 5 son", font_size=14) + t(248, 276, "comunes a las dos.", font_size=14)
    svg("t5/fig-5-5-subestructuras.svg", 460, 330, s, "El pórtico de cinco nudos separado en dos partes: arriba las barras b y d, con el nudo 3, y abajo las barras a, c y e")

def fig56():
    s = t(110, 24, "Forjado rígido en su plano", "middle", font_weight=700, font_size=14) + t(350, 24, "Zapata rígida", "middle", font_weight=700, font_size=14)
    for x in (40, 110, 180): s += linea((x, 90), (x, 190), g=4) + suelo(x, 190, 28) + nudo(x, 78, 5, "#fff", AZ)
    s += rect(22, 72, 176, 13, TI, TI, 1) + "".join(nudo(x, 78.5, 4.5, "#fff", AZ) + fl(x, 58, x + 26, 58, RO, 2) for x in (40, 110, 180)) + t(110, 228, sub("u", "1") + '<tspan dy="-4"> = </tspan>' + sub("u", "2") + '<tspan dy="-4"> = </tspan>' + sub("u", "3"), "middle", font_weight=700)
    s += rect(262, 160, 176, 30, CL, AZ, 1.8) + linea((290, 80), (290, 160), g=4) + linea((410, 80), (410, 160), g=4) + nudo(290, 160, 5.5, RO) + nudo(410, 160, 5.5) + t(278, 150, "m", "end", fill=RO, font_weight=700) + t(424, 150, "s", fill=AZ, font_weight=700) + cota(290, 128, 410, 128) + t(350, 120, "d", "middle")
    s += t(350, 216, sub("v", "s") + '<tspan dy="-4"> = </tspan>' + sub("v", "m") + '<tspan dy="-4"> + d </tspan>' + sub("θ", "m"), "middle", font_weight=700) + t(350, 238, sub("u", "s") + '<tspan dy="-4"> = </tspan>' + sub("u", "m") + '<tspan dy="-4">,   </tspan>' + sub("θ", "s") + '<tspan dy="-4"> = </tspan>' + sub("θ", "m"), "middle", font_weight=700)
    svg("t5/fig-5-6-ligaduras.svg", 460, 252, s, "Tres pilares unidos por un forjado rígido, con el mismo desplazamiento horizontal, y dos pilares sobre una zapata rígida, con los movimientos de uno en función de los del otro")

# ---------- Tema 6 ----------
def horario(x, y, r=15, c=RO):
    a, b = math.radians(230), math.radians(-20)
    return p(f"M{x+r*math.cos(a):.1f},{y-r*math.sin(a):.1f} A{r},{r} 0 1 1 {x+r*math.cos(b):.1f},{y-r*math.sin(b):.1f}", c=c, g=2, m=f'marker-end="url(#{IDS[c]})"')
def herm(s, l, v1, t1, v2, t2): return v1 * (1 - 3*s*s + 2*s**3) + t1 * l * (s - 2*s*s + s**3) + v2 * (3*s*s - 2*s**3) + t2 * l * (s**3 - s*s)
def marco6(x, y, h, l, c=AZ, g=3.2): return linea((x, y), (x, y - h), (x + l, y - h), c=c, g=g)
R40 = [k / 30 for k in range(31)]
def deforma6(x, y, h, l, u, t2, v, t3): return linea(*[(x - herm(r, h, 0, 0, -u, t2), y - h * r) for r in R40]) + linea(*[(x + u + l * r, y - h - herm(r, l, 0, t2, v, t3)) for r in R40])
def flector6(x, y, h, l, P, k, q=0):
    f = lambda z: p("M" + " L".join(f"{a:.1f},{b:.1f}" for a, b in z) + " z", CL, AZ, 1.2)
    return f([(x, y)] + [(x + k * (-P[0] + (P[0] + P[1]) * r), y - h * r) for r in R40] + [(x, y - h)]) + f([(x, y - h)] + [(x + l * r, y - h + k * (-P[2] + (P[2] + P[3]) * r + q * r * (1 - r))) for r in R40] + [(x + l, y - h)])

def fig61():
    s = t(105, 22, "Coordenadas generales", "middle", font_weight=700) + t(345, 22, "Coordenadas elementales", "middle", font_weight=700)
    x, y, h, l = 62, 206, 112, 118; s += marco6(x, y, h, l, g=4) + suelo(x, y) + nudo(x, y - h, 5) + nudo(x + l, y - h, 5)
    s += fl(x - 58, y - h, x - 27, y - h) + t(x - 46, y - h - 11, "1", "middle", fill=RO, font_weight=700) + giro(x, y - h, 19) + t(x + 24, y - h - 20, "2", fill=RO, font_weight=700)
    s += fl(x + l, y - h + 58, x + l, y - h + 9) + t(x + l + 10, y - h + 50, "3", fill=RO, font_weight=700) + giro(x + l, y - h, 22) + t(x + l + 24, y - h - 20, "4", fill=RO, font_weight=700) + t(x + 10, y - 46, "h") + t(x + l / 2 - 4, y - h + 20, "L", "middle")
    x = 276; s += linea((x, y - 6), (x, y - h + 26), g=4) + linea((x + 34, y - h - 6), (x + 34 + l, y - h - 6), g=4) + giro(x, y - 6, 17, OC) + giro(x, y - h + 26, 17, OC) + giro(x + 34, y - h - 6, 17, OC) + giro(x + 34 + l, y - h - 6, 17, OC)
    for n, a, b in ((1, x + 26, y + 4), (2, x + 26, y - h + 24), (3, x + 34, y - h - 32), (4, x + 34 + l, y - h - 32)): s += t(a, b, n, "middle", fill=OC, font_weight=700)
    s += t(x + 12, y - 44, "pilar", fill=AZ) + t(x + 34 + l / 2, y - h + 18, "viga", "middle", fill=AZ)
    svg("t6/fig-6-1-coordenadas.svg", 460, 236, s, "A la izquierda, las cuatro coordenadas generales de un pilar con una viga: desplazamiento horizontal y giro de la esquina, y desplazamiento vertical y giro del extremo. A la derecha, los giros en los extremos de cada barra por separado")

def fig62():
    s = ""; x, l = 60, 200
    s += t(16, 26, "Alargamiento", font_weight=700) + linea((x, 62), (x + l, 62), g=4) + nudo(x, 62, 5) + p(f"M{x+l},{56} v12", c=GR, g=1.4) + fl(x + l + 4, 62, x + l + 44, 62) + t(x + l + 56, 67, "N, e", fill=RO, font_weight=700)
    y = 150; s += t(16, y - 40, "Giros respecto a la cuerda", font_weight=700) + p(f"M{x},{y} H{x+l}", c=GR, g=1.4, m='stroke-dasharray="5 4"') + linea(*[(x + l * r, y - herm(r, l, 0, .32, 0, .2)) for r in R40], g=4) + articulado(x, y) + articulado(x + l, y, True) + giro(x, y, 20) + giro(x + l, y, 20)
    s += t(x - 24, y - 12, sub("M", "I"), "end", fill=RO, font_weight=700) + t(x + l + 28, y - 8, sub("M", "J") + '<tspan dy="-4">,  θ* = θ − v/L</tspan>', fill=RO, font_weight=700)
    y = 278; s += t(16, y - 62, "Desplazamiento y giro del extremo J", font_weight=700) + pared(x, y, 46) + p(f"M{x},{y} H{x+l}", c=GR, g=1.4, m='stroke-dasharray="5 4"') + linea(*[(x + l * r, y - herm(r, l, 0, 0, 26, .22)) for r in R40], g=4) + fl(x + l, y + 34, x + l, y - 18) + giro(x + l, y - 26, 18)
    s += t(x + l + 28, y - 24, "Q y M;  v y θ", fill=RO, font_weight=700)
    svg("t6/fig-6-2-elementales.svg", 460, 324, s, "Tres formas de elegir las coordenadas de una barra: su alargamiento, los giros de sus extremos respecto a la cuerda, o el desplazamiento y el giro de un extremo respecto al otro")

def fig63():
    s = ""; h, l = 72, 72; est = ((30, 0, 0, 0), (0, .5, 0, 0), (0, 0, 24, 0), (0, 0, 0, .6)); b = ((3, 0, 0, 0), (-1, 1, 0, 0), (-4, 4, -4, 0), (-1, 1, -1, 1)); nom = ("1", "2", "3", "4")
    s += t(10, 20, "Movimiento unidad: columnas de α", font_weight=700, font_size=14) + t(10, 172, "Fuerza unidad: columnas de b", font_weight=700, font_size=14)
    for k in range(4):
        x, y = 24 + 114 * k, 138; s += p(f"M{x},{y} V{y-h} H{x+l}", c=GR, g=1.3, m='stroke-dasharray="4 3"') + suelo(x, y, 24) + deforma6(x, y, h, l, *est[k]) + nudo(x + est[k][0], y - h, 3.6, TI) + nudo(x + est[k][0] + l, y - h - est[k][2], 3.6, TI)
        y = 300; m = max(abs(v) for v in b[k]); s += flector6(x, y, h, l, b[k], 20 / m) + marco6(x, y, h, l, TI, 2.2) + suelo(x, y, 24)
        if k == 0: s += fl(x - 22, y - h, x - 3, y - h, g=2)
        if k == 1: s += giro(x, y - h, 11)
        if k == 2: s += fl(x + l, y - h + 34, x + l, y - h + 5, g=2)
        if k == 3: s += giro(x + l, y - h, 11)
        s += t(x + 48, 126, nom[k], "middle", font_weight=700, fill=RO) + t(x + 48, 292, nom[k], "middle", font_weight=700, fill=RO)
    svg("t6/fig-6-3-unidad.svg", 476, 316, s, "Arriba, las cuatro deformadas con un solo movimiento unidad. Abajo, los momentos flectores con una sola fuerza unidad")

def fig64():
    s = ""; h, l = 76, 96
    def rotu(x, y): return nudo(x, y, 5, "#fff", RO)
    for k, tit in enumerate(("Estructura real", "X: reacción del rodillo", "X: momento en la base", "X: momento en la esquina")):
        x, y = 60 + 226 * (k % 2), 134 + 158 * (k // 2); s += t(x + 48, y - h - 32, tit, "middle", font_weight=700, font_size=14)
        s += marco6(x, y, h, l, g=3.6) + suelo(x, y) + nudo(x, y - h, 4.6) + nudo(x + l, y - h, 4.6)
        if k != 1: s += articulado(x + l, y - h + 4, True)
        if k == 1: s += fl(x + l, y - h + 46, x + l, y - h + 7) + t(x + l + 10, y - h + 38, "X", fill=RO, font_weight=700)
        if k == 2: s += rotu(x, y - 6) + giro(x, y - 8, 17) + t(x + 28, y - 16, "X", fill=RO, font_weight=700)
        if k == 3: s += rotu(x, y - h + 9) + giro(x - 2, y - h + 34, 12) + horario(x + 26, y - h, 12) + t(x + 20, y - h + 38, "X", fill=RO, font_weight=700)
    svg("t6/fig-6-4-hiperestaticas.svg", 460, 312, s, "Pilar y viga con un rodillo, y tres estructuras isostáticas que se obtienen al suprimir la reacción del rodillo, el momento en la base o el momento en la esquina")

def fig65():
    s = ""; h, l = 84, 96
    for k, tit in enumerate(("Carga real", "(b1) Biapoyadas", "(b2) En los nudos")):
        x, y = (30, 172, 332)[k], 150; s += t(x + (44, 58, 58)[k], 22, tit, "middle", font_weight=700, font_size=13.5)
        if k != 1: s += marco6(x, y, h, l, g=3.4) + suelo(x, y, 28) + nudo(x, y - h, 4.4) + nudo(x + l, y - h, 4.4)
        else: s += linea((x, y - 6), (x, y - h + 6), g=3.4) + linea((x + 8, y - h), (x + l, y - h), g=3.4) + "".join(nudo(a, b, 4, "#fff", RO) for a, b in ((x, y - 4), (x, y - h + 6), (x + 10, y - h), (x + l, y - h))) + p("M" + " L".join(f"{x+10+(l-10)*r:.1f},{y-h+44*r*(1-r):.1f}" for r in R40), c=AZ, g=1.6, m='stroke-dasharray="4 3"') + suelo(x, y, 28)
        if k < 2: s += reparto(x + (4 if k == 0 else 12), x + l - 2, y - h - 4, 22, 5)
        if k == 1: s += fl(x + l, y - h + 40, x + l, y - h + 7, OC, 2.2) + t(x + l + 6, y - h + 34, "qL/2", fill=OC, font_weight=700, font_size=14)
        if k == 2: s += fl(x + l, y - h - 40, x + l, y - h - 7) + t(x + l - 8, y - h - 24, "qL/2", "end", fill=RO, font_weight=700, font_size=14)
    s += t(151, 104, "=", "middle", font_size=20, font_weight=700) + t(308, 134, "+", "middle", font_size=20, font_weight=700) + t(220, 186, "P* = 0,  δ* ≠ 0", "middle", font_size=14) + t(380, 186, "P = b F", "middle", font_size=14)
    svg("t6/fig-6-5-cargas.svg", 460, 200, s, "La estructura con carga en la viga es la suma de un estado con las barras biapoyadas, que no tiene momentos en los extremos, y de otro con las reacciones cambiadas de signo aplicadas en los nudos")

def fig66():
    s = ""; N = punto5(64, 306, 42)
    for a, b in ((1, 2), (5, 2), (5, 3), (5, 4)): s += linea(N[a], N[b], g=4)
    q = (N[3][0] - 26, N[3][1] + 19.5); s += linea(N[2], q, g=4) + suelo(*N[1]) + "".join(nudo(*N[n], 5) for n in (2, 3, 4, 5)) + nudo(*q, 5, "#fff", RO)
    s += num_nudo(38, 306, 1) + num_nudo(42, N[2][1], 2) + num_nudo(N[3][0] + 24, N[3][1] - 8, 3) + num_nudo(N[4][0] - 32, 326, 4) + num_nudo(N[5][0] + 24, N[5][1] + 4, 5)
    X4, Y4 = N[4]; s += fl(X4 + 9, Y4, X4 + 50, Y4) + t(X4 + 58, Y4 + 5, sub("X", "1"), fill=RO, font_weight=700) + fl(X4, Y4 + 50, X4, Y4 + 9) + t(X4 + 10, Y4 + 46, sub("X", "2"), fill=RO, font_weight=700) + giro(X4, Y4, 24) + t(X4 + 28, Y4 - 22, sub("X", "3"), fill=RO, font_weight=700)
    s += t(q[0] - 14, q[1] - 14, sub("X", "4") + '<tspan dy="-4">, </tspan>' + sub("X", "5") + '<tspan dy="-4">, </tspan>' + sub("X", "6"), "end", fill=RO, font_weight=700)
    for k, x in enumerate(("Se suprime el", "apoyo 4 y se corta", "la barra b junto", "al nudo 3.")): s += t(312, 110 + 21 * k, x, font_size=14)
    svg("t6/fig-6-6-portico.svg", 460, 366, s, "Pórtico de cinco nudos sin el apoyo 4 y con la barra b cortada junto al nudo 3. Queda una estructura en árbol empotrada en 1, con seis incógnitas hiperestáticas")

# ---------- Tema 7 ----------
def fig71():
    s = ""; pasos = (("Datos", "nudos, barras, apoyos y cargas", "7.2"), ("Cada barra", "K′, P′*, rótulas y giro a globales", "7.3 y 7.4"), ("Ensamblaje", "se suman en K y en F", "7.5"), ("Apoyos y solución", "se quitan filas y columnas, y sale u", "7.5"), ("Barras otra vez", "P′ = K′ Lᵀ u + P′*, y leyes", "7.6"), ("Comprobación", "equilibrio y casos conocidos", "7.7"))
    for k, (a, b, c) in enumerate(pasos):
        y = 12 + 68 * k; f = "#f6efe2" if k in (0, 5) else CL
        s += rect(74, y, 330, 46, f, OC if k in (0, 5) else AZ, 1.5, 'rx="8"') + t(90, y + 20, a, font_weight=700) + t(90, y + 38, b, font_size=14) + t(392, y + 20, c, "end", font_size=13, fill="#51606e")
        if k < 5: s += fl(239, y + 47, 239, y + 66, TI, 1.8)
    s += p("M74,103 H44 V307 H70", c=RO, g=1.8, m='stroke-dasharray="6 4" marker-end="url(#r)"') + f'<text transform="translate(34,205) rotate(-90)" text-anchor="middle" fill="{RO}" font-size="14">se guarda cada barra</text>'
    svg("t7/fig-7-1-programa.svg", 460, 408, s, "Pasos del programa: datos, cálculo de cada barra, ensamblaje, apoyos y solución, vuelta a las barras y comprobación")

def fig72():
    e = 25; P = lambda x, y: (82 + e * x, 236 - e * y); N = {1: P(0, 0), 2: P(0, 5), 3: P(6, 7), 4: P(12, 5), 5: P(12, 0)}; s = ""
    for a, b in ((1, 2), (2, 3), (3, 4), (5, 4)): s += linea(N[a], N[b], g=4)
    s += linea(N[2], N[4], c=OC, g=2.4) + articulado(*N[1]) + articulado(*N[5]) + nudo(N[2][0] + 14, N[2][1], 4.2, "#fff", RO) + nudo(N[4][0] - 14, N[4][1], 4.2, "#fff", RO)
    for a, b in ((2, 3), (3, 4)):
        q = [(N[a][0] + (N[b][0] - N[a][0]) * k / 6, N[a][1] + (N[b][1] - N[a][1]) * k / 6 - 5) for k in range(7)]; s += p("M" + " L".join(f"{x:.1f},{y-24:.1f}" for x, y in (q[0], q[-1])), c=RO, g=1.6) + "".join(fl(round(x, 1), round(y - 24, 1), round(x, 1), round(y, 1), g=1.6) for x, y in q)
    s += "".join(fl(48, y, 74, y, g=1.6) for y in (116, 146, 176, 206, 230)) + p("M48,116 V230", c=RO, g=1.6) + t(232, 18, "6 kN/m, por metro de barra", "middle", fill=RO, font_weight=700, font_size=14) + t(6, 252, "4 kN/m", fill=RO, font_weight=700, font_size=14)
    for n, (dx, dy) in {1: (24, -8), 2: (-20, -10), 3: (0, 26), 4: (22, -8), 5: (24, -8)}.items(): s += num_nudo(N[n][0] + dx, N[n][1] + dy, n)
    for k, (x, y) in enumerate(((97, 178), (163, 106), (301, 106), (366, 178), (232, 128)), 1): s += t(x, y, k, "middle", fill=OC if k == 5 else AZ, font_weight=700, font_style="italic")
    s += cota(82, 286, 382, 286) + t(232, 304, "12 m", "middle") + cota(428, 111, 428, 236) + t(436, 178, "5 m") + p("M390,111 H440 M240,61 H440", c=GR, g=1) + cota(428, 61, 428, 111) + t(436, 91, "2 m")
    s += t(20, 332, "Barras 1 a 4: IPE 330", font_size=14, fill=AZ, font_weight=700) + t(214, 332, "Barra 5: tirante, redondo de 25 mm", font_size=14, fill=OC, font_weight=700)
    svg("t7/fig-7-2-nave.svg", 472, 344, s, "Pórtico a dos aguas de 12 metros de luz, con pilares de 5 metros y cumbrera a 7, bases articuladas, carga de 6 kilonewtons por metro en la cubierta, viento de 4 en el pilar izquierdo y un tirante entre las cabezas de los pilares")

def fig73():
    v, pl = 2, 5; c = v + 1; n = c * pl; ce = 9.0; s = ""; un = set()
    for k in range(pl):
        for i in range(c):
            a = k * c + i; un.add((a, a))
            if i < v: un |= {(a, a + 1), (a + 1, a)}
            if k < pl - 1: un |= {(a, a + c), (a + c, a)}
    b = c
    for q, (x0, tit, pie) in enumerate(((14, "Completa", f"{(3*n)**2} números"), (168, "En banda", f"{3*n*3*(b+1)} números"), (322, "Dispersa", f"{9*len(un)} números"))):
        s += t(x0 + n * ce / 2, 20, tit, "middle", font_weight=700, font_size=14) + t(x0 + n * ce / 2, 188, pie, "middle", font_size=14)
        for i in range(n):
            for j in range(n):
                on = (i, j) in un; g = q == 0 or (q == 1 and i <= j <= i + b) or (q == 2 and on)
                if g: s += rect(round(x0 + j * ce, 1), round(32 + i * ce, 1), ce, ce, AZ if on else "#dbe7f3", "#fff", 0.5)
        s += rect(x0, 32, n * ce, n * ce, "none", GR, 1)
    svg("t7/fig-7-4-guardar.svg", 472, 202, s, "Tres formas de guardar la matriz de rigidez de un pórtico de dos vanos y cinco plantas: completa, en banda aprovechando la simetría, y dispersa")

# ---------- Tema 8: enunciados de los problemas ----------
def rep8(A, B, lado=(0, -1), alto=24, n=8, sep=5, c=RO):     # carga repartida sobre AB, con la cola de las flechas hacia «lado»
    q = [(A[0] + (B[0] - A[0]) * k / n + lado[0] * sep, A[1] + (B[1] - A[1]) * k / n + lado[1] * sep) for k in range(n + 1)]; z = lambda v: (v[0] + lado[0] * alto, v[1] + lado[1] * alto)
    return linea(z(q[0]), z(q[-1]), c=c, g=1.6) + "".join(fl(round(z(v)[0], 1), round(z(v)[1], 1), round(v[0], 1), round(v[1], 1), c, 1.6) for v in q)
def txt(x, y, s, c=TI, a="middle", w=700, z=14, **k): return t(x, y, s, a, fill=c, font_weight=w, font_size=z, **k)
def cotas(xs, y, tt): return "".join(cota(a, y, b, y) + t((a + b) / 2, y + 18, s, "middle", font_size=14) for a, b, s in zip(xs, xs[1:], tt)) + "".join(p(f"M{x},{y-6} V{y+6}", c=GR, g=1) for x in xs)
def cotav(ys, x, tt): return "".join(cota(x, a, x, b) + t(x + 8, (a + b) / 2 + 5, s, font_size=14) for a, b, s in zip(ys, ys[1:], tt)) + "".join(p(f"M{x-6},{y} H{x+6}", c=GR, g=1) for y in ys)
def nudos8(N, D): return "".join(num_nudo(N[k][0] + dx, N[k][1] + dy, k) for k, (dx, dy) in D.items())

def fig81():
    y = 92; X = [40 + 29 * x for x in (0, 6, 11, 13)]; s = pared(X[0], y, 48) + linea((X[0], y), (X[3], y), g=4) + rep8((X[0] + 3, y), (X[3] - 3, y), n=13) + articulado(X[1], y + 3, True) + articulado(X[2], y + 3, True) + "".join(nudo(x, y, 4.5) for x in X[1:])
    s += txt((X[0] + X[1]) / 2, 50, "24 kN/m", RO) + fl(X[3], 24, X[3], y - 8) + txt(X[3] - 8, 40, "15 kN", RO, "end") + nudos8({1: (X[0], y), 2: (X[1], y), 3: (X[2], y), 4: (X[3], y)}, {1: (16, 26), 2: (-24, 26), 3: (-24, 26), 4: (0, 26)}) + cotas(X, 156, ("6 m", "5 m", "2 m")) + txt(230, 200, "IPE 400:  A = 84,5 cm²,  I = 23 130 cm⁴,  E = 210 GPa", w=400)
    svg("t8/fig-8-1.svg", 460, 212, s, "Viga empotrada en 1, con rodillos en 2 y 3 y un voladizo hasta 4. Tramos de 6, 5 y 2 metros, 24 kilonewtons por metro y 15 kilonewtons en el extremo")
def fig82():
    y = 92; X = [36 + 27.5 * x for x in (0, 4, 8, 14)]; s = linea((X[0], y), (X[3], y), g=4) + articulado(X[0], y + 3) + articulado(X[2], y + 3, True) + articulado(X[3], y + 3, True) + rep8((X[2] + 6, y), (X[3], y), n=7) + fl(X[1], 34, X[1], y - 8) + "".join(nudo(x, y, 4.5) for x in X)
    s += txt(X[1] + 10, 50, "80 kN", RO, "start") + txt((X[2] + X[3]) / 2, 50, "15 kN/m", RO) + nudos8({1: (X[0], y), 2: (X[1], y), 3: (X[2], y), 4: (X[3], y)}, {1: (24, 24), 2: (0, 24), 3: (-26, 24), 4: (-24, 24)}) + fl(X[2] + 24, 100, X[2] + 24, 128, OC, 2.2) + txt(X[2] + 34, 121, "10 mm", OC, "start") + cotas(X, 158, ("4 m", "4 m", "6 m")) + txt(230, 202, "IPE 450:  A = 98,8 cm²,  I = 33 740 cm⁴,  E = 210 GPa", w=400)
    svg("t8/fig-8-2.svg", 460, 214, s, "Viga de dos vanos de 8 y 6 metros. 80 kilonewtons en el centro del primero, 15 kilonewtons por metro en el segundo y un asiento de 10 milímetros en el apoyo central")
def fig83():
    y = 86; X = [40 + 37 * x for x in (0, 4, 10)]; s = pared(X[0], y, 48) + linea((X[0], y), (X[2], y), g=4) + rep8((X[0] + 3, y), (X[2], y), n=12) + articulado(X[2], y + 3, True) + nudo(X[2], y, 4.5) + nudo(X[1], y, 6, "#fff", RO)
    s += txt((X[0] + X[2]) / 2, 44, "15 kN/m", RO) + txt(X[1], 126, "rótula", RO, w=600) + nudos8({1: (X[0], y), 2: (X[1], y), 3: (X[2], y)}, {1: (16, 26), 2: (0, 22), 3: (-26, 26)}) + cotas(X, 148, ("4 m", "6 m")) + txt(230, 192, "IPE 360:  A = 72,7 cm²,  I = 16 270 cm⁴,  E = 210 GPa", w=400)
    svg("t8/fig-8-3.svg", 460, 204, s, "Viga empotrada en 1, con una rótula a 4 metros y un rodillo en 3, 6 metros más allá. Lleva 15 kilonewtons por metro en toda su longitud")
def fig84():
    N = {1: (70, 210), 2: (70, 66), 3: (262, 210), 4: (262, 66)}; s = pared(48, 210, 40) + pared(48, 66, 40) + "".join(f'<g transform="translate({N[k][0]},{N[k][1]}) rotate(90)">{p("M0,0 L-10,20 H10 z", "#fff", g=1.6)}</g>' for k in (1, 2))
    for a, b in ((1, 3), (2, 4), (3, 4), (1, 4)): s += linea(N[a], N[b], g=3.4)
    s += linea(N[2], N[3], c=RO, g=3.4) + "".join(nudo(*v, 5.5, "#fff", AZ) for v in N.values()) + fl(262, 218, 262, 262) + txt(274, 256, "40 kN", RO, "start") + txt(214, 162, "+40 °C", RO, "start")
    s += nudos8(N, {1: (0, 26), 2: (0, -22), 3: (-22, 20), 4: (0, -22)}) + "".join(txt(x, y, k, AZ if k != 5 else RO, font_style="italic") for k, (x, y) in enumerate(((166, 228), (166, 58), (274, 144), (128, 154), (128, 126)), 1)) + cotas((70, 262), 292, ("4 m",)) + cotav((66, 210), 318, ("3 m",))
    for k, x in enumerate(("Todas las barras:", "A = 12 cm²", "E = 210 GPa", "α = 1,2·10⁻⁵ °C⁻¹")): s += t(334, 214 + 21 * k, x, font_size=14, font_weight=700 if k == 0 else 400)
    svg("t8/fig-8-4.svg", 464, 322, s, "Celosía de un recuadro de 4 por 3 metros con dos diagonales, sujeta en los nudos 1 y 2. 40 kilonewtons hacia abajo en el nudo 3, y la diagonal de 2 a 3 calentada 40 grados")
def marco8(L, h, e, x0, y0, y4=0):
    N = {1: (x0, y0), 2: (x0, y0 - e * h), 3: (x0 + e * L, y0 - e * h), 4: (x0 + e * L, y0 - e * y4)}; return N, linea(N[1], N[2], N[3], N[4], g=4) + nudo(*N[2], 5) + nudo(*N[3], 5)
def fig85():
    N, s = marco8(6, 4, 36, 84, 228); s += suelo(*N[1]) + suelo(*N[4]) + fl(32, 84, 74, 84) + txt(48, 72, "30 kN", RO) + "".join(fl(x, 34, x, 76) for x in (84, 300)) + txt(94, 48, "120 kN", RO, "start") + txt(310, 48, "120 kN", RO, "start") + nudos8(N, {1: (-24, -4), 2: (20, 22), 3: (-20, 22), 4: (24, -4)}) + cotas((84, 300), 262, ("6 m",)) + cotav((84, 228), 346, ("4 m",))
    s += txt(192, 76, "IPE 330", AZ, w=600) + txt(108, 166, "HEB 200", AZ, "start", w=600)
    svg("t8/fig-8-5.svg", 460, 292, s, "Pórtico empotrado de 6 metros de luz y 4 de altura, con 30 kilonewtons horizontales en el nudo 2 y 120 hacia abajo en los nudos 2 y 3")
def fig86():
    N, s = marco8(8, 5, 32, 86, 238); s += articulado(*N[1]) + articulado(*N[4]) + rep8((90, 78), (338, 78), n=10) + txt(214, 36, "18 kN/m", RO) + rep8((86, 84), (86, 234), (-1, 0), 22, 7) + txt(6, 252, "4 kN/m", RO, "start") + nudos8(N, {1: (24, -6), 2: (20, 22), 3: (-20, 22), 4: (-24, -6)}) + cotas((86, 342), 282, ("8 m",)) + cotav((78, 238), 384, ("5 m",)) + txt(214, 98, "IPE 400", AZ, w=600) + txt(98, 166, "HEB 220", AZ, "start", w=600)
    svg("t8/fig-8-6.svg", 460, 312, s, "Pórtico de bases articuladas, de 8 metros de luz y 5 de altura, con 18 kilonewtons por metro en la viga y viento de 4 en el pilar izquierdo")
def fig87():
    e = 48; O = (52, 238); N = {1: O, 2: (O[0] + 4 * e, O[1] - 3 * e), 3: (O[0] + 6.5 * e, O[1] - 3 * e)}; s = linea(N[1], N[2], N[3], g=5) + articulado(*N[1]) + articulado(*N[3]) + nudo(*N[2], 5)
    s += "".join(fl(round(N[1][0] + 4 * e * k / 7, 1), 44, round(N[1][0] + 4 * e * k / 7, 1), round(N[1][1] - 3 * e * k / 7 - 7, 1), RO, 1.4) for k in range(8)) + p(f"M{N[1][0]},44 H{N[2][0]}", c=RO, g=1.6) + txt(148, 34, "10 kN/m en planta", RO) + rep8((N[2][0] + 8, 94), (N[3][0], 94), n=5) + txt(304, 56, "8 kN/m", RO)
    s += nudos8(N, {1: (32, 4), 2: (6, 26), 3: (26, -12)}) + cotas((N[1][0], N[2][0], N[3][0]), 284, ("4 m", "2,5 m")) + cotav((94, 238), 402, ("3 m",)) + txt(300, 176, "Losa de 1 × 0,18 m", w=400) + txt(300, 196, "E = 30 GPa", w=400)
    svg("t8/fig-8-7.svg", 460, 314, s, "Zanca de escalera que sube 3 metros en 4 de planta, seguida de un rellano de 2,5 metros. 10 kilonewtons por metro en planta en la zanca y 8 en el rellano, con apoyos en los dos extremos")
def fig88():
    N, s = marco8(10, 4, 27, 62, 190); s += suelo(*N[1]) + suelo(*N[4]) + txt(197, 34, "media: +30 °C", RO) + txt(197, 54, "cara superior 20 °C más caliente que la inferior", OC, w=600, z=13.5) + p("M68,70 H326", c=RO, g=2.4, m='stroke-dasharray="2 5"') + nudos8(N, {1: (-24, -4), 2: (20, 22), 3: (-20, 22), 4: (24, -4)}) + cotas((62, 332), 224, ("10 m",)) + cotav((82, 190), 374, ("4 m",)) + txt(197, 104, "IPE 450, h = 0,45 m", AZ, w=600) + txt(74, 156, "HEB 240", AZ, "start", w=600)
    svg("t8/fig-8-8.svg", 460, 254, s, "Pórtico empotrado de 10 metros de luz y 4 de altura con la viga calentada 30 grados de media y con la cara superior 20 grados más caliente que la inferior")
def fig89():
    N, s = marco8(6, 4, 36, 60, 208); s += suelo(*N[1]) + suelo(*N[4]); x, y = N[4]
    s += p(f"M{x+34},{y+30} m-17,0 h34", c=OC, g=1.8) + p(f"M{x},{y+4} L{x+34},{y+28}", c=OC, g=1.3, m='stroke-dasharray="4 3"') + horario(x, y - 28, 15, OC) + txt(x + 26, y - 26, "2 mrad", OC, "start") + txt(x + 58, y + 34, "5 mm →", OC, "start") + txt(x + 58, y + 16, "12 mm ↓", OC, "start") + nudos8(N, {1: (-24, -4), 2: (20, 22), 3: (-20, 22), 4: (-24, -4)}) + cotas((60, 276), 260, ("6 m",)) + cotav((64, 208), 412, ("4 m",)) + txt(168, 56, "IPE 330", AZ, w=600) + txt(72, 146, "HEB 200", AZ, "start", w=600)
    svg("t8/fig-8-9.svg", 460, 290, s, "El pórtico del problema 5, sin cargas. La base 4 baja 12 milímetros, se desplaza 5 hacia fuera y gira 2 milirradianes en sentido horario")
def fig810():
    N, s = marco8(6, 4, 36, 84, 222, 1); s += suelo(*N[1]) + articulado(*N[4], True, -20) + rep8((88, 78), (296, 78), n=9) + txt(192, 36, "18 kN/m", RO) + fl(32, 78, 74, 78) + txt(46, 66, "15 kN", RO) + nudos8(N, {1: (-24, -4), 2: (20, 22), 3: (-20, 22), 4: (-26, -2)}); x, y = N[4]
    a = math.radians(20); g = lambda r: (round(x - 26 * math.sin(a) * -1 + r * math.cos(a), 1), round(y + 26 * math.cos(a) - r * math.sin(a), 1)); s += p(f"M{g(-60)[0]},{g(-60)[1]} L{g(70)[0]},{g(70)[1]}", c=GR, g=1.4) + p(f"M{g(-60)[0]},{g(-60)[1]} h56", c=GR, g=1, m='stroke-dasharray="4 3"') + txt(g(-60)[0] + 74, g(-60)[1] + 5, "20°") + cotas((84, 300), 268, ("6 m",)) + cotav((78, 186, 222), 408, ("3 m", "1 m")) + txt(192, 98, "IPE 400", AZ, w=600) + txt(96, 166, "HEB 240", AZ, "start", w=600)
    svg("t8/fig-8-10.svg", 460, 298, s, "Pórtico empotrado en 1, con pilares de 4 y 3 metros. El pie del segundo descansa en un rodillo sobre un plano inclinado 20 grados. 18 kilonewtons por metro en la viga y 15 horizontales en el nudo 2")
def fig811():
    e = 40; x0 = 30; y = 96; X = [x0 + e * v for v in (0, .5, 5, 9.5, 10)]; s = rect(x0, y, 10 * e, 24, CL, AZ, 1.8) + "".join(rect(x - 8, 62, 16, 34, "#fff", AZ, 1.5) + fl(x, 26, x, 58) for x in X[1:4]) + "".join(txt(x + d, 18, f"{v} kN", RO, a) for x, v, d, a in ((X[1], 350, -20, "start"), (X[2], 600, 0, "middle"), (X[3], 350, 20, "end")))
    s += "".join(resorte(x0 + 10 + 38 * k, y + 24, x0 + 10 + 38 * k, y + 60) for k in range(11)) + p(f"M{x0},{y+60} H{x0+10*e}", g=1.8) + "".join(p(f"M{x0+8+12*k},{y+60} l-5,7", c=GR, g=1.1) for k in range(33)) + cotas((X[1], X[2], X[3]), 186, ("4,5 m", "4,5 m")) + cotas((X[0], X[4]), 222, ("10 m",))
    s += txt(230, 266, "Sección 1,2 × 0,6 m,  E = 30 GPa,  balasto 30 000 kN/m³", w=400)
    svg("t8/fig-8-11.svg", 460, 278, s, "Viga de cimentación de 10 metros con tres pilares que bajan 350, 600 y 350 kilonewtons, a medio metro de los extremos y en el centro, sobre un terreno representado por muelles")
def fig812():
    e = 30; X = (92, 92 + 6 * e); Y = (266, 266 - 4 * e, 266 - 7.5 * e); N = {1: (X[0], Y[0]), 2: (X[1], Y[0]), 3: (X[0], Y[1]), 4: (X[1], Y[1]), 5: (X[0], Y[2]), 6: (X[1], Y[2])}; s = linea(N[1], N[5], g=4) + linea(N[2], N[6], g=4) + linea(N[3], N[4], g=4) + linea(N[5], N[6], g=4) + suelo(*N[1]) + suelo(*N[2]) + "".join(nudo(*N[k], 5) for k in (3, 4, 5, 6))
    for y in Y[1:]: s += rep8((X[0] + 5, y), (X[1] - 5, y), alto=18, n=8)
    s += fl(42, Y[2], 82, Y[2]) + txt(60, Y[2] - 9, "8 kN", RO) + fl(42, Y[1], 82, Y[1]) + txt(58, Y[1] - 9, "14 kN", RO) + nudos8(N, {1: (-24, -4), 2: (-22, -4), 3: (20, 20), 4: (-20, 20), 5: (20, 20), 6: (-20, 20)}) + cotas(X, 296, ("6 m",)) + cotav((Y[2], Y[1], Y[0]), 306, ("3,5 m", "4 m")) + txt(182, Y[2] + 20, "IPE 360", AZ, w=600) + txt(104, 226, "HEB 240", AZ, "start", w=600)
    for k, (x, c) in enumerate((("G: 22 kN/m", RO), ("Q: 12 kN/m", RO), ("V: viento", RO), ("T: +25 °C", OC))): s += txt(366, 60 + 24 * k, x, c, "start")
    s += txt(366, 156, "G, Q y T, en las", w=400, a="start", z=13) + txt(366, 172, "dos vigas", w=400, a="start", z=13)
    svg("t8/fig-8-12.svg", 468, 326, s, "Pórtico empotrado de una crujía de 6 metros y dos plantas de 4 y 3,5 metros, con carga permanente, sobrecarga y temperatura en las vigas, y viento de 14 y 8 kilonewtons en los nudos de la izquierda")

if __name__ == "__main__":
    for f in (fig1, fig2, fig3, fig4, fig5, fig6, fig7, fig8, fig21, fig22, fig23, fig24, fig25, fig26, fig31, fig32, fig33, fig34, fig35, fig41, fig42, fig43, fig44, fig45, fig46, fig51, fig52, fig53, fig54, fig55, fig56, fig61, fig62, fig63, fig64, fig65, fig66, fig71, fig72, fig73, fig81, fig82, fig83, fig84, fig85, fig86, fig87, fig88, fig89, fig810, fig811, fig812): f()
    print("Figuras dibujadas")
