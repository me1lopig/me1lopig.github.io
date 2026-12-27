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

if __name__ == "__main__":
    for f in (fig1, fig2, fig3, fig4, fig5, fig6, fig7, fig8): f()
    print("Figuras dibujadas")
