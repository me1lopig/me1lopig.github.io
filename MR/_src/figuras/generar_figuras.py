"""Dibuja las figuras estáticas en SVG (solo biblioteca estándar).
Lienzos de 460 de ancho y letra de 15, para que los rótulos se lean también en el móvil."""
import math, random
from pathlib import Path
D = Path(__file__).parent
AZ, TI, AG, RO, GR = "#1f4e79", "#22303c", "#8fc3ea", "#b23a2b", "#8d949b"
R1, R2, BORDE = "#d9b27c", "#c79a5b", "#5f4522"

def svg(nombre, w, h, cuerpo, etiqueta):
    (D / nombre).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{etiqueta}" '
        f'font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="{TI}"><defs>'
        + "".join(f'<marker id="{i}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>' for i, c in (("f", TI), ("r", RO), ("a", AZ)))
        + f'</defs><rect width="{w}" height="{h}" fill="#fff"/>{cuerpo}</svg>', encoding="utf-8")

def t(x, y, s, a="start", **k):
    return f'<text x="{x}" y="{y}" text-anchor="{a}"' + "".join(f' {c.replace("_","-")}="{v}"' for c, v in k.items()) + f'>{s}</text>'
def p(d, relleno="none", c=TI, g=1.3, m=""): return f'<path d="{d}" fill="{relleno}" stroke="{c}" stroke-width="{g}" stroke-linejoin="round" {m}/>'
def rect(x, y, w, h, f, c=BORDE, g=1.3, m=""): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" stroke="{c}" stroke-width="{g}" {m}/>'
def fl(x1, y1, x2, y2, c=RO, g=3, i="r"): return p(f"M{x1},{y1} L{x2},{y2}", c=c, g=g, m=f'marker-end="url(#{i})"')
def cota(x1, y1, x2, y2): return p(f"M{x1},{y1} L{x2},{y2}", g=1.1, m='marker-start="url(#f)" marker-end="url(#f)"')
def sub(a, b): return f'{a}<tspan dy="4" font-size="11">{b}</tspan>'
def motas(x, y, w, h, n, s, clip):
    r = random.Random(s)
    return f'<g clip-path="url(#{clip})">' + "".join(f'<circle cx="{x+r.random()*w:.1f}" cy="{y+r.random()*h:.1f}" r="{.7+r.random()*1.1:.1f}" fill="{BORDE}" opacity=".55"/>' for _ in range(n)) + "</g>"

def fig1():
    s = '<clipPath id="k"><path d="M20,60 H300 V250 H20 z"/></clipPath>'
    s += rect(20, 60, 280, 190, R1) + motas(20, 60, 280, 190, 330, 4, "k") + '<g clip-path="url(#k)">'
    for k in range(-1, 5): s += p(f"M{-10+k*0},{95+k*52} L320,{45+k*52}", c="#3f2d14", g=3)
    for k in range(-1, 5): s += p(f"M{45+k*72},40 L{95+k*72},270", c="#3f2d14", g=2.4)
    s += "</g>" + rect(20, 60, 280, 190, "none", TI, 1.6)
    s += t(160, 30, "Macizo rocoso", "middle", font_weight=700, font_size=17) + t(160, 49, "todo el conjunto", "middle", font_size=14)
    s += '<clipPath id="m"><circle cx="385" cy="110" r="46"/></clipPath>' + f'<circle cx="385" cy="110" r="46" fill="{R1}" stroke="{TI}" stroke-width="1.6"/>' + motas(339, 64, 92, 92, 120, 9, "m")
    s += f'<circle cx="222" cy="125" r="13" fill="none" stroke="{TI}" stroke-width="1.6"/>' + p("M235,123 L339,112", g=1.2)
    s += t(385, 30, "Matriz rocosa", "middle", font_weight=700, font_size=17) + t(385, 49, "sin planos", "middle", font_size=14)
    s += t(388, 206, "Discontinuidades", "middle", font_weight=700, font_size=15, fill=AZ) + t(385, 226, "los planos que", "middle", font_size=14) + t(385, 243, "la dividen", "middle", font_size=14)
    s += fl(322, 203, 262, 214, AZ, 1.6, "a")
    svg("t1/fig-1-1-macizo.svg", 460, 262, s, "Macizo rocoso dividido por dos familias de planos y detalle de la matriz rocosa")

def fig2():
    X = lambda e: 128 + (e + 13) / 8 * 316
    s = ""
    for e in range(-13, -4):
        s += p(f"M{X(e):.1f},30 V262", c="#e3e9ef", g=1)
        if e % 2: s += t(f"{X(e):.1f}", 22, f'10<tspan dy="-6" font-size="11">{str(e).replace("-", "−")}</tspan>', "middle", font_size=14)
    for i, (n, a, b) in enumerate([("Arenisca", -10, -5), ("Caliza, dolomía", -12, -6), ("Volcánicas", -12, -7), ("Esquisto", -9, -7), ("Granito", -12, -9), ("Lutita", -13, -9), ("Pizarra", -13, -10), ("Sal", -13, -11)]):
        y = 38 + i * 28
        s += f'<rect x="{X(a):.1f}" y="{y}" width="{X(b)-X(a):.1f}" height="17" rx="4" fill="{AG}" stroke="{AZ}"/>' + t(120, y + 14, n, "end")
    s += t(286, 284, "permeabilidad de la matriz sana, k (m/s)", "middle", font_size=14)
    svg("t1/fig-1-2-permeabilidad.svg", 460, 294, s, "Intervalos de permeabilidad de la matriz de ocho tipos de roca, en escala logarítmica")

def fig3():
    s = p("M50,120 V240 H310 V120", "none", TI, 2.4) + f'<path d="M51,150 H309 V239 H51 z" fill="{AG}" opacity=".6"/>'
    s += f'<rect x="95" y="70" width="170" height="140" rx="6" fill="#fff" fill-opacity=".55" stroke="{TI}" stroke-width="2"/>'
    for k in range(1, 17): s += p(f"M{95+k*10},70 V210", c=GR, g=.7)
    for k in range(1, 14): s += p(f"M95,{70+k*10} H265", c=GR, g=.7)
    r = random.Random(5)
    for x, y in [(115, 188), (145, 192), (176, 187), (208, 193), (240, 188), (130, 166), (162, 168), (194, 167), (226, 165), (178, 148)]:
        q = [(x + (13 + 3*r.random())*math.cos(a), y + (10 + 3*r.random())*math.sin(a)) for a in (0, .9, 1.9, 2.9, 3.9, 5)]
        s += p("M" + " L".join(f"{a:.1f},{b:.1f}" for a, b in q) + " z", R2, BORDE)
    s += p("M20,140 H95 M265,140 H338", c=TI, g=4) + rect(338, 116, 46, 48, "#c3c8cd", TI) + t(361, 145, "motor", "middle", font_size=13)
    s += p("M150,56 A60,16 0 0 1 212,56", c=RO, g=2.4, m='marker-end="url(#r)"') + t(182, 32, "20 vueltas/min, 10 min", "middle", fill=RO, font_weight=600)
    s += t(396, 200, "malla", "middle") + t(396, 218, "de 2 mm", "middle") + p("M362,200 L268,190", g=1.1)
    s += t(396, 246, "agua", "middle", fill=AZ) + p("M374,241 L300,222", c=AZ, g=1.1)
    s += t(180, 266, "diez fragmentos de 40 a 60 g", "middle")
    svg("t1/fig-1-3-durabilidad.svg", 460, 280, s, "Tambor de malla medio sumergido en agua, con diez fragmentos de roca, que gira movido por un motor")

def fig4():
    s = rect(35, 52, 90, 14, "#c3c8cd", TI) + rect(35, 214, 90, 14, "#c3c8cd", TI) + '<clipPath id="q"><rect x="48" y="66" width="64" height="148"/></clipPath>' + rect(48, 66, 64, 148, R1) + motas(48, 66, 64, 148, 110, 3, "q")
    s += p("M106,66 L84,120 L88,132 L56,214 M88,132 L104,176", c=RO, g=2) + fl(80, 14, 80, 48) + fl(80, 280, 80, 250) + t(92, 30, "P", fill=RO, font_weight=700)
    s += cota(18, 66, 18, 214) + t(9, 145, "H", "middle", font_weight=600) .replace('x="9"', 'x="30"') + cota(48, 240, 112, 240) + t(120, 246, "D", font_weight=600)
    ox, oy = 190, 232
    s += p(f"M{ox},30 V{oy} H446", g=1.6)
    s += p(f"M{ox},{oy} C{ox+14},{oy-6} {ox+22},{oy-22} {ox+30},{oy-38} L{ox+94},{oy-150} C{ox+106},{oy-170} {ox+118},{oy-178} {ox+128},{oy-176} C{ox+146},{oy-172} {ox+150},{oy-110} {ox+168},{oy-84} C{ox+184},{oy-62} {ox+210},{oy-54} {ox+246},{oy-52}", c=AZ, g=3)
    s += p(f"M{ox},{oy-177} H{ox+126}", c=RO, g=1.4, m='stroke-dasharray="5 4"') + t(ox - 6, oy - 172, sub("σ", "c"), "end", fill=RO, font_weight=700, font_size=17)
    s += p(f"M{ox+46},{oy-66} H{ox+80} V{oy-125.5}", g=1.2) + t(ox + 86, oy - 88, "E", font_weight=700, font_size=17)
    s += t(ox + 134, oy - 184, "rotura", fill=RO, font_weight=600) + t(ox + 176, oy - 98, "residual", fill=AZ)
    s += t(ox + 8, 26, "σ = P/A", font_weight=600) + t(446, 252, "deformación axial, ε", "end")
    svg("t1/fig-1-4-compresion.svg", 460, 286, s, "Probeta cilíndrica comprimida entre dos platos y curva tensión-deformación con el módulo E, la resistencia de pico y la residual")

def cono(x, y, d): return f'<path d="M{x-15},{y-26*d} H{x+15} L{x+4},{y} H{x-4} z" fill="#c3c8cd" stroke="{TI}" stroke-width="1.3"/>'
def fig5():
    s = ""
    # diametral
    s += f'<path d="M22,104 H118 A15,33 0 0 1 118,170 H22 z" fill="{R1}" stroke="{BORDE}" stroke-width="1.3"/><ellipse cx="22" cy="137" rx="13" ry="33" fill="{R2}" stroke="{BORDE}" stroke-width="1.3"/>'
    s += cono(76, 104, 1) + cono(76, 170, -1) + cota(98, 107, 98, 167) + t(104, 143, "D", font_weight=700)
    # axial
    s += f'<path d="M186,110 V164 A44,12 0 0 0 274,164 V110 z" fill="{R1}" stroke="{BORDE}" stroke-width="1.3"/><ellipse cx="230" cy="110" rx="44" ry="12" fill="{R2}" stroke="{BORDE}" stroke-width="1.3"/>'
    s += cono(230, 110, 1) + cono(230, 176, -1) + cota(256, 118, 256, 170) + t(238, 150, "D", font_weight=700) + cota(186, 214, 274, 214) + t(230, 232, "W", "middle", font_weight=700)
    # bloque
    s += p("M336,122 L352,104 L398,101 L432,114 L438,152 L420,173 L366,177 L338,160 z", R1, BORDE)
    s += cono(386, 102, 1) + cono(386, 176, -1) + cota(412, 108, 412, 170) + t(395, 144, "D", font_weight=700) + cota(336, 214, 438, 214) + t(387, 232, "W", "middle", font_weight=700)
    for x in (76, 230, 386): s += fl(x, 44, x, 74)
    s += t(88, 58, "P", fill=RO, font_weight=700)
    for x, n in ((76, "Diametral"), (230, "Axial"), (387, "Bloque")): s += t(x, 26, n, "middle", font_weight=700, font_size=17)
    svg("t1/fig-1-5-carga-puntual.svg", 460, 242, s, "Ensayo de carga puntual diametral, axial y sobre un bloque, con la distancia D entre puntas y la anchura W")

def fig6():
    s = t(112, 24, "Directa", "middle", font_weight=700, font_size=17) + t(340, 24, "Indirecta (brasileño)", "middle", font_weight=700, font_size=17)
    s += rect(82, 74, 60, 34, "#c3c8cd", TI) + rect(82, 196, 60, 34, "#c3c8cd", TI) + '<clipPath id="u"><rect x="88" y="104" width="48" height="96"/></clipPath>' + rect(88, 104, 48, 96, R1) + motas(88, 104, 48, 96, 60, 6, "u") + p("M88,150 L104,154 L120,148 L136,153", c=RO, g=2.2)
    s += fl(112, 72, 112, 40) + fl(112, 232, 112, 264) + t(124, 56, "P", fill=RO, font_weight=700)
    s += '<clipPath id="v"><circle cx="340" cy="152" r="56"/></clipPath>' + f'<circle cx="340" cy="152" r="56" fill="{R1}" stroke="{BORDE}" stroke-width="1.4"/>' + motas(284, 96, 112, 112, 120, 7, "v")
    s += rect(296, 82, 88, 14, "#c3c8cd", TI) + rect(296, 208, 88, 14, "#c3c8cd", TI) + p("M340,97 L337,125 L343,150 L338,180 L340,207", c=RO, g=2.4)
    s += fl(340, 42, 340, 78) + fl(340, 262, 340, 226) + t(352, 58, "P", fill=RO, font_weight=700)
    for y in (134, 166): s += fl(333, y, 306, y, AZ, 2, "a") + fl(347, y, 374, y, AZ, 2, "a")
    s += t(410, 156, sub("σ", "t"), fill=AZ, font_weight=700, font_size=18) + cota(270, 97, 270, 207) + t(250, 157, "D", font_weight=700)
    svg("t1/fig-1-6-traccion.svg", 460, 276, s, "Tracción directa de un cilindro y ensayo brasileño, en el que un disco comprimido se abre por el diámetro cargado")

def fig7():
    s = rect(110, 60, 150, 176, "#eef3f8", TI, 2.4) + f'<rect x="112" y="62" width="146" height="172" fill="{AG}" opacity=".5"/>' + rect(152, 34, 66, 48, "#c3c8cd", TI) + rect(152, 214, 66, 22, "#c3c8cd", TI)
    s += '<clipPath id="w"><rect x="156" y="82" width="58" height="132"/></clipPath>' + rect(156, 82, 58, 132, R1) + motas(156, 82, 58, 132, 90, 8, "w") + p("M152,78 V218 M218,78 V218", c="#2c7a4b", g=3)
    s += fl(185, 4, 185, 32) + t(198, 20, sub("σ", "1"), fill=RO, font_weight=700, font_size=18)
    for y in (110, 148, 186): s += fl(118, y, 148, y, AZ, 2, "a") + fl(252, y, 222, y, AZ, 2, "a")
    s += t(98, 153, sub("σ", "3"), "end", fill=AZ, font_weight=700, font_size=18)
    s += t(290, 90, "pistón", ) + p("M286,85 L220,58", g=1.1) + t(290, 128, "membrana", fill="#2c7a4b") + p("M286,124 L221,132", c="#2c7a4b", g=1.1) + t(290, 166, "probeta") + p("M286,162 L212,168", g=1.1) + t(290, 204, "líquido a presión", fill=AZ) + p("M286,200 L246,206", c=AZ, g=1.1)
    svg("t1/fig-1-7-triaxial.svg", 460, 246, s, "Célula triaxial: probeta con membrana, rodeada de líquido a presión y cargada por un pistón")


# ---------- Tema 2 ----------
def marco(x, y, w, h, dentro, i, fondo=R1):
    return f'<clipPath id="m{i}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath>' + rect(x, y, w, h, fondo, "none") + f'<g clip-path="url(#m{i})">{dentro}</g>' + rect(x, y, w, h, "none", TI, 1.5)
L1 = "#3f2d14"
def ln(x1, y1, x2, y2, g=2.2, c=L1, m=""): return p(f"M{x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f}", c=c, g=g, m=m)

def fig21():
    W, H = 210, 118
    def titulo(x, y, a, b): return t(x, y, a, font_weight=700, font_size=16) + t(x, y + 18, b, font_size=13.5)
    s = ""
    # estratificación
    ox, oy = 12, 10; d = ""
    for k, (a, c) in enumerate([(26, "#e3c493"), (14, "#c79a5b"), (34, "#d9b27c"), (12, "#b98a62"), (32, "#e8d2a8")]):
        y = oy + sum((26, 14, 34, 12, 32)[:k]); d += f'<path d="M{ox-5},{y+18} L{ox+W+5},{y-14} V{y+a+4-14} L{ox-5},{y+a+18} z" fill="{c}" stroke="{L1}" stroke-width="1.8"/>'
    s += marco(ox, oy, W, H, rect(ox, oy, W, H, "#e8d2a8", "none") + d, 1) + titulo(ox, oy + H + 20, "Estratificación", "límites entre capas")
    # diaclasas
    ox = 238; d = "".join(ln(ox - 20 + k*38, oy - 5, ox + 4 + k*38, oy + H + 5) for k in range(7)) + "".join(ln(ox - 5, oy + 12 + k*34, ox + W + 5, oy + 4 + k*34) for k in range(5))
    s += marco(ox, oy, W, H, d, 2) + titulo(ox, oy + H + 20, "Diaclasas", "roturas sin desplazamiento")
    # falla
    ox, oy = 12, 186; d = ""
    for lado, dy in ((0, 0), (1, 30)):
        zona = f"M{ox-5},{oy-5} H{ox+130} L{ox+70},{oy+H+5} H{ox-5} z" if not lado else f"M{ox+130},{oy-5} H{ox+W+5} V{oy+H+5} H{ox+70} z"
        d += f'<clipPath id="fa{lado}"><path d="{zona}"/></clipPath><g clip-path="url(#fa{lado})">' + "".join(rect(ox - 5, oy - 40 + dy + 26*k, W + 10, 26, ("#e3c493", "#c79a5b", "#e8d2a8", "#b98a62")[k % 4], L1, 1) for k in range(7)) + "</g>"
    d += ln(ox + 130, oy - 5, ox + 70, oy + H + 5, 4, RO)
    s += marco(ox, oy, W, H, d + fl(ox + 86, oy + 66, ox + 103, oy + 32, TI, 2, "f") + fl(ox + 134, oy + 40, ox + 117, oy + 74, TI, 2, "f"), 3) + titulo(ox, oy + H + 20, "Falla", "rotura con desplazamiento")
    # esquistosidad
    ox = 238; d = "".join(p(f"M{ox-10},{oy+14+k*9} C{ox+50},{oy-14+k*9} {ox+110},{oy+18+k*9} {ox+W+10},{oy-22+k*9}", c=L1, g=1.1) for k in range(16))
    s += marco(ox, oy, W, H, d, 4, "#b7bdb9") + titulo(ox, oy + H + 20, "Esquistosidad", "minerales orientados")
    svg("t2/fig-2-1-tipos.svg", 460, 352, s, "Cuatro tipos de discontinuidad: estratificación, diaclasas, falla y esquistosidad")

def fig22():
    s = ""
    def juntas(x0, x1, y0, y1, a, paso=17):
        m = math.tan(math.radians(a)); return "".join(ln(x0 - 200, y - (-200)*0 + 0, x1 + 200, y - (x1 - x0 + 400)*m, 1.3) for y in range(int(y0 - 100), int(y1 + 500), paso))
    # talud
    s += '<clipPath id="ta"><path d="M10,40 H70 L112,150 H146 V178 H10 z"/></clipPath>' + p("M10,40 H70 L112,150 H146 V178 H10 z", R1) + '<g clip-path="url(#ta)">' + "".join(ln(-60, -20 + k*17, 160, 100 + k*17, 1.4) for k in range(-6, 14)) + "</g>" + p("M10,40 H70 L112,150 H146 V178 H10 z", g=1.8)
    s += fl(84, 60, 112, 78)
    # presa
    s += '<clipPath id="pr"><path d="M160,132 H302 V178 H160 z"/></clipPath>' + rect(160, 132, 142, 46, R1) + '<g clip-path="url(#pr)">' + "".join(ln(140, 128 + k*13, 320, 146 + k*13, 1.4) for k in range(-2, 5)) + "</g>"
    s += f'<path d="M160,62 H214 V132 H160 z" fill="{AG}"/>' + p("M214,52 H228 L262,132 H214 z", "#c3c8cd", TI, 1.6) + rect(160, 132, 142, 46, "none", TI, 1.8) + fl(240, 158, 284, 163)
    # túnel
    s += '<clipPath id="tu"><path d="M316,40 H450 V178 H316 z M352,150 V112 A31,31 0 0 1 414,112 V150 z" clip-rule="evenodd"/></clipPath><g clip-path="url(#tu)">' + rect(316, 40, 134, 138, R1) + "".join(ln(300, -30 + k*17, 470, 70 + k*17, 1.4) for k in range(-4, 16)) + "</g>"
    s += p("M352,150 V112 A31,31 0 0 1 414,112 V150 z", "#fff", TI, 1.8) + rect(316, 40, 134, 138, "none", TI, 1.8) + fl(396, 74, 390, 104)
    for x, a, b in ((78, "Talud", "desliza el bloque"), (231, "Presa", "desliza o filtra"), (383, "Túnel", "caen bloques")): s += t(x, 26, a, "middle", font_weight=700, font_size=17) + t(x, 200, b, "middle", font_size=14)
    svg("t2/fig-2-2-influencia.svg", 460, 212, s, "Orientaciones desfavorables de las discontinuidades en un talud, el cimiento de una presa y un túnel")

def fig23():
    # bloque con un plano que buza: rumbo, buzamiento y dirección de buzamiento
    s = p("M40,120 L150,58 H400 L290,120 z", "#ead7b0") + p("M40,120 H290 V260 H40 z", R1) + p("M290,120 L400,58 V198 L290,260 z", R2)
    s += p("M120,120 L230,58 L330,198 V198 L290,220.5 L220,260 z", "none", "none", 0)
    s += f'<path d="M120,120 L230,58 L230,58 L330,198 L220,260 z" fill="{AG}" opacity=".85" stroke="{AZ}" stroke-width="2"/>'
    s += ln(120, 120, 230, 58, 4.5, RO) + p("M175,89 H292", c=TI, g=1.6, m='stroke-dasharray="5 4"') + fl(175, 89, 255, 201, AZ, 3.2, "a")
    s += p("M225,89 A50,50 0 0 1 204,130", c=TI, g=1.6, m='marker-end="url(#f)"') + t(228, 122, "β", font_weight=700, font_size=20)
    s += t(112, 74, "dirección", "end", fill=RO, font_weight=700) + p("M114,72 L146,102", c=RO, g=1.1)
    s += "".join(t(304, y, q, fill=AZ, font_weight=700, paint_order="stroke", stroke="#fff", stroke_width=5) for y, q in ((236, "línea de máxima"), (255, "pendiente"))) + p("M300,230 L256,206", c=AZ, g=1.1)
    # brújula en planta
    s += t(60, 28, "Buzamiento: β, respecto a la horizontal", font_size=14.5)
    svg("t2/fig-2-3-orientacion.svg", 460, 272, s, "Bloque cortado por un plano inclinado, con su dirección horizontal, su línea de máxima pendiente y el buzamiento beta")

def fig24():
    cx, cy, r = 150, 78, 122
    s = p(f"M{cx-r},{cy} A{r},{r} 0 0 0 {cx+r},{cy} z", "#f1f6fb", TI, 1.8) + ln(cx - r - 14, cy, cx + r + 14, cy, 1.8, TI)
    b = math.radians(50); x, y = cx + r*math.cos(b), cy + r*math.sin(b); px, py = cx - r*math.sin(b), cy + r*math.cos(b)
    zen = (cx, cy - r)
    corte = lambda X, Y: cx + (X - cx) * (cy - zen[1]) / (Y - zen[1])
    s = f'<g transform="translate(0,62)">{s}' + ln(cx - 20, cy - 24, x, y, 3.4, AZ) + ln(cx, cy, px, py, 2.4, RO, 'stroke-dasharray="6 4"') + f'<circle cx="{px:.1f}" cy="{py:.1f}" r="6" fill="{RO}"/><circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="{AZ}"/>'
    s += ln(cx, cy - r, x, y, 1.1, "#51606e", 'stroke-dasharray="3 3"') + ln(cx, cy - r, px, py, 1.1, "#51606e", 'stroke-dasharray="3 3"')
    for q, c in ((corte(x, y), AZ), (corte(px, py), RO)): s += f'<circle cx="{q:.1f}" cy="{cy}" r="5.5" fill="#fff" stroke="{c}" stroke-width="2.6"/>'
    s += f'<circle cx="{cx}" cy="{cy-r}" r="4" fill="{TI}"/>' + t(cx + 10, cy - r + 6, "cenit") + p(f"M{cx+38},{cy} A38,38 0 0 1 {cx+38*math.cos(b):.1f},{cy+38*math.sin(b):.1f}", g=1.4) + t(cx + 42, cy + 24, "β", font_weight=700, font_size=17)
    s += t(px - 2, py + 24, "polo", "middle", fill=RO, font_weight=700) + t(x + 10, y + 14, "plano", fill=AZ, font_weight=700) + "</g>"
    # planta
    X, Y, Q = 382, 140, 62
    d = lambda ang: Q * math.tan(math.radians(90 - ang) / 2)
    s += f'<circle cx="{X}" cy="{Y}" r="{Q}" fill="#f1f6fb" stroke="{TI}" stroke-width="1.8"/>' + p(f"M{X},{Y-Q} A{Q/math.cos(b):.1f},{Q/math.cos(b):.1f} 0 0 1 {X},{Y+Q}", c=AZ, g=3.2)
    s += f'<circle cx="{X-d(40):.1f}" cy="{Y}" r="6" fill="{RO}"/>' + t(X, Y - Q - 9, "N", "middle", font_weight=700) + t(X, 34, "Proyección", "middle", font_weight=700, font_size=16) + t(cx, 26, "", "middle") + t(36, 34, "Corte", font_weight=700, font_size=16)
    s += t(X, Y + Q + 24, "vista en planta", "middle", font_size=14)
    svg("t2/fig-2-4-proyeccion.svg", 460, 276, s, "Corte de la semiesfera inferior con un plano y su polo proyectados desde el cenit, y su representación en planta")

def fig25():
    s = '<clipPath id="af"><rect x="12" y="12" width="436" height="224"/></clipPath>' + rect(12, 12, 436, 224, R1) + '<g clip-path="url(#af)">'
    for k in range(-1, 6): s += ln(-40, 70 + k*56, 520, -28 + k*56 + 0, 2.4)
    # familia 2, no persistente
    for x, y0, y1 in ((70, 30, 128), (150, 96, 232), (232, 0, 90), (318, 60, 236), (404, 0, 112)): s += ln(x, y0, x + (y1 - y0)*.28, y1, 2.4)
    s += p("M-10,190 C60,176 110,172 170,160 C240,148 330,128 470,108 L470,122 C330,142 250,160 180,172 C110,186 60,190 -10,204 z", "#8f5b34", L1, 1.4) + "</g>" + rect(12, 12, 436, 224, "none", TI, 1.6)
    def et(x, y, s_, a="middle"): return f'<text x="{x}" y="{y}" text-anchor="{a}" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="5" stroke-linejoin="round">{s_}</text>'
    s += cota(196, 31, 205, 80) + et(212, 60, "espaciado", "start") + cota(306, 62, 354, 234) + et(322, 208, "persistencia", "end") + et(96, 178, "relleno") 
    s += p("M430,112 V126", c=RO, g=3) + et(442, 146, "abertura", "end") + et(75, 52, "tamaño de", "middle") + et(75, 69, "bloque", "middle")
    s += f'<path d="M262,236 q-8,-12 0,-22 q8,10 0,22" fill="{AG}" stroke="{AZ}"/><path d="M280,236 q-7,-11 0,-20 q7,9 0,20" fill="{AG}" stroke="{AZ}"/>' + t(270, 258, "filtraciones", "middle", fill=AZ, font_weight=700)
    svg("t2/fig-2-5-parametros.svg", 460, 268, s, "Afloramiento con dos familias de discontinuidades y rótulos de espaciado, persistencia, abertura, relleno, tamaño de bloque y filtraciones")

def fig26():
    r = random.Random(12); s = ""
    formas = {"Escalonada": lambda u: 9 * (-1 if u % 1 > .5 else 1) * .55 - 7 * (u // .5 % 2), "Ondulada": lambda u: 8 * math.sin(2 * math.pi * u * .9), "Plana": lambda u: 0}
    for i, (n, f) in enumerate(formas.items()):
        s += t(100, 58 + i * 92 + 34, n, "end", font_weight=700)
        for j, (m, a) in enumerate((("rugosa", 2.6), ("lisa", .7), ("pulida", 0))):
            y = 40 + i * 92 + j * 28; q = 0; pts = []
            for k in range(141):
                q = .6 * q + a * (r.random() * 2 - 1); pts.append(f"{116 + k*1.86:.1f},{y + f(k/70) + q:.1f}")
            s += f'<polyline points="{" ".join(pts)}" fill="none" stroke="{AZ}" stroke-width="2"/>' + t(388, y + 5, m) 
        if i < 2: s += ln(12, 118 + i*92, 448, 118 + i*92, 1, "#d6e2ee")
    svg("t2/fig-2-6-rugosidad.svg", 460, 296, s, "Nueve perfiles de rugosidad: escalonados, ondulados y planos, cada uno rugoso, liso y pulido")

def fig27():
    r = random.Random(4); s = '<clipPath id="me"><rect x="14" y="14" width="190" height="318"/></clipPath><g clip-path="url(#me)">'
    H = [14, 58, 112, 168, 224, 278, 332]; C = ["#a9744a", "#c08a55", "#cfa06a", "#d6b483", "#d2c3a4", "#c3c8cd"]
    for k in range(6): s += f'<rect x="14" y="{H[k]}" width="190" height="{H[k+1]-H[k]+1}" fill="{C[k]}"/>'
    def bloque(x, y, a, b, red, c="#c3c8cd"):
        n = 10; q = [(x + a*(1+.05*(r.random()-.5))*abs(math.cos(u))**red*math.copysign(1, math.cos(u)), y + b*(1+.05*(r.random()-.5))*abs(math.sin(u))**red*math.copysign(1, math.sin(u))) for u in (2*math.pi*i/28 for i in range(28))]
        return p("M" + " L".join(f"{X:.1f},{Y:.1f}" for X, Y in q) + " z", c, "#6f7982", 1)
    for x, y, a in ((60, 146, 13), (120, 158, 15), (172, 140, 12)): s += bloque(x, y, a, a*.75, 1)
    for x in (42, 98, 154, 206): s += bloque(x, 196, 22, 21, .6)
    for x in (32, 82, 132, 182): s += bloque(x, 251, 23, 24, .32)
    for x in (8, 58, 108, 158, 208): s += ln(x, 278, x, 334, 1.8, "#4a5158")
    s += ln(14, 306, 204, 306, 1.8, "#4a5158")
    for _ in range(60): s += f'<circle cx="{14+190*r.random():.1f}" cy="{16+92*r.random():.1f}" r="1.2" fill="{BORDE}" opacity=".6"/>'
    s += "</g>" + rect(14, 14, 190, 318, "none", TI, 1.6)
    for k, (g, n) in enumerate((("VI", "Suelo residual"), ("V", "Completamente"), ("IV", "Muy"), ("III", "Moderadamente"), ("II", "Ligeramente"), ("I", "Roca sana"))):
        y = (H[k] + H[k+1]) / 2 + 5; s += t(240, y, g, "middle", font_weight=700, font_size=17) + t(258, y, n + (" meteorizada" if 0 < k < 5 else ""), font_size=14)
        if k: s += ln(204, H[k], 448, H[k], 1, "#d6e2ee")
    svg("t2/fig-2-7-meteorizacion.svg", 460, 344, s, "Perfil de meteorización de arriba abajo: suelo residual, grados V, IV, III y II, y roca sana, con bloques cada vez mayores")


# ---------- Tema 3 ----------
def fig31():
    s = '<clipPath id="q3"><rect x="62" y="62" width="70" height="150"/></clipPath>' + rect(62, 62, 70, 150, R1) + motas(62, 62, 70, 150, 100, 31, "q3")
    a = math.radians(62); cx, cy, dx = 97, 137, 35
    s += ln(cx - dx, cy + dx*math.tan(a), cx + dx, cy - dx*math.tan(a), 3.4, RO)
    s += fl(97, 18, 97, 56) + fl(97, 256, 97, 218) + t(110, 32, sub("σ", "1"), fill=RO, font_weight=700, font_size=18)
    for y in (100, 174): s += fl(20, y, 54, y, AZ, 2.4, "a") + fl(174, y, 140, y, AZ, 2.4, "a")
    s += t(18, 142, sub("σ", "3"), fill=AZ, font_weight=700, font_size=18)
    s += ln(cx - dx, cy + dx*math.tan(a), cx + dx, cy + dx*math.tan(a), 1.3, TI, 'stroke-dasharray="4 3"') + p(f"M{cx-dx+26},{cy+dx*math.tan(a):.1f} A26,26 0 0 0 {cx-dx+26*math.cos(a):.1f},{cy+dx*math.tan(a)-26*math.sin(a):.1f}", g=1.5) + t(92, 196, "θ", font_weight=700, font_size=18, paint_order="stroke", stroke="#fff", stroke_width=4)
    # círculo
    ox, oy, fi = 214, 218, math.radians(34); s3, s1 = 26, 196; C, R = (s1+s3)/2, (s1-s3)/2; c = R/math.cos(fi) - C*math.tan(fi)
    s += p(f"M{ox},40 V{oy} H452", g=1.6) + f'<path d="M{ox+s3},{oy} A{R},{R} 0 0 1 {ox+s1},{oy}" fill="{AZ}" fill-opacity=".1" stroke="{AZ}" stroke-width="2.6"/>'
    s += ln(ox, oy - c, ox + 236, oy - c - 236*math.tan(fi), 3, RO); tx_, ty_ = ox + C - R*math.sin(fi), oy - R*math.cos(fi)
    s += ln(ox + C, oy, tx_, ty_, 1.4, TI, 'stroke-dasharray="5 4"') + f'<circle cx="{tx_:.1f}" cy="{ty_:.1f}" r="5.5" fill="{RO}"/>' + p(f"M{ox+C+24},{oy} A24,24 0 0 0 {ox+C-24*math.sin(fi):.1f},{oy-24*math.cos(fi):.1f}", g=1.5) + t(ox + C + 10, oy - 28, "2θ", font_weight=700, font_size=17)
    s += t(ox - 6, oy - c + 6, "c", "end", font_weight=700, font_size=18, fill=RO) + t(ox + s3, oy + 22, sub("σ", "3"), "middle", fill=AZ, font_weight=700, font_size=17) + t(ox + s1, oy + 22, sub("σ", "1"), "middle", fill=AZ, font_weight=700, font_size=17) + t(ox + 6, 50, "τ", font_weight=700, font_size=17)
    x0 = 150; y0 = oy - c - x0*math.tan(fi); s += ln(ox + x0, y0, ox + x0 + 60, y0, 1.2) + p(f"M{ox+x0+46},{y0:.1f} A46,46 0 0 0 {ox+x0+46*math.cos(fi):.1f},{y0-46*math.sin(fi):.1f}", g=1.4) + t(ox + x0 + 52, y0 - 10, "φ", font_weight=700, font_size=18, fill=RO)
    s += t(448, 262, "tensión normal", "end", font_size=14)
    svg("t3/fig-3-1-coulomb.svg", 460, 272, s, "Probeta con un plano de rotura inclinado un ángulo theta y su círculo de Mohr, tangente a la recta de Coulomb")

def fig32():
    m, e, ox, oy = 14, 66, 74, 252; f = lambda q: q + math.sqrt(max(0, m*q + 1)); st = (math.sqrt(m*m+4) - m)/2; s = ""
    def env(q): D = f(q) - q; d = 1 + m/(2*D); sn = q + D/(d+1); return sn, (sn - q)*math.sqrt(d)
    for a, b, c, n in ((-st, 0, "#2c7a4b", ""), (0, 1, OCR, ""), (.18, f(.18), AZ, ""), (.55, f(.55), AZ, "")): R = (b-a)/2*e; s += f'<path d="M{ox+a*e:.1f},{oy} A{R:.1f},{R:.1f} 0 0 1 {ox+b*e:.1f},{oy}" fill="{c}" fill-opacity=".10" stroke="{c}" stroke-width="2.4"/>'
    q = [env(-st*.999 + (2.4 + st)*(k/80)**2) for k in range(81)]; s += '<polyline points="' + " ".join(f"{ox+a*e:.1f},{oy-b*e:.1f}" for a, b in [(-st, 0)] + q if b*e < 226) + f'" fill="none" stroke="{RO}" stroke-width="3.4"/>'
    (x1, y1), (x2, y2) = env(.18), env(.55); k = (y2-y1)/(x2-x1); xi = -.62; s += ln(ox + xi*e, oy - (y1 + k*(xi-x1))*e, ox + 4.8*e, oy - (y1 + k*(4.8-x1))*e, 2.4, TI, 'stroke-dasharray="7 5"')
    s = '<clipPath id="ev"><rect x="6" y="20" width="450" height="234"/></clipPath><g clip-path="url(#ev)">' + s + "</g>" + p(f"M10,{oy} H452 M{ox},24 V{oy}", g=1.6)
    H = dict(font_weight=700, paint_order="stroke", stroke="#fff", stroke_width=4)
    s += t(ox + 8, 36, "τ", font_weight=700, font_size=17) + t(12, oy + 22, "tracción", fill="#2c7a4b", font_weight=700) + t(ox + .52*e, oy + 42, "compresión simple", "middle", fill=OCR, font_weight=700) + ln(ox + .5*e, oy + 28, ox + .5*e, oy + 4, 1.2, OCR) + t(ox + 2.9*e, oy + 22, "triaxiales", "middle", fill=AZ, font_weight=700)
    s += t(362, 78, "curva", fill=RO, **H) + t(ox + 3.3*e - 14, oy - (y1 + k*(3.3-x1))*e, "recta", "end", **H)
    svg("t3/fig-3-2-envolvente.svg", 460, 304, s, "Círculos de tracción, compresión simple y triaxiales, con una envolvente curva que los toca todos y una recta que se aparta de ella a bajas tensiones")

def fig33():
    s = ""
    def pr(x, ancho, i): return f'<clipPath id="r3{i}"><rect x="{x}" y="58" width="{ancho}" height="132"/></clipPath>' + rect(x, 58, ancho, 132, R1) + motas(x, 58, ancho, 132, 80, 40+i, f"r3{i}")
    s += pr(46, 60, 0) + "".join(p(f"M{x},58 L{x-3},100 L{x+3},146 L{x-1},190", c=RO, g=2.2) for x in (60, 76, 92))
    s += pr(200, 60, 1) + ln(204, 188, 256, 60, 3.2, RO)
    s += p("M352,58 H412 C430,100 430,148 412,190 H352 C334,148 334,100 352,58 z", R1) + "".join(ln(382 - s_*13 + 15*k, 100, 382 + s_*13 + 15*k, 148, 1.8, RO) for k in (-1, 0, 1) for s_ in (-1, 1))
    for x in (76, 230, 382): s += rect(x - 36, 48, 72, 10, "#c3c8cd", TI) + rect(x - 36, 190, 72, 10, "#c3c8cd", TI) + fl(x, 20, x, 45)
    for y in (106, 142): s += fl(172, y, 194, y, AZ, 1.8, "a") + fl(288, y, 266, y, AZ, 1.8, "a") + fl(308, y, 336, y, AZ, 2.8, "a") + fl(456, y, 428, y, AZ, 2.8, "a")
    for x, a, b, c in ((76, "Sin confinar", "grietas verticales", "frágil"), (230, "Poco confinada", "plano de corte", "frágil"), (382, "Muy confinada", "se abomba", "dúctil")): s += t(x, 222, a, "middle", font_weight=700) + t(x, 241, b, "middle", font_size=14) + t(x, 260, c, "middle", font_size=14, fill=RO, font_weight=700)
    svg("t3/fig-3-3-modos.svg", 460, 270, s, "Tres probetas: sin confinar, con grietas verticales; con poco confinamiento, rota por un plano inclinado; y muy confinada, abombada y sin rotura brusca")

def fig34():
    s = ""
    for i, (x, b, n, r) in enumerate(((76, 0, "β = 0°", "alta"), (230, 60, "β ≈ 60°", "mínima"), (384, 90, "β = 90°", "alta"))):
        g = "".join(ln(-140, k*13, 140, k*13, 1.8) for k in range(-12, 13))
        s += f'<clipPath id="a3{i}"><rect x="{x-32}" y="52" width="64" height="134"/></clipPath>' + rect(x - 32, 52, 64, 134, "#b7bdb9") + f'<g clip-path="url(#a3{i})"><g transform="translate({x},119) rotate({-b})">{g}</g></g>' + rect(x - 32, 52, 64, 134, "none", TI, 1.6) + fl(x, 12, x, 48) + fl(x, 226, x, 190)
        s += t(x, 246, n, "middle", font_weight=700, font_size=16) + t(x, 265, "resistencia " + r, "middle", font_size=14, fill=RO if i == 1 else TI, font_weight=700 if i == 1 else 400)
    svg("t3/fig-3-4-anisotropia.svg", 460, 274, s, "Tres probetas de roca foliada con los planos horizontales, inclinados 60 grados y verticales, y su resistencia: alta, mínima y alta")

# ---------- Tema 4 ----------
def fig41():
    s = t(112, 26, "Corte directo", "middle", font_weight=700, font_size=16) + t(338, 26, "Resultado", "middle", font_weight=700, font_size=16)
    d = "M36,150 " + " ".join(f"L{36+k*4},{150 - (5 if (k//4)%2 else 0) - (k%3)}" for k in range(1, 38)) + " L184,150"
    s += p(d.replace("M36,150", "M36,150") + " V212 H36 z", R1) + f'<g transform="translate(14,-3)">' + p(d + " V90 H36 z", R2) + "</g>"
    s += fl(124, 44, 124, 82, AZ, 2.8, "a") + fl(110, 254, 110, 217, AZ, 2.8, "a") + fl(6, 112, 46, 112) + fl(226, 184, 189, 184)
    s += t(134, 62, sub("σ", "n"), fill=AZ, font_weight=700, font_size=18) + t(22, 102, "τ", "middle", fill=RO, font_weight=700, font_size=18) + t(208, 174, "τ", "middle", fill=RO, font_weight=700, font_size=18)
    ox, oy = 262, 216
    s += p(f"M{ox},44 V{oy} H452", g=1.6) + p(f"M{ox},{oy} C{ox+20},{oy-90} {ox+30},{oy-140} {ox+50},{oy-140} C{ox+80},{oy-140} {ox+84},{oy-78} {ox+126},{oy-72} L{ox+184},{oy-70}", c=RO, g=3.2)
    s += p(f"M{ox},{oy} C{ox+18},{oy-46} {ox+34},{oy-66} {ox+70},{oy-68} L{ox+184},{oy-68}", c=AZ, g=3.2)
    s += t(ox + 58, oy - 146, "pico", fill=RO, font_weight=700) + t(ox + 184, oy - 80, "residual", "end", font_weight=700) + t(ox + 70, oy - 42, "junta lisa", fill=AZ, font_weight=700) + t(ox + 98, oy - 112, "junta rugosa", fill=RO, font_weight=700)
    s += t(ox + 8, 54, "τ", font_weight=700, font_size=17) + t(448, oy + 22, "desplazamiento", "end", font_size=14)
    svg("t4/fig-4-1-corte.svg", 460, 264, s, "Dos bloques separados por una junta rugosa, con tensión normal y de corte. Curvas de tensión de corte y desplazamiento: la junta rugosa tiene un pico y baja al valor residual, y la lisa llega a él sin pico")

def fig42():
    s = ""
    for i, (x, tit, a, b) in enumerate(((20, "Tensión normal baja", "el bloque sube", "la junta se abre"), (250, "Tensión normal alta", "los dientes se rompen", "la junta no se abre"))):
        n, w, h = 5, 38, 17; Y = 168
        inf = [(x, Y)] + [q for k in range(n) for q in ((x + k*w + w*.72, Y - h), (x + (k+1)*w, Y))]
        D = lambda q: " L".join(f"{X:.1f},{Z:.1f}" for X, Z in q)
        s += p(("M" + D(inf) if i == 0 else f"M{x},{Y} L{x+n*w},{Y}") + f" L{x+n*w},{Y+48} L{x},{Y+48} z", R1)
        if i == 0:
            dx, dy = 13.7, -8.5; s += p("M" + D([(X + dx, Z + dy) for X, Z in inf]) + f" L{x+n*w+dx:.1f},{Y-72} L{x+dx:.1f},{Y-72} z", R2)
            s += fl(x + 95, 48, x + 95, 86, AZ, 2, "a") + fl(x + 212, 172, x + 212, 130, TI, 2.4, "f")
        else:
            s += rect(x, Y - 7, n*w + 13, 7, "#8f5b34", "none", 0) + rect(x + 13, Y - 71, n*w, 64, R2) + p("M" + D(inf), c=TI, g=1.6, m='stroke-dasharray="5 4"') + ln(x - 4, Y, x + n*w + 17, Y, 3, RO)
            s += "".join(fl(x + q, 42, x + q, 93, AZ, 3.4, "a") for q in (55, 95, 135))
        s += t(x + 100, 26, tit, "middle", font_weight=700, font_size=15) + t(x + 100, 240, a, "middle", font_weight=700, fill=("#2c7a4b", RO)[i]) + t(x + 100, 259, b, "middle", font_size=14)
    svg("t4/fig-4-2-dientes.svg", 460, 270, s, "Junta en dientes de sierra. Con tensión normal baja, el bloque superior sube por los dientes y la junta se abre. Con tensión alta, los dientes se cortan por la base")

def fig43():
    ox, oy, W, H = 52, 236, 392, 200; e, m = 26, 26 * 1.32
    fb, i, fr, c = 28, 18, 26, 2.1; T = lambda a: math.tan(math.radians(a)); st = c/(T(fb+i)-T(fr)); X = lambda q: ox + q*e; Y = lambda q: oy - q*e*.86
    s = p(f"M{ox},24 V{oy} H452", g=1.6) + ln(ox, oy, X(14.6), Y(14.6*T(fr)), 2, "#51606e", 'stroke-dasharray="6 4"')
    s += p(f"M{X(0)},{Y(0)} L{X(st):.1f},{Y(st*T(fb+i)):.1f} L{X(14.6):.1f},{Y(c+14.6*T(fr)):.1f}", c=OCR, g=3)
    jr, jc = 11, 60; q = [(.02 + 14.58*(k/90)**2) for k in range(91)]; s += '<polyline points="' + f"{ox},{oy} " + " ".join(f"{X(a):.1f},{Y(a*T(min(70, fr + jr*math.log10(jc/a)))):.1f}" for a in q) + f'" fill="none" stroke="{RO}" stroke-width="3.2"/>'
    s += ln(X(st), Y(st*T(fb+i)), X(st), oy, 1.2, OCR, 'stroke-dasharray="4 3"') + t(X(st), oy + 21, sub("σ", "T"), "middle", fill=OCR, font_weight=700, font_size=17)
    K = dict(font_weight=700, paint_order="stroke", stroke="#fff", stroke_width=4)
    s += t(X(1.9), Y(1.9*T(fb+i)) + 30, "suben", fill=OCR, **K) + t(X(2.9), Y(7.7), "se rompen los dientes", fill=OCR, **K) + ln(X(5.6), Y(1.25), X(6.2), Y(4.45), 1.2, RO) + t(X(4.6), Y(.5), "curva real", fill=RO, **K) + t(X(10.6), Y(10.6*T(fr)) + 34, "residual", fill="#51606e", **K)
    s += t(ox + 8, 36, "τ", font_weight=700, font_size=17) + t(448, oy + 22, "tensión normal", "end", font_size=14)
    svg("t4/fig-4-3-envolventes.svg", 460, 266, s, "Resistencia de una junta frente a la tensión normal: modelo de Patton, con dos rectas que se cortan en sigma T, curva real entre ellas y recta residual por debajo")

def perfil(jrc, semilla):
    """Perfil sintético de 10 cm cuyo Z2 da el JRC pedido (Tse y Cruden, 1979)."""
    r = random.Random(semilla); on = [(k, k**-1.35*(.6 + .8*r.random()), 2*math.pi*r.random()) for k in range(1, 41)]
    y = [sum(a*math.sin(2*math.pi*k*j/200 + f) for k, a, f in on) for j in range(201)]; m = sum(y)/201
    z = math.sqrt(sum(((y[j] - y[j-1])/.5)**2 for j in range(1, 201))/200); e = 10**((jrc - 32.2)/32.47)/z
    return [(j*.5, (v - m)*e) for j, v in enumerate(y)]

def fig44():
    s = t(18, 22, "Perfil", font_weight=700) + t(446, 22, "JRC", "end", font_weight=700); y = 36
    for k in range(10):
        jrc = 2*k + 1; q = perfil(jrc, 21 + 5*k); a = max(v for _, v in q)*3.6; b = -min(v for _, v in q)*3.6; y += a + 9
        s += '<polyline points="' + " ".join(f"{18 + X*3.6:.1f},{y - Z*3.6:.1f}" for X, Z in q) + f'" fill="none" stroke="{AZ}" stroke-width="2"/>' + t(446, f"{y+5:.1f}", f"{2*k} – {2*k+2}", "end"); y += b + 9
    y += 14; s += "".join(f'<rect x="{18 + 36*k}" y="{y:.0f}" width="36" height="7" fill="{TI if k % 2 == 0 else "#fff"}" stroke="{TI}"/>' for k in range(10)) + "".join(t(18 + 3.6*v, f"{y+24:.0f}", n, "middle", font_size=14) for v, n in ((0, "0"), (50, "5 cm"), (97, "10 cm")))
    svg("t4/fig-4-4-jrc.svg", 460, round(y + 34), s, "Diez perfiles de rugosidad de 10 centímetros, de JRC 0 a 20, cada vez más irregulares")

def fig45():
    a = 34; g = "M-20,0 " + " ".join(f"L{-20+k*5},{(-4, 2, -1, 3, -3, 1)[k % 6]}" for k in range(1, 36)) + " L160,0"
    s = p("M30,232 H330", c=TI, g=2) + f'<g transform="translate(66,216) rotate({-a})">' + rect(0, 0, 268, 12, "#c3c8cd", TI) + '<g transform="translate(60,-46)">' + p(g + " V46 H-20 z", R1) + '<g transform="translate(-12,-3)">' + p(g + " V-46 H-20 z", R2) + "</g></g>" + "</g>"
    ar = math.radians(a); s += p(f"M{66+78},228 A78,78 0 0 0 {66+78*math.cos(ar):.1f},{222-78*math.sin(ar):.1f}", g=1.5) + t(154, 210, "α", font_weight=700, font_size=19, fill=RO)
    s += fl(116, 80, 78, 106) + t(20, 70, "desliza", fill=RO, font_weight=700) + t(330, 96, "junta natural", font_weight=700) + p("M326,92 L226,60", g=1.2) + t(330, 176, "mesa que", font_size=14) + t(330, 194, "se inclina", font_size=14) + t(330, 212, "despacio", font_size=14)
    svg("t4/fig-4-5-mesa.svg", 460, 246, s, "Mesa inclinada un ángulo alfa con una muestra partida por una junta natural. La mitad superior empieza a deslizar")

# ---------- Tema 5 ----------
def fig51():
    x, y, h, e = 14, 62, 44, 2.88; s = ""; tot = 0
    P = [(38, "c", "38"), (7, "n", "7"), (24, "c", "24"), (17, "a", ""), (13, "c", "13"), (9, "n", "9"), (25, "x", "")]
    for i, (L, k, n) in enumerate(P):
        X, W = x + tot*e, L*e
        if k == "c" or k == "n": s += f'<rect x="{X+1:.1f}" y="{y}" width="{W-2:.1f}" height="{h}" rx="7" fill="{R1 if k == "c" else "#dfe3e6"}" stroke="{BORDE if k == "c" else GR}" stroke-width="1.6"/>'
        elif k == "a":
            r = random.Random(3); s += "".join(f'<circle cx="{X+4+(W-8)*r.random():.1f}" cy="{y+5+(h-10)*r.random():.1f}" r="{3+3*r.random():.1f}" fill="#c9b79a" stroke="{BORDE}" stroke-width=".8"/>' for _ in range(34))
        else: s += f'<rect x="{X:.1f}" y="{y}" width="{W:.1f}" height="{h}" fill="none" stroke="{GR}" stroke-dasharray="4 3"/>'
        if n: s += t(f"{X+W/2:.1f}", y + 28, n, "middle", font_weight=700 if k == "c" else 400)
        tot += L
    X = x + 24*e; s += p(f"M{x+9*e:.0f},{y+1} l5,14 l-6,14 l4,14", c=RO, g=2) + fl(x + 9*e, 36, x + 9*e, y - 3, RO, 1.8) + t(x + 9*e + 4, 28, "rotura de perforación: se ignora", "start", fill=RO, font_size=14)
    s += ln(x + 74.5*e, y + h + 4, x + 74.5*e, y + h + 16, 1.2) + t(x + 77*e, y + h + 31, "triturado", "middle", font_size=14) + ln(x + 120*e, y + h + 4, x + 120*e, y + h + 16, 1.2) + t(x + 120*e, y + h + 31, "sin recuperar", "middle", font_size=14)
    s += cota(x, y + h + 48, x + 133*e, y + h + 48) + t(230, y + h + 68, "maniobra: 133 cm", "middle", font_size=14) + t(230, y + h + 98, "RQD = (38 + 24 + 13) / 133 = 56 %", "middle", font_weight=700, font_size=17)
    svg("t5/fig-5-1-rqd.svg", 460, 216, s, "Testigo de 133 centímetros con piezas de 38, 7, 24, 13 y 9 centímetros, un tramo triturado y otro sin recuperar. El RQD es del 56 por ciento")

def tunel(x, y, a, h): return f"M{x-a},{y} V{y-h+a} A{a},{a} 0 0 1 {x+a},{y-h+a} V{y} z"
def fig52():
    s = '<clipPath id="tu"><rect x="8" y="36" width="444" height="196"/></clipPath>' + rect(8, 36, 444, 196, R1, TI) + '<g clip-path="url(#tu)">' + motas(8, 36, 444, 196, 260, 51, "tu")
    s += p("M86,206 C62,160 58,110 70,92 Q122,64 174,92 C186,110 182,160 158,206 z", "#b9824a", BORDE, 1.6) + p(tunel(122, 206, 30, 58), "#fff", TI, 2.4)
    s += p("M306,148 Q346,62 386,148 z", "#b9824a", BORDE, 1.6) + p(f"M306,206 V148 H386 V206 z", "#fff", TI, 2.4) + ln(230, 36, 230, 232, 1.6, TI) + "</g>"
    s += t(122, 24, "Terzaghi", "middle", font_weight=700, font_size=17) + t(346, 24, "Protodyakonov", "middle", font_weight=700, font_size=17)
    H = dict(font_weight=700, paint_order="stroke", stroke="#fff", stroke_width=4)
    s += cota(200, 78, 200, 147) + t(207, 118, sub("H", "p"), **H) + cota(200, 149, 200, 206) + t(207, 184, sub("H", "t"), **H) + cota(92, 220, 152, 220) + t(122, 252, "B", "middle", font_weight=700)
    s += cota(406, 106, 406, 147) + t(414, 132, "h", **H) + cota(306, 220, 386, 220) + t(346, 252, "B", "middle", font_weight=700)
    svg("t5/fig-5-2-carga.svg", 460, 264, s, "A la izquierda, la masa de roca suelta sobre un túnel según Terzaghi, de altura Hp. A la derecha, el arco parabólico de altura h de Protodyakonov")

def fig53():
    s = ""
    for i, (y, L, tit) in enumerate(((44, 34, "Sostenimiento cerca del frente"), (164, 150, "Sostenimiento lejos del frente"))):
        s += t(134, y - 12, tit, "start", font_weight=700)
        s += rect(12, y, 92, 82, R1, TI) + p(f"M30,{y+72} V{y+40} A28,28 0 0 1 86,{y+40} V{y+72} z", "#fff", TI, 2.2) + rect(134, y, 314, 82, R1, TI) + f'<rect x="160" y="{y+14}" width="288" height="56" fill="#fff" stroke="{TI}" stroke-width="2"/>'
        s += "".join(ln(x, y + 14, x, y + 70, 4, AZ) for x in range(160 + L, 446, 17)) + ln(160 + L, y + 17, 448, y + 17, 5, AZ)
        s += cota(31, y + 58, 85, y + 58) if i else cota(161, y + 42, 158 + L, y + 42)
        s += t(58, y + 50, "vano", "middle", fill=RO, font_weight=700) if i else t(177, y + 34, "vano", "middle", fill=RO, font_weight=700, paint_order="stroke", stroke="#fff", stroke_width=4)
    s += t(58, 262, "sección", "middle", font_size=14) + t(290, 262, "perfil, con el frente a la izquierda", "middle", font_size=14)
    svg("t5/fig-5-3-vano.svg", 460, 272, s, "Dos túneles. Si el sostenimiento llega cerca del frente, el vano es la longitud sin sostener; si queda lejos, es la anchura del túnel")

def fig54():
    s = ""
    for i, (x, tit, bj) in enumerate(((10, "Rotura plana", -38), (238, "Vuelco", 72))):
        roca = f"M{x},206 H{x+50} L{x+116},58 H{x+212} V226 H{x} z"; s += f'<clipPath id="ta{i}"><path d="{roca}"/></clipPath>' + p(roca, R1, TI, 2) + f'<g clip-path="url(#ta{i})"><g transform="translate({x+92},130) rotate({bj})">' + "".join(ln(-260, k*22, 260, k*22, 2) for k in range(-12, 13)) + "</g></g>" + t(x + 106, 26, tit, "middle", font_weight=700, font_size=17)
        s += p(f"M{x+50+30},206 A30,30 0 0 0 {x+50+30*.407:.1f},{206-30*.913:.1f}", g=1.8) + f'<text x="{x+88}" y="200" font-weight="700" font-size="17" paint-order="stroke" stroke="#fff" stroke-width="4">{sub("β", "s")}</text>'
    s += fl(76, 96, 30, 132) + t(12, 92, "desliza", fill=RO, font_weight=700) + p("M316,72 C296,64 276,84 266,116", c=RO, g=3, m='marker-end="url(#r)"') + t(244, 66, "vuelca", fill=RO, font_weight=700)
    s += t(116, 250, "la junta buza como el talud", "middle", font_size=14) + t(344, 250, "la junta buza al revés", "middle", font_size=14)
    svg("t5/fig-5-4-talud.svg", 460, 262, s, "Dos taludes. En la rotura plana, las juntas buzan hacia el mismo lado que el talud y los bloques deslizan. En el vuelco, buzan hacia dentro con mucha inclinación y los bloques giran")

# ---------- Tema 6 ----------
def fig61():
    s = ""
    for i, (a, b, tit, d) in enumerate((("RQD", ("J", "n"), "Tamaño", "de los bloques"), (("J", "r"), ("J", "a"), "Resistencia", "de las juntas"), (("J", "w"), "SRF", "Agua", "y tensiones"))):
        x = 14 + i*150; s += rect(x, 14, 132, 112, "#fff", TI, 1.4) + f'<clipPath id="q6{i}"><rect x="{x}" y="14" width="132" height="112"/></clipPath><g clip-path="url(#q6{i})">'
        if i == 0: s += rect(x, 14, 132, 112, R1) + "".join(ln(x-20, 30+k*34, x+150, 14+k*34, 2.2) for k in range(5)) + "".join(ln(x+14+k*36, 0, x+30+k*36, 140, 2.2) for k in range(4))
        elif i == 1:
            z = " ".join(f"L{x+k*6},{70 + (-7, 5, -3, 8, -5, 3)[k % 6]}" for k in range(0, 23)); s += p(f"M{x},140 {z} V140 z", R1) + f'<g transform="translate(5,-7)">' + p(f"M{x-20},0 L{x-20},70 {z} V0 z", R2) + "</g>" + fl(x + 84, 38, x + 40, 38) + fl(x + 48, 104, x + 92, 104)
        else:
            s += rect(x, 14, 132, 112, R1) + p(tunel(x + 66, 104, 26, 50), "#fff", TI, 2.2) + "".join(fl(x + q, 20, x + q, 44, RO, 2.4) for q in (38, 66, 94)) + fl(x + 6, 82, x + 32, 82, RO, 2.4) + fl(x + 126, 82, x + 100, 82, RO, 2.4) + "".join(p(f"M{x+q},66 q-5,9 0,14 q5,-5 0,-14", AG, AZ, 1) for q in (56, 76))
        s += "</g>" + rect(x, 14, 132, 112, "none", TI, 1.4)
        fr = lambda q: q if isinstance(q, str) else sub(*q)
        s += t(x + 66, 152, fr(a), "middle", font_weight=700, font_size=18) + ln(x + 40, 160, x + 92, 160, 1.6, TI) + t(x + 66, 180, fr(b), "middle", font_weight=700, font_size=18) + t(x + 66, 212, tit, "middle", font_weight=700, fill=AZ) + t(x + 66, 231, d, "middle", font_size=14)
        if i < 2: s += t(x + 141, 167, "×", "middle", font_weight=700, font_size=20)
    svg("t6/fig-6-1-cocientes.svg", 460, 242, s, "Los tres cocientes del índice Q: RQD entre Jn, tamaño de los bloques; Jr entre Ja, resistencia de las juntas; y Jw entre SRF, agua y tensiones")

def fig62():
    X0, Y0, W, H = 196, 62, 252, 336; cx, cy = W/5, H/6; s = ""
    s += t(X0 + W/2, 18, "Superficie de las juntas", "middle", font_weight=700)
    for i, (a, b) in enumerate((("muy", "buena"), ("buena", ""), ("media", ""), ("mala", ""), ("muy", "mala"))): s += t(X0 + (i+.5)*cx, 38 if b else 46, a, "middle", font_size=13) + t(X0 + (i+.5)*cx, 54, b, "middle", font_size=13)
    # y crece hacia abajo: fila 0 masiva (RQD/2 de 50 a 40), filas 1 a 4 según la carta, fila 5 foliada
    F = lambda c: ((45 - c + 50)/45*W, None)
    s += f'<clipPath id="gs"><path d="M{X0},{Y0} h{3*cx} v{cy} h{2*cx} v{5*cy} h{-3*cx} v{-cy} h{-2*cx} z"/></clipPath><g clip-path="url(#gs)">' + rect(X0, Y0, W, H, "#f1f6fb", "none")
    px = lambda v: X0 + (45 - v)/45*W; py = lambda r: Y0 + (50 - r)/10*cy
    for c in range(0, 100, 5): s += ln(px(c - 50), py(50), px(c + 10), py(-10), 2 if c % 10 == 0 else .8, "#51606e")
    s += "</g>"
    for c, r in ((90, 47), (80, 41), (70, 34), (60, 28), (50, 22), (40, 17), (30, 11), (20, 5), (10, -3)): s += t(f"{px(c - r):.1f}", f"{py(r)+5:.1f}", c, "middle", font_weight=700, fill=RO, paint_order="stroke", stroke="#fff", stroke_width=4)
    for i in range(6): s += ln(X0 + i*cx, Y0, X0 + i*cx, Y0 + H, 1, GR)
    for j in range(7): s += ln(8, Y0 + j*cy, X0 + W, Y0 + j*cy, 1, GR)
    for (i, j) in ((3, 0), (4, 0), (0, 5), (1, 5)): s += t(X0 + (i+.5)*cx, Y0 + (j+.5)*cy + 5, "–", "middle", fill="#51606e")
    r = random.Random(8)
    for j, (a, b) in enumerate((("Masiva", "pocas juntas"), ("En bloques", "3 familias"), ("Muy fracturada", "4 o más familias"), ("Plegada", "bloques angulosos"), ("Desintegrada", "trozos sueltos"), ("Foliada", "sin bloques"))):
        y = Y0 + j*cy + 5; g = rect(12, y, 46, 46, R1)
        if j == 0: g += ln(14, y+34, 40, y+18, 1.6)
        elif j == 1: g += "".join(ln(12, y+k*15.3, 58, y+k*15.3, 1.4) + ln(12+k*15.3, y, 12+k*15.3, y+46, 1.4) for k in (1, 2))
        elif j == 2: g += "".join(ln(12, y+k*11.5, 58, y+k*11.5-4, 1.2) + ln(12+k*11.5, y, 12+k*11.5+5, y+46, 1.2) + ln(12, y+k*15+8, 12+k*15+8, y, 1) for k in (1, 2, 3))
        elif j == 3: g += "".join(p(f"M12,{y+6+k*9} q12,-9 23,0 t23,0", g=1.2) for k in range(5)) + "".join(ln(14+k*8, y+2+(k % 3)*14, 18+k*8, y+14+(k % 3)*14, 1.1) for k in range(6)) + "".join(ln(14+k*8, y+24-(k % 2)*14, 17+k*8, y+36-(k % 2)*14, 1.1) for k in range(6))
        elif j == 4: g += "".join(f'<circle cx="{16+38*r.random():.1f}" cy="{y+4+38*r.random():.1f}" r="{2.5+2.5*r.random():.1f}" fill="{R2}" stroke="{BORDE}" stroke-width=".8"/>' for _ in range(60))
        else: g += "".join(p(f"M12,{y+3+k*4.4:.1f} q12,{-5+k*.4:.1f} 23,0 t23,0", g=1) for k in range(10))
        s += f'<clipPath id="ge{j}"><rect x="12" y="{y}" width="46" height="46"/></clipPath><g clip-path="url(#ge{j})">{g}</g>' + rect(12, y, 46, 46, "none", TI, 1.2) + t(66, y + 21, a, font_weight=700, font_size=14) + t(66, y + 38, b, font_size=12.5)
    s += t(12, 46, "Estructura", font_weight=700)
    svg("t6/fig-6-2-gsi.svg", 460, 408, s, "Carta del GSI. Las filas son seis estructuras, de masiva a foliada, y las columnas, cinco calidades de la superficie de las juntas. Las líneas inclinadas dan el GSI, de 90 arriba a la izquierda a 10 abajo a la derecha")

def fig63():
    s = '<clipPath id="es"><rect x="10" y="10" width="440" height="196"/></clipPath>' + rect(10, 10, 440, 196, R1) + '<g clip-path="url(#es)">'
    for k in range(-1, 9): s += ln(0, 20 + k*30, 470, -6 + k*30, 2)
    for k in range(-1, 13): s += ln(8 + k*42, 0, 34 + k*42, 220, 2)
    for k in range(-2, 9): s += ln(-10 + k*70, 220, 90 + k*70, 0, 1.3)
    s += "</g>" + rect(10, 10, 440, 196, "none", TI, 1.6)
    for (x, y, r, n) in ((52, 146, 7, "1"), (112, 128, 20, "2"), (206, 118, 38, "3"), (352, 108, 82, "4")): s += f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" fill-opacity=".45" stroke="{RO}" stroke-width="3"/>' + t(x, y - r - 6 if r < 80 else y + 6, n, "middle", font_weight=700, font_size=18, fill=RO, paint_order="stroke", stroke="#fff", stroke_width=5)
    for i, (n, a, b) in enumerate((("1", "matriz:", "criterio de la roca intacta (Tema 3)"), ("2", "una junta:", "resistencia de esa junta (Tema 4)"), ("3", "dos o tres juntas:", "estudiar cada bloque, sin GSI"), ("4", "muchas juntas:", "macizo como un todo, con GSI"))): s += t(14, 232 + i*22, n, font_weight=700, fill=RO) + f'<text x="32" y="{232+i*22}"><tspan font-weight="700">{a}</tspan> {b}</text>'
    svg("t6/fig-6-3-escala.svg", 460, 308, s, "Macizo fracturado con cuatro círculos de tamaño creciente: el menor cabe en la matriz, el segundo corta una junta, el tercero corta pocas y el mayor abarca muchas")

# ---------- Tema 7 ----------
def fig71():
    B = dict(font_weight=700); s = ""
    def caja(x, y, w, h, l, c="#eef3f8", b="#8fa3b7"): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{c}" stroke="{b}" stroke-width="1.5"/>' + "".join(t(x + w/2, y + 22 + 19*i, q, "middle", font_weight=700 if i == 0 else 400, font_size=15 if i == 0 else 14) for i, q in enumerate(l))
    s += caja(10, 10, 136, 66, ("Laboratorio", sub("σ", "ci") + '<tspan dy="-4">,</tspan> ' + sub("m", "i") + '<tspan dy="-4">,</tspan> ' + sub("E", "i"), "de la matriz"), "#f6ead6", R2) + caja(162, 10, 136, 66, ("Campo", "GSI", "del macizo"), "#f6ead6", R2) + caja(314, 10, 136, 66, ("Excavación", "factor D", "daño del borde"), "#f6ead6", R2)
    s += p("M78,76 V100 H382 V76 M230,76 V100", g=2) + fl(230, 100, 230, 122, TI, 2, "f") + caja(110, 124, 240, 48, ("Hoek-Brown generalizado", sub("m", "b") + '<tspan dy="-4">, s, a</tspan>'), "#dfeaf5", AZ)
    s += p("M230,172 V192 M78,192 H382", g=2) + fl(78, 192, 78, 214, TI, 2, "f") + fl(230, 192, 230, 214, TI, 2, "f") + fl(382, 192, 382, 214, TI, 2, "f")
    s += caja(10, 216, 136, 48, ("Resistencia", "curva " + sub("σ", "1") + '<tspan dy="-4"> – </tspan>' + sub("σ", "3"))) + caja(162, 216, 136, 48, ("c y φ", "para un intervalo")) + caja(314, 216, 136, 48, ("Módulo", sub("E", "m")))
    svg("t7/fig-7-1-camino.svg", 460, 276, s, "Los datos de laboratorio, el GSI y el factor D dan las constantes de Hoek-Brown del macizo, y con ellas se obtienen la curva de resistencia, c y fi equivalentes y el módulo de deformación")

def fig72():
    s = '<clipPath id="d7"><rect x="10" y="40" width="212" height="176"/></clipPath>' + rect(10, 40, 212, 176, R1) + '<g clip-path="url(#d7)">' + "".join(ln(0, 30 + k*28, 240, 50 + k*28, 1.3) for k in range(8)) + "".join(ln(10 + k*34, 30, -4 + k*34, 230, 1.3) for k in range(9)) + "</g>"
    s += p(tunel(116, 176, 56, 96), "#d98a72", RO, 1.6) + p(tunel(116, 166, 42, 72), "#fff", TI, 2.4) + rect(10, 40, 212, 176, "none", TI, 1.5)
    roca = "M238,206 H280 L330,80 H450 V216 H238 z"; s += f'<clipPath id="e7"><path d="{roca}"/></clipPath>' + p(roca, R1, TI, 1.5) + '<g clip-path="url(#e7)">' + "".join(ln(220, 60 + k*28, 470, 40 + k*28, 1.3) for k in range(8)) + "".join(ln(250 + k*32, 40, 268 + k*32, 230, 1.3) for k in range(8)) + p("M238,206 H280 L330,80 H450 V94 H341 L291,220 H238 z", "#d98a72", RO, 1.6) + "</g>" + p(roca, "none", TI, 2)
    s += t(116, 26, "Túnel", "middle", font_weight=700, font_size=17) + t(344, 26, "Talud", "middle", font_weight=700, font_size=17) + rect(30, 232, 18, 14, "#d98a72", RO) + t(56, 244, "zona dañada: con D") + rect(240, 232, 18, 14, R1) + t(266, 244, "resto del macizo: D = 0")
    svg("t7/fig-7-2-dano.svg", 460, 258, s, "Túnel y talud con una banda dañada junto al borde de la excavación, en la que se aplica D. En el resto del macizo, D es cero")

def fig73():
    s = ""
    for i, (tit, a, b, d) in enumerate((("Macizo muy bueno", "rotura frágil", "GSI alto", "M0,0 L44,-138 L50,-40 H118"), ("Macizo medio", "se reblandece", "GSI medio", "M0,0 L44,-96 C62,-96 66,-58 84,-56 H118"), ("Macizo muy malo", "plástico", "GSI bajo", "M0,0 L40,-38 H118"))):
        x = 26 + i*150; s += p(f"M{x},34 V196 H{x+124}", g=1.6) + f'<g transform="translate({x},196)">' + p(d, c=(AZ, OCR, RO)[i], g=3.4) + "</g>" + t(x + 62, 20, tit, "middle", font_weight=700, font_size=14.5) + t(x + 62, 220, a, "middle", font_weight=700, fill=(AZ, OCR, RO)[i]) + t(x + 62, 239, b, "middle", font_size=14) + t(x + 6, 46, "σ", font_weight=700)
    svg("t7/fig-7-3-postrotura.svg", 460, 250, s, "Tres curvas de tensión y deformación: un macizo muy bueno rompe de forma frágil, uno medio se reblandece después del pico y uno muy malo se comporta de forma plástica")

def fig74():
    s = '<clipPath id="g7"><rect x="10" y="38" width="440" height="190"/></clipPath>' + rect(10, 38, 440, 190, R1) + '<g clip-path="url(#g7)">' + "".join(ln(0, 40 + k*30, 470, 28 + k*30, 1.3) for k in range(9)) + "".join(ln(20 + k*44, 20, 34 + k*44, 240, 1.3) for k in range(12)) + "</g>"
    s += rect(40, 74, 160, 122, "#fff", TI, 2.2) + rect(76, 74, 88, 9, "#c3c8cd", TI) + rect(76, 187, 88, 9, "#c3c8cd", TI) + rect(110, 83, 20, 38, "#c3c8cd", TI) + rect(104, 121, 32, 30, AZ, TI) + rect(110, 151, 20, 36, "#c3c8cd", TI) + fl(92, 112, 92, 86) + fl(148, 112, 148, 86) + fl(92, 158, 92, 184) + fl(148, 158, 148, 184)
    s += rect(318, 38, 22, 178, "#fff", TI, 2) + rect(321, 110, 16, 62, AZ, TI) + "".join(fl(319, y, 292, y) + fl(339, y, 366, y) for y in (120, 141, 162)) + ln(329, 38, 329, 110, 2.4, TI)
    s += t(120, 24, "Placa de carga", "middle", font_weight=700, font_size=16) + t(329, 24, "Dilatómetro", "middle", font_weight=700, font_size=16) + t(120, 250, "en una galería, con un gato", "middle", font_size=14) + t(329, 250, "dentro de un sondeo", "middle", font_size=14)
    svg("t7/fig-7-4-ensayos.svg", 460, 262, s, "Dos ensayos de deformabilidad en el terreno: placa de carga, con un gato que empuja el techo y la solera de una galería, y dilatómetro, una sonda que se expande dentro de un sondeo")

OCR = "#a8641f"
for c in ("t1", "t2", "t3", "t4", "t5", "t6", "t7"): (D / c).mkdir(exist_ok=True)
for f in (fig1, fig2, fig3, fig4, fig5, fig6, fig7, fig21, fig22, fig23, fig24, fig25, fig26, fig27, fig31, fig32, fig33, fig34, fig41, fig42, fig43, fig44, fig45, fig51, fig52, fig53, fig54, fig61, fig62, fig63, fig71, fig72, fig73, fig74): f()
