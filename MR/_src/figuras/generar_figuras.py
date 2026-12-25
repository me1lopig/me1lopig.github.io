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

(D / "t1").mkdir(exist_ok=True)
for f in (fig1, fig2, fig3, fig4, fig5, fig6, fig7): f()
