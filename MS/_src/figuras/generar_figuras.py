"""Dibuja las figuras estáticas en SVG (solo biblioteca estándar)."""
import math, random
from pathlib import Path
D = Path(__file__).parent
AZ, TI, AG, AR, TIE, RO = "#1f4e79", "#22303c", "#8fc3ea", "#e3edf5", "#c79a5b", "#8d949b"
BORDE = "#5f4522"

def svg(nombre, w, h, cuerpo, etiqueta):
    (D / nombre).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{etiqueta}" '
        f'font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="{TI}">'
        f'<defs><marker id="f" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        f'<path d="M0,0 L10,5 L0,10 z" fill="{TI}"/></marker></defs><rect width="{w}" height="{h}" fill="#fff"/>{cuerpo}</svg>', encoding="utf-8")

def t(x, y, s, a="start", **k):
    ex = "".join(f' {c.replace("_","-")}="{v}"' for c, v in k.items())
    return f'<text x="{x}" y="{y}" text-anchor="{a}"{ex}>{s}</text>'
def linea(x1, y1, x2, y2, c=TI, g=1.2, m=""):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{c}" stroke-width="{g}" {m}/>'
F = 'marker-end="url(#f)"'; FF = 'marker-start="url(#f)" marker-end="url(#f)"'
def sub(a, b): return f'{a}<tspan dy="4" font-size="10">{b}</tspan>'

def grano(cx, cy, r, rng, n=9, v=.13, achata=1):
    """Contorno irregular y suave (curvas de Bézier por los puntos medios)."""
    p = []
    f0 = rng.random() * 6.28
    for i in range(n):
        a = f0 + 2 * math.pi * i / n
        q = r * (1 + v * (rng.random() * 2 - 1))
        p.append((cx + q * math.cos(a), cy + q * achata * math.sin(a)))
    m = [((p[i][0] + p[(i+1) % n][0]) / 2, (p[i][1] + p[(i+1) % n][1]) / 2) for i in range(n)]
    d = f"M{m[-1][0]:.1f},{m[-1][1]:.1f}" + "".join(f"Q{p[i][0]:.1f},{p[i][1]:.1f} {m[i][0]:.1f},{m[i][1]:.1f}" for i in range(n)) + "z"
    return d

def empaqueta(w, h, radios, rng, intentos=1500, holgura=0):
    c = []
    for r in radios:
        for _ in range(intentos):
            x, y = rng.uniform(-r/3, w + r/3), rng.uniform(-r/3, h + r/3)
            if all(math.hypot(x-a, y-b) >= r + q + holgura for a, b, q in c):
                c.append((x, y, r)); break
    return c

# 1.1 Perfil de una ladera
def fig1():
    rng = random.Random(3)
    s = '<path d="M0,96 C90,84 150,92 210,130 C290,182 330,262 430,286 L700,300 L700,370 L0,370 z" fill="#c3c8cd"/>'
    s += '<path d="M0,66 C90,52 160,58 222,108 L210,130 C150,92 90,84 0,96 z" fill="#d9b27c" stroke="#8a6a3a"/>'
    s += '<path d="M222,108 C290,160 350,212 470,262 L430,286 C330,262 290,182 210,130 z" fill="#c08a55" stroke="#8a6a3a"/>'
    s += '<path d="M470,262 L700,258 L700,300 L430,286 z" fill="#ecd9a6" stroke="#8a6a3a"/>'
    s += '<path d="M575,260 Q612,284 650,259 z" fill="#8fc3ea" stroke="#2f7fb8"/>'
    for x, y, r in [(262,147,7),(292,172,8),(322,195,6),(340,216,9),(372,232,7),(402,247,8),(310,186,5),(430,260,7),(392,255,5),(355,228,4)]:
        s += f'<path d="{grano(x, y, r, rng, 6, .25)}" fill="#8f6a3f" stroke="{BORDE}" stroke-width=".7"/>'
    for k in range(3): s += linea(470 - 8*k, 270 + 8*k, 575 + 12*k if k == 0 else 700, 268 + 9*k if k else 268, "#b79a56", 1, 'stroke-dasharray="2 4"')
    for x in range(18, 190, 34): s += linea(x, 70 + (x-90)**2/900, x + 8, 88 + (x-90)**2/900, "#8a6a3a", 1)
    s += t(26, 30, "Residual (eluvial)", font_weight=600) + t(26, 47, "se forma in situ", font_size=12.5) 
    s += t(318, 112, "Coluvial", font_weight=600) + t(318, 129, "transporte por gravedad", font_size=12.5) + linea(345, 136, 330, 186, TI, 1.1, F)
    s += t(520, 205, "Aluvial", font_weight=600) + t(520, 222, "transporte por el agua, en capas", font_size=12.5)
    s += linea(540, 228, 535, 256, TI, 1.1, F)
    s += t(120, 250, "Roca madre", font_weight=600, fill="#4a5158") + t(620, 250, "río", "middle", fill="#1f5f90", font_size=12.5)
    svg("t1/fig-1-1-origen.svg", 730, 370, s, "Ladera con suelo residual arriba, coluvial en la pendiente y aluvial en el valle")

# 1.2 Escala de tamaños
def fig2():
    x = lambda d: 40 + (math.log10(d) + 4) / 7 * 660
    s = ""
    lim = [(1e-4, .002, "Arcilla", "#a9745b"), (.002, .06, "Limo", "#c79a5b"), (.06, 2, "Arena", "#ecd08a"), (2, 60, "Grava", "#b9c4cd"), (60, 1000, "Bolos y bloques", "#8d9aa6")]
    for a, b, n, c in lim:
        s += f'<rect x="{x(a):.1f}" y="50" width="{x(b)-x(a):.1f}" height="46" fill="{c}" stroke="#fff"/>' + t(f"{(x(a)+x(b))/2:.1f}", 78, n, "middle", font_weight=600)
    for d, e in [(.006, "fino | medio"), (.02, ""), (.2, ""), (.6, ""), (6, ""), (20, "")]:
        s += linea(f"{x(d):.1f}", 84, f"{x(d):.1f}", 96, "#fff", 2)
    for d, e in [(.002, "0,002"), (.006, "0,006"), (.02, "0,02"), (.06, "0,06"), (.2, "0,2"), (.6, "0,6"), (2, "2"), (6, "6"), (20, "20"), (60, "60"), (200, "200")]:
        g = d in (.002, .06, 2, 60)
        s += linea(f"{x(d):.1f}", 96, f"{x(d):.1f}", 103, TI, 1) + t(f"{x(d):.1f}", 119, e, "middle", font_size=12.5, font_weight=700 if g else 400)
    s += t(700, 138, "tamaño (mm, escala logarítmica)", "end", font_size=12.5)
    xm = x(.06)
    s += linea(44, 34, f"{xm-5:.1f}", 34, AZ, 1.3, FF) + t(f"{(44+xm)/2:.1f}", 26, "suelos finos", "middle", fill=AZ)
    s += linea(f"{xm+5:.1f}", 34, 696, 34, AZ, 1.3, FF) + t(f"{(700+xm)/2:.1f}", 26, "suelos gruesos", "middle", fill=AZ)
    svg("t1/fig-1-2-tamanos.svg", 740, 150, s, "Escala logarítmica de tamaños de partícula, de la arcilla a los bloques")

# 1.3 Estructura y porosidad
def fig3():
    W, H = 210, 120
    def marco(i, dentro, letra, l1, l2):
        ox, oy = 12 + (i % 3) * (W + 18), 10 + (i // 3) * (H + 58)
        return (f'<clipPath id="c{i}"><rect width="{W}" height="{H}"/></clipPath><g transform="translate({ox},{oy})"><g clip-path="url(#c{i})">{dentro}</g>'
                f'<rect width="{W}" height="{H}" fill="none" stroke="{TI}" stroke-width="1.4"/>' + t(0, H + 18, f"<tspan font-weight=\"700\">({letra})</tspan> {l1}", font_size=13) + t(0, H + 34, l2, font_size=12, fill="#51606e") + "</g>")
    hexa = []
    r = 17.5
    for j in range(-1, 6):
        for k in range(-1, 8):
            hexa.append((k * 2 * r + (j % 2) * r, j * r * 1.80 + 4, r))
    def granos(c, sem, fill, extra="", v=.08):
        rng = random.Random(sem)
        return "".join(f'<path d="{grano(x, y, q*1.03, rng, 10, v)}" fill="{fill}" stroke="{BORDE}" stroke-width="1" {extra}/>' for x, y, q in c)
    fondo = f'<rect width="{W}" height="{H}" fill="#fff"/>'
    s = marco(0, fondo + granos(hexa, 1, "#d9b27c"), "a", "Granos de tamaño similar", "porosidad alta")
    rng = random.Random(8)
    gr = empaqueta(W, H, [23]*6 + [15]*9 + [9]*25 + [5]*90 + [2.8]*260, rng, 900)
    s += marco(1, fondo + granos(gr, 2, "#d9b27c"), "b", "Mezcla de tamaños", "los finos llenan los huecos: baja")
    puntos = '<pattern id="pt" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#d9b27c"/><circle cx="3" cy="3" r="1.5" fill="#fff"/></pattern>'
    s += marco(2, puntos + fondo + granos(hexa, 1, "url(#pt)"), "c", "Granos a su vez porosos", "porosidad muy alta")
    s += marco(3, f'<rect width="{W}" height="{H}" fill="#fff"/>' + granos(hexa, 1, "#9aa3ab", 'style="stroke:#9aa3ab;stroke-width:9"') + granos(hexa, 1, "#d9b27c"), "d", "Huecos con cemento mineral", "porosidad reducida")
    roca = f'<rect width="{W}" height="{H}" fill="#c3c8cd"/>'
    dis = "".join(f'<path d="{p}" fill="none" stroke="#fff" stroke-width="{g}" stroke-linecap="round" stroke-linejoin="round"/>' for p, g in
        [("M0,38 C50,30 70,46 110,38 S180,30 210,42", 9), ("M0,88 C60,96 100,78 140,90 S190,84 210,90", 12), ("M55,0 C62,20 50,30 58,40 C70,62 52,74 60,90 L58,120", 8), ("M150,0 C140,16 156,28 148,40 C138,62 158,70 150,90 L156,120", 10)])
    s += marco(4, roca + dis, "e", "Roca: huecos por disolución", "muy variable")
    fr = "".join(linea(a, b, c, d, "#fff", g) for a, b, c, d, g in [(0,30,210,70,3),(0,80,210,118,3),(20,0,70,120,3),(95,0,150,120,4),(165,0,210,96,3),(30,120,140,0,2.5),(110,120,210,10,2.5)])
    s += marco(5, roca + fr, "f", "Roca: huecos por fracturación", "porosidad baja")
    svg("t1/fig-1-3-estructura.svg", 692, 356, s, "Seis tipos de estructura y su porosidad")

# 1.4 Estructura de las arcillas
def fig4():
    s = ""
    rng = random.Random(21)
    def placa(x, y, a, l=46):
        return f'<rect x="{-l/2}" y="-3" width="{l}" height="6" rx="2" fill="#b98a62" stroke="{BORDE}" transform="translate({x:.1f},{y:.1f}) rotate({a:.1f})"/>'
    # floculada: zigzag borde con cara
    s += f'<clipPath id="k1"><rect x="20" y="10" width="290" height="150"/></clipPath><g clip-path="url(#k1)">'
    for j in range(5):
        for i in range(9):
            a = 58 if (i + j) % 2 else -52
            s += placa(22 + i * 36 + rng.uniform(-3, 3), 18 + j * 37 + rng.uniform(-3, 3), a + rng.uniform(-14, 14), 44)
    s += "</g>" + f'<rect x="20" y="10" width="290" height="150" fill="none" stroke="{TI}" stroke-width="1.4"/>'
    s += '<clipPath id="k2"><rect x="350" y="10" width="290" height="150"/></clipPath><g clip-path="url(#k2)">'
    for j in range(12):
        for i in range(7):
            s += placa(345 + i * 52 + (j % 2) * 26 + rng.uniform(-4, 4), 17 + j * 12.5, rng.uniform(-5, 5), 45)
    s += "</g>" + f'<rect x="350" y="10" width="290" height="150" fill="none" stroke="{TI}" stroke-width="1.4"/>'
    s += t(165, 180, "Floculada", "middle", font_weight=600) + t(165, 197, "contactos borde con cara, muchos huecos", "middle", font_size=12.5)
    s += t(495, 180, "Dispersa", "middle", font_weight=600) + t(495, 197, "partículas casi paralelas", "middle", font_size=12.5)
    svg("t1/fig-1-4-arcillas.svg", 660, 206, s, "Estructura floculada y dispersa de una arcilla")

# 1.5 El agua en el suelo
def fig5():
    s = '<rect x="20" y="50" width="220" height="80" fill="#f0dfb8"/><rect x="20" y="130" width="220" height="60" fill="#cfe3ef"/><rect x="20" y="190" width="220" height="130" fill="#8fc3ea"/>'
    s += f'<rect x="20" y="50" width="220" height="270" fill="none" stroke="{TI}" stroke-width="1.3"/>'
    s += linea(20, 190, 240, 190, "#1f5f90", 2)
    for x in (60, 100, 140, 180, 215): s += linea(x, 22, x, 46, "#2f7fb8", 1.5, F)
    s += t(26, 18, "infiltración", font_size=12.5)
    s += t(130, 96, "zona no saturada", "middle") + t(130, 165, "franja capilar", "middle") + t(130, 260, "zona saturada", "middle", font_weight=600) + t(28, 206, "nivel freático", font_size=12.5, fill="#12405f")
    pos = [(-27,-14),(0,-21),(27,-12),(-14,11),(15,12),(-38,15),(40,17),(0,38)]
    def grupo(cx, cy, modo, i):
        rng = random.Random(5)
        ds = [grano(cx + x, cy + y, 15.5, rng, 9, .1) for x, y in pos]
        o = ""
        if modo == "sat": o += f'<path d="M{cx-55},{cy-28} h112 v80 h-112 z" fill="#8fc3ea"/>'
        if modo == "cap":
            for x, y in [(-13,-13),(13,-13),(0,-3),(-26,2),(28,3),(0,18),(-10,26),(10,26)]: o += f'<circle cx="{cx+x}" cy="{cy+y}" r="7.5" fill="#2f86c4"/>'
        for d in ds: o += f'<path d="{d}" fill="#c79a5b" stroke="{"#2f86c4" if modo != "sat" else BORDE}" stroke-width="{2.6 if modo == "ads" else 1.3}"/>'
        return o
    for i, (cy, m, a, b) in enumerate([(78, "ads", "Agua adsorbida e higroscópica", "película fija a la superficie de los granos"), (172, "cap", "Agua capilar", "meniscos en los contactos, en tracción"), (268, "sat", "Agua freática o libre", "llena todos los huecos y puede circular")]):
        s += linea(210, [78, 160, 250][i], 288, cy + 2, "#51606e", 1.1, F) + grupo(350, cy, m, i)
        s += t(425, cy, a, font_weight=600) + t(425, cy + 18, b, font_size=12.5)
    svg("t1/fig-1-5-agua.svg", 720, 335, s, "Tipos de agua en el suelo según la profundidad")

# 1.6 Fases
def fig6():
    rng = random.Random(12)
    s = '<clipPath id="q"><rect x="20" y="40" width="190" height="220"/></clipPath><g clip-path="url(#q)"><rect x="20" y="40" width="190" height="220" fill="#8fc3ea"/>'
    for x, y, r in [(50,75,10),(120,62,9),(175,120,11),(92,150,9),(150,205,9),(60,215,8),(187,188,7)]: s += f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="#5c86a5"/>'
    c = empaqueta(190, 220, [30]*5 + [20]*8 + [12]*18 + [7]*20, random.Random(4), 900, 3)
    for x, y, r in c: s += f'<path d="{grano(20+x, 40+y, r, rng, 9, .12)}" fill="#c79a5b" stroke="{BORDE}"/>'
    s += f'</g><rect x="20" y="40" width="190" height="220" fill="none" stroke="{TI}" stroke-width="1.4"/>'
    s += t(115, 283, "Suelo real", "middle", font_weight=600) + linea(225, 150, 285, 150, TI, 1.6, F)
    X, B = 415, 130
    for y, h, c, n in [(40, 40, "#fff", "Aire"), (80, 65, "#8fc3ea", "Agua"), (145, 115, "#c79a5b", "Sólidos")]:
        s += f'<rect x="{X}" y="{y}" width="{B}" height="{h}" fill="{c}" stroke="{TI}" stroke-width="1.3"/>' + t(X + B/2, y + h/2 + 5, n, "middle", font_weight=600)
    s += t(X + B/2, 283, "Modelo de fases", "middle", font_weight=600) + t(350, 24, "Volúmenes", "middle", fill=AZ, font_weight=600) + t(612, 24, "Pesos", "middle", fill=AZ, font_weight=600)
    def cota(x, a, b, n, lado): return linea(x, a+1, x, b-1, TI, 1.1, FF) + t(x - 6 if lado < 0 else x + 7, (a+b)/2 + 4, n, "end" if lado < 0 else "start")
    for a, b, n in [(40, 80, sub("V", "a")), (80, 145, sub("V", "w")), (145, 260, sub("V", "s"))]: s += cota(402, a, b, n, -1)
    s += cota(362, 40, 145, sub("V", "v"), -1) + cota(322, 40, 260, "V", -1)
    s += t(567, 64, sub("W", "a") + '<tspan dy="-4"> ≈ 0</tspan>') + cota(558, 80, 145, sub("W", "w"), 1) + cota(558, 145, 260, sub("W", "s"), 1) + cota(612, 80, 260, "W", 1)
    for y in (40, 80, 145, 260): s += linea(316, y, X, y, "#9aa8b5", .8) + linea(X + B, y, 620, y, "#9aa8b5", .8)
    svg("t1/fig-1-6-fases.svg", 660, 296, s, "Suelo real y modelo de tres fases con volúmenes y pesos")

# 1.8 Arena y nuclear
def fig8():
    s = '<path d="M10,190 H330 V290 H10 z" fill="#d9b27c"/><path d="M128,190 C132,235 140,262 170,264 C200,262 210,235 212,190 z" fill="#f7ecc8" stroke="#8a6a3a"/>'
    s += f'<rect x="85" y="183" width="43" height="7" fill="{RO}"/><rect x="212" y="183" width="43" height="7" fill="{RO}"/>'
    s += f'<path d="M128,190 V183 L162,130 V118 H178 V130 L212,183 V190 z" fill="#f7ecc8" stroke="{TI}" stroke-width="1.4"/><rect x="158" y="106" width="24" height="12" fill="{RO}" stroke="{TI}"/>'
    s += f'<path d="M158,106 C130,100 130,92 130,82 V36 Q130,26 140,26 H200 Q210,26 210,36 V82 C210,92 210,100 182,106 z" fill="#eef5fa" stroke="{TI}" stroke-width="1.4"/><path d="M158,105 C132,99 131,92 131,82 V66 H209 V82 C209,92 208,99 182,105 z" fill="#f7ecc8"/>'
    s += t(222, 60, "frasco con arena", font_size=12.5) + t(222, 75, "calibrada", font_size=12.5) + t(192, 115, "válvula", font_size=12.5) + t(215, 155, "cono", font_size=12.5) + t(20, 178, "placa base", font_size=12.5) + linea(62, 182, 88, 186, TI, 1) + t(170, 226, "hueco", "middle", font_size=12.5) + t(170, 241, "lleno", "middle", font_size=12.5)
    s += t(170, 312, "Método de la arena", "middle", font_weight=600)
    o = 370
    s += f'<rect x="{o}" y="190" width="330" height="100" fill="#d9b27c"/><rect x="{o+70}" y="140" width="180" height="48" rx="6" fill="#f2c94c" stroke="{TI}" stroke-width="1.4"/><rect x="{o+130}" y="148" width="70" height="20" rx="3" fill="#33424f"/>'
    s += f'<rect x="{o+92}" y="60" width="8" height="204" fill="{RO}" stroke="{TI}"/><circle cx="{o+96}" cy="260" r="7" fill="#c0392b"/>'
    for x in (200, 214, 228): s += linea(o+103, 257, o+x, 192, "#c0392b", 1.2, 'stroke-dasharray="5 3"')
    s += f'<rect x="{o+194}" y="180" width="42" height="9" fill="#1f4e79"/>'
    s += t(o+110, 280, "fuente gamma (Cs-137)", font_size=12.5) + t(o+258, 178, "detectores", font_size=12.5) + linea(o+256, 180, o+240, 184, TI, 1) + t(o+108, 80, "varilla", font_size=12.5)
    s += t(o+225, 250, "fotones", font_size=12.5, fill="#a02c20") + t(o+165, 312, "Método nuclear (transmisión directa)", "middle", font_weight=600)
    svg("t1/fig-1-8-densidad-in-situ.svg", 710, 322, s, "Esquemas del método de la arena y del método nuclear")


# ---------------- Tema 2 ----------------
def pol(p, c=TI, g=2, extra=""): return f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="none" stroke="{c}" stroke-width="{g}" {extra}/>'

def fig21():
    s = ""; rng = random.Random(2)
    for i, (n, r) in enumerate([("20 mm", 9), ("5 mm", 6.5), ("2 mm", 4.6), ("0,4 mm", 3.2), ("0,08 mm", 2.1)]):
        y = 24 + i * 44
        s += f'<path d="M60,{y} V{y+32} H220 V{y}" fill="#f3f6f9" stroke="{TI}" stroke-width="1.4"/>' + linea(60, y+32, 220, y+32, TI, 2.4, f'stroke-dasharray="{max(2, 9-2*i)} 3"')
        x = 72
        while x < 212:
            s += f'<path d="{grano(x, y+31-r, r, rng, 7, .15)}" fill="#c79a5b" stroke="{BORDE}" stroke-width=".8"/>'; x += 2*r + rng.uniform(1, 5)
        s += t(230, y+24, n, font_size=12.5)
    s += f'<path d="M60,244 V270 H220 V244" fill="#f3f6f9" stroke="{TI}" stroke-width="1.4"/><path d="M62,268 Q140,252 218,268 z" fill="#a9745b"/>' + t(230, 264, "bandeja", font_size=12.5)
    s += t(150, 300, "Tamizado: partículas gruesas", "middle", font_weight=600)
    s += f'<rect x="400" y="40" width="80" height="230" fill="#dcecf6"/><path d="M400,24 V270 H480 V24" fill="none" stroke="{TI}" stroke-width="1.6"/>'
    for _ in range(150):
        y = 262 - 210 * rng.random() ** 1.9
        s += f'<circle cx="{rng.uniform(405,475):.1f}" cy="{y:.1f}" r="{1 + 1.7*(y-40)/230:.1f}" fill="#a9745b"/>'
    s += f'<rect x="437" y="10" width="6" height="90" fill="#fff" stroke="{TI}"/><path d="M440,96 c-13,8 -14,34 -6,46 l3,14 h6 l3,-14 c8,-12 7,-38 -6,-46 z" fill="#eef5fa" stroke="{TI}" stroke-width="1.3"/>'
    s += linea(500, 41, 500, 122, TI, 1.1, FF) + t(508, 86, "L") + linea(480, 40, 506, 40, "#9aa8b5", .8) + linea(452, 123, 506, 123, "#9aa8b5", .8)
    s += t(530, 70, "densímetro", font_size=12.5) + linea(527, 66, 447, 60, "#51606e", 1) + t(530, 222, "las partículas", font_size=12.5) + t(530, 238, "grandes caen antes", font_size=12.5)
    s += t(470, 300, "Sedimentación: partículas finas", "middle", font_weight=600)
    svg("t2/fig-2-1-ensayos.svg", 660, 312, s, "Tamizado con tamices de malla decreciente y sedimentación con densímetro")

def fig22():
    X = lambda d: 70 + (math.log10(d) + 3) / 5 * 520
    Y = lambda p: 250 - 2.1 * p
    s = ""
    for k in range(-3, 3):
        for m in range(1, 10):
            d = m * 10 ** k
            if d <= 100: s += linea(f"{X(d):.1f}", 40, f"{X(d):.1f}", 250, "#dfe6ec" if m > 1 else "#b9c6d2", .8 if m > 1 else 1)
        s += t(f"{X(10**k):.1f}", 267, {-3: "0,001", -2: "0,01", -1: "0,1", 0: "1", 1: "10", 2: "100"}[k], "middle", font_size=12.5)
    for p in range(0, 101, 20): s += linea(70, Y(p), 590, Y(p), "#dfe6ec", .8) + t(62, Y(p) + 4, p, "end", font_size=12.5)
    s += f'<rect x="70" y="40" width="520" height="210" fill="none" stroke="{TI}"/>'
    f = lambda x: 1 / (1 + math.exp(-x))
    L = [10 ** (-3 + i * .02) for i in range(251)]
    for g, c in [(lambda d: 100*f(13*(math.log10(d)+.45)), "#c0392b"), (lambda d: 100*f(2.3*(math.log10(d)-.1)), AZ), (lambda d: 42*f(9*(math.log10(d)+.9)) + 58*f(9*(math.log10(d)-1)), "#2c7a4b")]:
        s += pol([(X(d), Y(g(d))) for d in L], c, 2.5)
    s += t(188, 82, "uniforme", fill="#c0392b", font_weight=600) + linea(250, 80, 336, 84, "#c0392b", 1) + t(92, 186, "bien graduada", fill=AZ, font_weight=600) + linea(188, 188, 252, 226, AZ, 1) + t(424, 190, "discontinua", fill="#2c7a4b", font_weight=600) + linea(436, 176, 424, 164, "#2c7a4b", 1)
    s += t(330, 290, "Tamaño de las partículas (mm)", "middle") + t(0, 0, "% que pasa en peso", "middle", transform="translate(24,145) rotate(-90)")
    for a, b, n in [(.001, .002, ""), (.002, .06, "limo"), (.06, 2, "arena"), (2, 60, "grava")]:
        s += f'<rect x="{X(a):.1f}" y="18" width="{X(b)-X(a):.1f}" height="18" fill="{ {"": "#a9745b", "limo": "#c79a5b", "arena": "#ecd08a", "grava": "#b9c4cd"}[n]}"/>' + t(f"{(X(a)+X(b))/2:.1f}", 31, n, "middle", font_size=12)
    svg("t2/fig-2-2-curvas.svg", 610, 300, s, "Curvas granulométricas uniforme, bien graduada y discontinua")

def fig23():
    s = ""
    xs = [70, 200, 330, 500, 640]; n = ["sólido", "semisólido", "plástico", "líquido"]; c = ["#e9dcc9", "#dcc19a", "#c9a06a", "#a7c8de"]
    for i in range(4): s += f'<rect x="{xs[i]}" y="30" width="{xs[i+1]-xs[i]}" height="210" fill="{c[i]}" opacity=".55"/>' + t((xs[i]+xs[i+1])/2, 52, n[i], "middle", font_weight=600)
    s += linea(70, 240, 655, 240, TI, 1.6, F) + linea(70, 240, 70, 20, TI, 1.6, F)
    s += pol([(70, 190), (200, 190), (640, 78)], AZ, 3)
    for x, y, a in [(200, 190, "LR"), (330, 157, "LP"), (500, 114, "LL")]:
        s += linea(x, y, x, 240, AZ, 1.2, 'stroke-dasharray="4 3"') + f'<circle cx="{x}" cy="{y}" r="5" fill="{AZ}"/>' + t(x, 258, a, "middle", font_weight=700, fill=AZ)
    s += linea(332, 222, 498, 222, "#c0392b", 1.4, FF) + t(415, 215, "IP = LL − LP", "middle", fill="#c0392b", font_weight=600)
    s += t(648, 258, "humedad", "end") + t(0, 0, "volumen", "middle", transform="translate(54,130) rotate(-90)")
    svg("t2/fig-2-3-consistencia.svg", 670, 268, s, "Estados de consistencia y límites de retracción, plástico y líquido")

def fig24():
    s = f'<path d="M50,70 A85,85 0 0 0 220,70 z" fill="#d8a93f" stroke="{TI}" stroke-width="1.5"/><path d="M66,70 A70,58 0 0 0 128,127 L131,104 Q133,78 124,70 z" fill="#a9745b"/><path d="M204,70 A70,58 0 0 1 142,127 L139,104 Q137,78 146,70 z" fill="#a9745b"/>'
    s += f'<rect x="60" y="185" width="150" height="26" fill="#51606e"/>' + linea(235, 155, 235, 185, TI, 1.2, FF) + t(242, 174, "10 mm", font_size=12.5) + t(135, 50, "ranura", "middle", font_size=12.5) + linea(135, 54, 135, 92, TI, 1, F)
    s += t(135, 238, "Límite líquido", "middle", font_weight=600) + t(135, 256, "la ranura se cierra con 25 golpes", "middle", font_size=12.5)
    s += f'<rect x="380" y="150" width="250" height="10" fill="#cfe3ef" stroke="{TI}"/>'
    for x, w in [(398, 60), (466, 34), (508, 22), (538, 50), (595, 26)]: s += f'<rect x="{x}" y="138" width="{w}" height="12" rx="5" fill="#a9745b" stroke="{BORDE}"/>'
    s += linea(356, 138, 368, 138, TI, 1) + linea(356, 150, 368, 150, TI, 1) + linea(362, 112, 362, 137, TI, 1.1, F) + linea(362, 176, 362, 151, TI, 1.1, F) + t(352, 148, "3 mm", "end", font_size=12.5)
    s += t(505, 120, "el cilindro empieza a agrietarse", "middle", font_size=12.5) + t(505, 238, "Límite plástico", "middle", font_weight=600) + t(505, 256, "rodillos de suelo sobre una placa lisa", "middle", font_size=12.5)
    svg("t2/fig-2-4-limites.svg", 660, 268, s, "Cuchara de Casagrande y ensayo de límite plástico")

def fig25():
    X = lambda l: 60 + 5.6 * l; Y = lambda i: 330 - 4.6 * i
    A = lambda l: .73 * (l - 20); s = ""
    ll4, ll7 = 20 + 4/.73, 20 + 7/.73
    P = lambda p, c: f'<polygon points="{" ".join(f"{X(a):.1f},{Y(b):.1f}" for a, b in p)}" fill="{c}"/>'
    s += P([(8+7/.9, 7), (ll7, 7), (50, A(50)), (50, .9*42), ], "#f3d9b5") + P([(50, A(50)), (100, A(100)), (100, 65), (8+65/.9, 65), (50, .9*42)], "#e9b98f")
    s += P([(0, 0), (50, 0), (50, A(50)), (ll4, 4), (0, 4)], "#e6eef4") + P([(50, 0), (100, 0), (100, A(100)), (50, A(50))], "#c6d9e8") + P([(8+4/.9, 4), (ll4, 4), (ll7, 7), (8+7/.9, 7)], "#9fb9a4")
    for v in range(0, 101, 10): s += linea(X(v), 330, X(v), 335, TI, 1) + t(X(v), 350, v, "middle", font_size=12.5)
    for v in range(0, 61, 10): s += linea(55, Y(v), 60, Y(v), TI, 1) + t(50, Y(v)+4, v, "end", font_size=12.5)
    s += f'<path d="M60,{Y(65)} V330 H620" fill="none" stroke="{TI}" stroke-width="1.4"/>'
    s += linea(X(20), Y(0), X(ll4), Y(4), AZ, 1.4, 'stroke-dasharray="4 3"') + linea(X(ll4), Y(4), X(100), Y(A(100)), AZ, 2.6) + linea(X(16), Y(7.2), X(8+65/.9), Y(65), "#8d949b", 1.4, 'stroke-dasharray="6 4"') + linea(X(50), Y(0), X(50), Y(37.8), TI, 1.2)
    s += t(X(84), Y(50), "línea A", "middle", fill=AZ, font_weight=600, transform=f"rotate(-31 {X(84)} {Y(50)})") + t(X(62), Y(52), "línea U", "middle", fill="#66717b", transform=f"rotate(-36.5 {X(62)} {Y(52)})")
    for l, i, n in [(38, 20, "CL"), (68, 43, "CH"), (38, 6, "ML"), (72, 20, "MH")]: s += t(X(l), Y(i), n, "middle", font_size=19, font_weight=700)
    s += t(X(9), Y(13), "CL-ML", "middle", font_size=13, font_weight=700) + linea(X(13), Y(11.5), X(20), Y(6), TI, 1, F)
    s += t(340, 370, "Límite líquido, LL", "middle") + t(0, 0, "Índice de plasticidad, IP", "middle", transform=f"translate(18,{Y(32)}) rotate(-90)")
    svg("t2/fig-2-5-casagrande.svg", 640, 380, s, "Carta de plasticidad de Casagrande con las líneas A y U y los grupos CL, CH, ML, MH y CL-ML")

# ---------------- Tema 5 ----------------
def fig51():
    s = f'<rect x="112" y="66" width="180" height="50" fill="#c79a5b"/><rect x="90" y="118" width="180" height="50" fill="#b5874a"/>'
    s += f'<path d="M84,54 H112 V116 H84 z M292,54 H320 V116 H292 z" fill="{RO}" stroke="{TI}"/><path d="M62,118 H90 V182 H62 z M270,118 H298 V182 H270 z" fill="#6f7982" stroke="{TI}"/><rect x="62" y="168" width="236" height="14" fill="#6f7982" stroke="{TI}"/><rect x="112" y="52" width="180" height="14" fill="{RO}" stroke="{TI}"/>'
    s += linea(202, 12, 202, 50, TI, 2, F) + t(212, 28, "N") + linea(323, 88, 372, 88, TI, 2, F) + t(380, 93, "T")
    s += linea(60, 150, 14, 150, TI, 2, F) + t(14, 140, "T") + linea(90, 117, 292, 117, "#c0392b", 2, 'stroke-dasharray="7 4"') + t(190, 206, "plano de rotura impuesto", "middle", fill="#a02c20", font_size=12.5)
    s += t(190, 226, "σ = N/A,  τ = T/A", "middle", font_weight=600)
    ox = 450
    s += linea(ox, 180, ox+250, 180, TI, 1.5, F) + linea(ox, 180, ox, 20, TI, 1.5, F) + t(ox+248, 197, "desplazamiento", "end", font_size=12.5) + t(ox+8, 28, "τ")
    f1 = [(ox + 2.2*i, 180 - (120*(1-math.exp(-i/9)) - 45*(1/(1+math.exp(-(i-38)/7)) - 1/(1+math.exp(38/7))))) for i in range(106)]
    f2 = [(ox + 2.2*i, 180 - 74*(1-math.exp(-i/20))) for i in range(106)]
    s += pol(f1, "#c0392b", 2.6) + pol(f2, AZ, 2.6) + t(ox+72, 60, "denso o sobreconsolidado", fill="#a02c20", font_size=12.5) + t(ox+92, 140, "suelto o normalmente", fill=AZ, font_size=12.5) + t(ox+92, 155, "consolidado", fill=AZ, font_size=12.5)
    s += t(ox+26, 52, "pico", font_size=12.5, font_weight=600)
    s += t(ox+125, 226, "Curvas tensión-desplazamiento", "middle", font_weight=600)
    svg("t5/fig-5-1-corte-directo.svg", 715, 238, s, "Caja de corte directo y curvas con y sin pico")

def fig52():
    s = f'<rect x="60" y="50" width="180" height="190" rx="8" fill="#dcecf6" stroke="{TI}" stroke-width="1.6"/><rect x="40" y="240" width="220" height="20" fill="{RO}" stroke="{TI}"/><rect x="50" y="36" width="200" height="14" fill="{RO}" stroke="{TI}"/>'
    s += f'<rect x="122" y="104" width="56" height="112" fill="#c79a5b" stroke="#c0392b" stroke-width="2.4"/><rect x="118" y="94" width="64" height="10" fill="#6f7982"/><rect x="118" y="216" width="64" height="10" fill="#b9c4cd" stroke="{TI}"/><rect x="112" y="226" width="76" height="14" fill="#6f7982"/><rect x="146" y="14" width="8" height="80" fill="#6f7982"/>'
    for y in (124, 160, 196): s += linea(82, y, 118, y, AZ, 1.4, F) + linea(218, y, 182, y, AZ, 1.4, F)
    s += linea(150, 2, 150, 14, TI, 2, F) + t(162, 18, "σ₁ − σ₃") + t(72, 84, "agua a σ₃", fill=AZ) + f'<path d="M150,238 V282 H290" fill="none" stroke="{TI}" stroke-width="2"/><circle cx="222" cy="282" r="7" fill="#fff" stroke="{TI}" stroke-width="1.6"/>' + t(222, 305, "válvula de drenaje", "middle", font_size=12.5) + t(296, 286, "medida de u o de volumen", font_size=12.5)
    s += t(262, 110, "probeta con", font_size=12.5) + t(262, 125, "membrana", font_size=12.5) + linea(259, 116, 182, 130, "#51606e", 1)
    for i, (n, a, b, c) in enumerate([("UU", "cerrada", "cerrada", "cᵤ"), ("CU", "abierta", "cerrada", "c′, φ′ (midiendo u) y cᵤ"), ("CD", "abierta", "abierta", "c′, φ′")]):
        y = 92 + 48*i
        s += f'<rect x="400" y="{y-24}" width="300" height="40" fill="{"#f3f7fa" if i % 2 == 0 else "#fff"}"/>' + t(412, y, n, font_weight=700, fill=AZ) + t(450, y, a, font_size=12.5) + t(520, y, b, font_size=12.5) + t(588, y, c, font_size=12)
    s += t(450, 50, "válvula al", font_size=12, fill="#51606e") + t(450, 63, "consolidar", font_size=12, fill="#51606e") + t(520, 50, "válvula al", font_size=12, fill="#51606e") + t(520, 63, "romper", font_size=12, fill="#51606e") + t(588, 63, "se obtiene", font_size=12, fill="#51606e")
    svg("t5/fig-5-2-triaxial.svg", 750, 316, s, "Célula triaxial y tabla de los ensayos UU, CU y CD")

def fig53():
    s = ""
    def ejes(o, n): return linea(o, 170, o+215, 170, TI, 1.4, F) + linea(o, 170, o, 20, TI, 1.4, F) + t(o+212, 187, "σ", "end") + t(o-12, 28, "τ") + t(o+105, 206, n, "middle", font_weight=600)
    def semi(a, b, c, d=""): r = (b-a)/2; return f'<path d="M{a:.1f},170 A{r:.1f},{r:.1f} 0 0 1 {b:.1f},170" fill="none" stroke="{c}" stroke-width="2" {d}/>'
    o = 24; s += ejes(o, "UU en suelo saturado")
    for a in (14, 58, 102): s += semi(o+a, o+a+84, AZ)
    s += linea(o, 128, o+206, 128, "#c0392b", 2) + t(o+6, 120, "cᵤ, φᵤ = 0", fill="#a02c20", font_size=12.5)
    fi = math.radians(26); K = (1+math.sin(fi))/(1-math.sin(fi))
    o = 276; s += ejes(o, "CU con medida de u")
    for s3, u in [(22, 17), (44, 34)]: s += semi(o+s3, o+s3*K, "#c0392b") + semi(o+s3+u, o+s3*K+u, AZ, 'stroke-dasharray="5 4"')
    s += linea(o, 170, o+200, 170-200*math.tan(fi), "#c0392b", 1.8) + t(o+96, 62, "efectivas", fill="#a02c20", font_size=12.5) + t(o+158, 130, "totales", fill=AZ, font_size=12.5) + linea(o+110, 67, o+92, 116, "#a02c20", 1) 
    o = 528; s += ejes(o, "CD")
    for s3 in (16, 38, 66): s += semi(o+s3, o+s3*K, "#c0392b")
    s += linea(o, 170, o+200, 170-200*math.tan(fi), "#c0392b", 1.8) + t(o+60, 70, "envolvente efectiva", fill="#a02c20", font_size=12.5)
    svg("t5/fig-5-3-envolventes.svg", 760, 216, s, "Círculos de Mohr en rotura en los ensayos UU, CU y CD")

def fig54():
    s = ""; R = "#c0392b"; cota = lambda x, y, a: t(x, y, a, "middle", font_size=12.5)
    # activo: el muro se aleja (izquierda); cuña a 45+φ/2
    s += f'<rect x="80" y="50" width="160" height="130" fill="#f1e6d4"/><polygon points="80,50 155,50 80,180" fill="{TIE}" opacity=".75"/>' + linea(80, 180, 155, 50, R, 2, 'stroke-dasharray="6 4"')
    s += f'<polygon points="54,50 72,50 80,180 62,180" fill="{RO}" stroke="{TI}"/>' + linea(80, 50, 80, 180, TI, 1, 'stroke-dasharray="3 3"') + linea(52, 36, 18, 36, TI, 2, F) + linea(20, 180, 240, 180) + linea(80, 50, 240, 50)
    s += f'<path d="M108,180 A28,28 0 0 0 94,155.8" fill="none" stroke="{TI}"/>' + t(112, 170, "45° + φ′/2", font_size=12.5) + cota(130, 206, "el muro se separa") + t(130, 228, "Activo", "middle", font_weight=600, fill=AZ)
    # pasivo: el muro empuja; cuña a 45−φ/2
    s += f'<rect x="310" y="50" width="250" height="130" fill="#f1e6d4"/><polygon points="310,50 535,50 310,180" fill="{TIE}" opacity=".75"/>' + linea(310, 180, 535, 50, R, 2, 'stroke-dasharray="6 4"')
    s += f'<polygon points="300,50 318,50 310,180 292,180" fill="{RO}" stroke="{TI}"/>' + linea(282, 36, 318, 36, TI, 2, F) + linea(270, 180, 560, 180) + linea(318, 50, 560, 50)
    s += f'<path d="M360,180 A50,50 0 0 0 353.3,155" fill="none" stroke="{TI}"/>' + t(366, 172, "45° − φ′/2", font_size=12.5) + cota(425, 206, "el muro empuja al terreno") + t(425, 228, "Pasivo", "middle", font_weight=600, fill=R)
    # empuje frente a movimiento
    o = 660; K = lambda x: 160 - (10 + 26 * math.exp(x / 6)) if x < 0 else 160 - (36 + 84 * (1 - math.exp(-x / 34)))
    s += linea(590, 180, 800, 180, TI, 1.4, F) + linea(o, 180, o, 20, TI, 1.4, F) + pol([(o + x, K(x) + 4) for x in range(-60, 126)], AZ, 2.8)
    s += f'<circle cx="{o}" cy="128" r="4.5" fill="{TI}"/>' + t(o + 10, 136, "reposo", font_size=12.5) + t(594, 144, "activo", font_size=12.5, fill=AZ, font_weight=600) + t(792, 40, "pasivo", "end", font_size=12.5, fill=R, font_weight=600) + t(o + 8, 28, "empuje", font_size=12.5)
    s += cota(622, 196, "se separa") + cota(735, 196, "empuja") + t(695, 228, "Movimiento del muro", "middle", font_weight=600)
    svg("t5/fig-5-4-empujes.svg", 810, 240, s, "Cuñas activa y pasiva detrás de un muro y curva del empuje según el movimiento")

for f in (fig1, fig2, fig3, fig4, fig5, fig6, fig8, fig21, fig22, fig23, fig24, fig25, fig51, fig52, fig53, fig54): f()
