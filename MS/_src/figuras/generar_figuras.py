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

# ---------------- Tema 7 ----------------
def fig71():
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
    svg("t7/fig-7-1-corte-directo.svg", 715, 238, s, "Caja de corte directo y curvas con y sin pico")

def fig72():
    s = f'<rect x="60" y="50" width="180" height="190" rx="8" fill="#dcecf6" stroke="{TI}" stroke-width="1.6"/><rect x="40" y="240" width="220" height="20" fill="{RO}" stroke="{TI}"/><rect x="50" y="36" width="200" height="14" fill="{RO}" stroke="{TI}"/>'
    s += f'<rect x="122" y="104" width="56" height="112" fill="#c79a5b" stroke="#c0392b" stroke-width="2.4"/><rect x="118" y="94" width="64" height="10" fill="#6f7982"/><rect x="118" y="216" width="64" height="10" fill="#b9c4cd" stroke="{TI}"/><rect x="112" y="226" width="76" height="14" fill="#6f7982"/><rect x="146" y="14" width="8" height="80" fill="#6f7982"/>'
    for y in (124, 160, 196): s += linea(82, y, 118, y, AZ, 1.4, F) + linea(218, y, 182, y, AZ, 1.4, F)
    s += linea(150, 2, 150, 14, TI, 2, F) + t(162, 18, "σ₁ − σ₃") + t(72, 84, "agua a σ₃", fill=AZ) + f'<path d="M150,238 V282 H290" fill="none" stroke="{TI}" stroke-width="2"/><circle cx="222" cy="282" r="7" fill="#fff" stroke="{TI}" stroke-width="1.6"/>' + t(222, 305, "válvula de drenaje", "middle", font_size=12.5) + t(296, 286, "medida de u o de volumen", font_size=12.5)
    s += t(262, 110, "probeta con", font_size=12.5) + t(262, 125, "membrana", font_size=12.5) + linea(259, 116, 182, 130, "#51606e", 1)
    for i, (n, a, b, c) in enumerate([("UU", "cerrada", "cerrada", "cᵤ"), ("CU", "abierta", "cerrada", "c′, φ′ (midiendo u) y cᵤ"), ("CD", "abierta", "abierta", "c′, φ′")]):
        y = 92 + 48*i
        s += f'<rect x="400" y="{y-24}" width="300" height="40" fill="{"#f3f7fa" if i % 2 == 0 else "#fff"}"/>' + t(412, y, n, font_weight=700, fill=AZ) + t(450, y, a, font_size=12.5) + t(520, y, b, font_size=12.5) + t(588, y, c, font_size=12)
    s += t(450, 50, "válvula al", font_size=12, fill="#51606e") + t(450, 63, "consolidar", font_size=12, fill="#51606e") + t(520, 50, "válvula al", font_size=12, fill="#51606e") + t(520, 63, "romper", font_size=12, fill="#51606e") + t(588, 63, "se obtiene", font_size=12, fill="#51606e")
    svg("t7/fig-7-2-triaxial.svg", 750, 316, s, "Célula triaxial y tabla de los ensayos UU, CU y CD")

def fig73():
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
    svg("t7/fig-7-3-envolventes.svg", 760, 216, s, "Círculos de Mohr en rotura en los ensayos UU, CU y CD")

def fig74():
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
    svg("t7/fig-7-4-empujes.svg", 810, 240, s, "Cuñas activa y pasiva detrás de un muro y curva del empuje según el movimiento")

# ---------------- Tema 3 ----------------
RJ, VE, AC = "#c0392b", "#2c7a4b", "#d8a93f"
def ejes(x0, y0, w, h, xt, yt): return linea(x0, y0, x0+w, y0, TI, 1.5, F) + linea(x0, y0, x0, y0-h, TI, 1.5, F) + t(x0+w, y0+18, xt, "end", font_size=12.5) + t(x0+8, y0-h+8, yt, font_size=12.5)

def fig31():
    s = f'<rect x="60" y="130" width="90" height="100" fill="{TIE}" stroke="{TI}" stroke-width="1.6"/><rect x="60" y="104" width="90" height="26" fill="none" stroke="{TI}" stroke-width="1.4"/><rect x="42" y="230" width="126" height="10" fill="{RO}" stroke="{TI}"/>'
    s += linea(60, 163, 150, 163, TI, 1, 'stroke-dasharray="5 3"') + linea(60, 197, 150, 197, TI, 1, 'stroke-dasharray="5 3"') + t(105, 218, "1", "middle") + t(105, 184, "2", "middle") + t(105, 151, "3", "middle")
    s += f'<rect x="88" y="46" width="34" height="34" fill="#6f7982" stroke="{TI}"/><rect x="102" y="6" width="6" height="40" fill="#6f7982"/>' + linea(105, 84, 105, 122, TI, 1.6, F) + linea(176, 80, 176, 130, TI, 1.1, FF) + t(184, 109, "caída h", font_size=12.5) + linea(122, 80, 180, 80, "#9aa8b5", .8) + t(132, 60, "maza", font_size=12.5) + t(158, 190, "capas", font_size=12.5) + t(105, 264, "Molde y maza", "middle", font_weight=600)
    G = 2.70; X = lambda w: 290 + (w-4)*21; Y = lambda g: 240 - (g-15.5)*42; sat = lambda w, S: G*9.81/(1+w/100*G/S)
    s += ejes(290, 240, 440, 225, "humedad w (%)", "γ_d (kN/m³)".replace("_d", "<tspan dy='3' font-size='10'>d</tspan><tspan dy='-3'>") + "</tspan>")
    for v in range(6, 25, 2): s += linea(f"{X(v)}", 240, f"{X(v)}", 245, TI, 1) + (t(f"{X(v)}", 258, v, "middle", font_size=12) if v < 20 else "")
    for v in range(16, 21): s += linea(285, Y(v), 290, Y(v), TI, 1) + t(281, Y(v)+4, v, "end", font_size=12)
    for S, d in [(1, ""), (.9, 'stroke-dasharray="7 4"'), (.8, 'stroke-dasharray="3 4"')]:
        p = [(X(w/4), Y(sat(w/4, S))) for w in range(24, 98) if 15.7 < sat(w/4, S) < 20.6]; s += pol(p, AZ, 1.6, d)
    s += t(X(13.1), Y(19.9), "Sᵣ = 100 %", fill=AZ, font_size=12.5) + t(X(17.2), Y(18.35), "saturación", fill=AZ, font_size=12.5)
    def curva(wo, gm, k1, k2, c): return pol([(X(wo+d/5), Y(gm - (k1 if d < 0 else k2)*(d/5)**2)) for d in range(-25, 24)], c, 2.8) + f'<circle cx="{X(wo)}" cy="{Y(gm)}" r="4.5" fill="{c}"/>' + linea(X(wo), Y(gm), X(wo), 240, c, 1, 'stroke-dasharray="4 3"') + linea(290, Y(gm), X(wo), Y(gm), c, 1, 'stroke-dasharray="4 3"')
    s += curva(12.5, 19.2, .05, .075, RJ) + curva(17, 17.6, .04, .05, VE) + t(X(8.5), Y(17.9), "modificado", fill=RJ, font_weight=600) + t(X(13.2), Y(16.2), "normal", fill=VE, font_weight=600)
    svg("t3/fig-3-1-proctor.svg", 760, 272, s, "Ensayo Proctor y curvas de compactación normal y modificada con las líneas de saturación")

def fig32():
    s = f'<rect x="70" y="110" width="130" height="110" fill="{TIE}" stroke="{TI}" stroke-width="1.6"/><rect x="50" y="220" width="170" height="10" fill="{RO}" stroke="{TI}"/><rect x="122" y="30" width="26" height="92" fill="#6f7982" stroke="{TI}"/>' + linea(135, 4, 135, 28, TI, 2, F) + t(145, 18, "F")
    s += f'<rect x="76" y="98" width="42" height="12" fill="#b9c4cd" stroke="{TI}"/><rect x="152" y="98" width="42" height="12" fill="#b9c4cd" stroke="{TI}"/>' + t(206, 106, "sobrecarga", font_size=12.5) + t(158, 60, "pistón de 19,35 cm²", font_size=12.5) + t(135, 170, "suelo compactado", "middle", font_size=12.5) + t(135, 252, "Ensayo de penetración", "middle", font_weight=600)
    o = 370; X = lambda p: o + p*36; Y = lambda f: 220 - f*9
    s += ejes(o, 220, 340, 205, "penetración (mm)", "fuerza (kN)")
    for v in (2.5, 5, 7.5): s += linea(X(v), 220, X(v), 225, TI, 1) + (t(X(v), 238, str(v).replace(".", ","), "middle", font_size=12) if v < 7 else "")
    g = lambda p: 17*(1-math.exp(-p/4.2)); h = lambda p: 17*(1-math.exp(-max(0, p-.9)/4.2)) if p > 2 else 17*(1-math.exp(-1.1/4.2))*(p/2)**1.9
    s += pol([(X(i/10), Y(g(i/10))) for i in range(85)], AZ, 2.6) + pol([(X(i/10), Y(h(i/10))) for i in range(91)], RJ, 2.6) + linea(X(.9), 220, X(2.9), Y(17*2/4.2*.86), RJ, 1.1, 'stroke-dasharray="5 3"') + f'<circle cx="{X(.9)}" cy="220" r="4" fill="{RJ}"/>'
    s += t(X(.75), 238, "0′", "middle", fill=RJ, font_size=12.5) + t(X(5.3), Y(14.6), "normal", fill=AZ, font_weight=600) + t(X(5.6), Y(8.6), "con curvatura inicial:", fill=RJ, font_size=12.5) + t(X(5.6), Y(6.9), "se corrige el origen", fill=RJ, font_size=12.5)
    svg("t3/fig-3-2-cbr.svg", 740, 264, s, "Ensayo CBR y curvas de fuerza y penetración con corrección del origen")

# ---------------- Tema 4 ----------------
def fig41():
    s = f'<rect x="40" y="40" width="150" height="70" fill="#ecd08a"/><rect x="40" y="110" width="150" height="60" fill="#ecd08a"/><rect x="40" y="110" width="150" height="60" fill="{AG}" opacity=".35"/><rect x="40" y="170" width="150" height="100" fill="#b5874a"/><rect x="40" y="170" width="150" height="100" fill="{AG}" opacity=".3"/>' + linea(30, 40, 200, 40, TI, 1.6) + linea(40, 110, 190, 110, AZ, 1.4, 'stroke-dasharray="6 3"') + f'<path d="M108,98 h14 l-7,11 z" fill="{AZ}"/>' + t(130, 104, "N. F.", fill=AZ, font_size=12)
    s += t(115, 72, "arena, γ", "middle") + t(115, 145, "arena, γ" + "<tspan dy='3' font-size='10'>sat</tspan>", "middle") + t(115, 225, "arcilla, γ" + "<tspan dy='3' font-size='10'>sat</tspan>", "middle")
    e = .62; g1, gs, g2 = 18, 20, 19; z = [0, 70, 130, 230]; m = [0, 2.3333, 4.3333, 7.6667]
    S = [0, g1*m[1], g1*m[1]+gs*2, g1*m[1]+gs*2+g2*(m[3]-m[2])]; U = [0, 0, 9.81*2, 9.81*(m[3]-m[1])]
    for o, v, n, c in [(240, S, "total σ", TI), (420, U, "agua u", AZ), (590, [a-b for a, b in zip(S, U)], "efectiva σ′", RJ)]:
        p = [(o+a*e*(1 if o != 420 else 1), 40+y) for a, y in zip(v, z)]
        s += f'<polygon points="{o},40 ' + " ".join(f"{x:.1f},{y:.1f}" for x, y in p) + f' {o},270" fill="{c}" opacity=".16"/>' + pol(p, c, 2.6) + linea(o, 40, o, 285, TI, 1.3, F) + t(o+6, 26, n, font_weight=600, fill=c)
    for y in (110, 170, 270): s += linea(190, y, 700, y, "#c3ccd5", .9, 'stroke-dasharray="3 4"')
    s += t(388, 160, "=", font_size=26, font_weight=700) + t(555, 160, "+", font_size=26, font_weight=700)
    svg("t4/fig-4-1-perfil.svg", 720, 300, s, "Perfil del terreno y leyes de tensión total, presión del agua y tensión efectiva")

def _esq(B, L, z):
    m, n = B/z, L/z; V, W = m*m+n*n+1, (m*n)**2; a = 2*m*n*math.sqrt(V)
    return (a/(V+W)*(V+1)/V + math.atan2(a, V-W))/(4*math.pi)
def _rect(x, z, B=1, L=1):
    f = lambda a, b: math.copysign(1, a)*math.copysign(1, b)*_esq(abs(a)+1e-12, abs(b), z)
    return 2*(f(B/2-x, L/2)+f(B/2+x, L/2))
def _faja(x, z): a, b = math.atan2(x+.5, z), math.atan2(x-.5, z); e = a-b; return (e+math.sin(e)*math.cos(a+b))/math.pi
def fig42():
    s = ""
    for o, fn, n, niv in [(190, _rect, "Zapata cuadrada", [.9, .7, .5, .3, .2, .1]), (545, _faja, "Zapata corrida", [.9, .7, .5, .3, .2, .1])]:
        k = 46; R = 8
        s += linea(o-165, 50, o+165, 50, TI, 1.5)
        for c, col in zip(niv[::-1], ["#e3edf5", "#c6dcec", "#9fc4de", "#74a7ca", "#4a86b0", "#1f4e79"]):
            p = []
            for i in range(-90, 91, 2):
                th = math.radians(min(89.7, max(-89.7, i))); a, b = 1e-4, R
                for _ in range(45):
                    m = (a+b)/2
                    if fn(m*math.sin(th), m*math.cos(th)) > c: a = m
                    else: b = m
                p.append((o+a*math.sin(th)*k, 50+a*math.cos(th)*k))
            s += f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in p)}" fill="{col}" stroke="#fff" stroke-width=".8"/>'
            y = max(q[1] for q in p)
            if c <= (.5 if n == "Zapata cuadrada" else 1): s += t(o, f"{y-5:.1f}", ("%.1f q" % c).replace(".", ","), "middle", font_size=11.5, fill="#fff" if c >= .3 else TI)
        s += f'<rect x="{o-23}" y="38" width="46" height="12" fill="{RO}" stroke="{TI}"/>' + linea(o, 14, o, 37, TI, 2, F) + t(o+8, 26, "q") + t(o, 378, n, "middle", font_weight=600)
        for j in (1, 2, 4, 6): s += linea(o-165, 50+j*k, o-158, 50+j*k, TI, 1) + t(o-154, 54+j*k, f"{j}B" if j > 1 else "B", font_size=12)
        s += linea(o-165, 50, o-165, 345, TI, 1, F)
    svg("t4/fig-4-3-bulbos.svg", 735, 390, s, "Bulbos de tensiones de una zapata cuadrada y de una zapata corrida")

def fig43():
    s = ""
    def r(x, y, w, h, c, tx="", op=.55): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" fill-opacity="{op}" stroke="{TI}" stroke-width="1.2"/>' + (t(x+w/2, y+h/2+5, tx, "middle", font_weight=600) if tx else "")
    P = lambda x, y: f'<circle cx="{x}" cy="{y}" r="5" fill="{RJ}"/>'
    s += r(30, 50, 80, 55, TIE, "1") + r(110, 50, 80, 55, TIE, "2") + r(30, 105, 80, 55, TIE, "3") + r(110, 105, 80, 55, TIE, "4") + P(110, 105) + t(110, 196, "Centro: 4 · I(B/2, L/2)", "middle")
    s += r(270, 50, 110, 110, TIE, "1") + r(380, 50, 50, 110, TIE, "2") + P(380, 160) + t(350, 196, "Borde: I(1) + I(2)", "middle")
    s += r(500, 50, 120, 110, TIE, "cargado") + r(620, 50, 70, 110, "#fff", "", .0) + f'<rect x="620" y="50" width="70" height="110" fill="none" stroke="{RJ}" stroke-width="1.5" stroke-dasharray="6 4"/>' + P(690, 160) + t(655, 110, "se resta", "middle", fill=RJ, font_size=12.5) + t(595, 196, "Fuera: I(total) − I(sin cargar)", "middle")
    svg("t4/fig-4-2-superposicion.svg", 720, 212, s, "Descomposición en rectángulos para hallar la tensión bajo el centro, el borde y un punto exterior")

# ---------------- Tema 5 ----------------
def fig51():
    s = ""
    for o, n, hp, fr, a in [(90, "Al cargar", 78, 0, "lo soporta el agua"), (330, "Durante", 96, .5, "se reparte"), (570, "Al final", 114, 1, "lo soporta el suelo")]:
        s += f'<path d="M{o-60},44 V230 H{o+60} V44" fill="none" stroke="{TI}" stroke-width="2.4"/><rect x="{o-59}" y="{hp+10}" width="118" height="{219-hp}" fill="{AG}" opacity=".55"/><rect x="{o-58}" y="{hp}" width="116" height="10" fill="#6f7982"/><rect x="{o-30}" y="{hp-26}" width="60" height="26" fill="{RO}" stroke="{TI}"/>' + t(o, hp-8, "Δσ", "middle", font_weight=600, fill="#fff")
        y0, N = hp+10, 9; y = [y0 + (229-y0)*i/N for i in range(N+1)]
        s += pol([(o+(0 if i in (0, N) else (18 if i % 2 else -18)), v) for i, v in enumerate(y)], RJ if fr else "#8d949b", 2.6)
        if fr == .5: s += linea(o+38, hp+8, o+38, hp-20, AZ, 2, F)
        s += t(o, 252, n, "middle", font_weight=600) + t(o, 270, ["Δu = Δσ, Δσ′ = 0", "Δu + Δσ′ = Δσ", "Δu = 0, Δσ′ = Δσ"][int(fr*2)], "middle", font_size=13) + t(o, 288, a, "middle", font_size=12.5, fill="#51606e")
    s += linea(172, 140, 248, 140, TI, 1.8, F) + linea(412, 140, 488, 140, TI, 1.8, F) + t(210, 132, "tiempo", "middle", font_size=12.5)
    s += t(392, 70, "agua que", font_size=12.5, fill=AZ) + t(392, 85, "escapa", font_size=12.5, fill=AZ)
    svg("t5/fig-5-1-muelle.svg", 660, 300, s, "Analogía del muelle y el pistón en tres momentos de la consolidación")

def fig52():
    s = f'<rect x="40" y="110" width="200" height="70" fill="{AG}" opacity=".5"/><path d="M40,90 V190 H240 V90" fill="none" stroke="{TI}" stroke-width="2"/><rect x="80" y="150" width="120" height="10" fill="#b9c4cd" stroke="{TI}"/><rect x="80" y="120" width="120" height="30" fill="#a9745b" stroke="{TI}"/><rect x="80" y="110" width="120" height="10" fill="#b9c4cd" stroke="{TI}"/><rect x="68" y="106" width="12" height="54" fill="#6f7982"/><rect x="200" y="106" width="12" height="54" fill="#6f7982"/><rect x="84" y="94" width="112" height="16" fill="{RO}" stroke="{TI}"/><rect x="68" y="160" width="144" height="30" fill="{RO}" stroke="{TI}"/>'
    s += linea(140, 62, 140, 92, TI, 2, F) + t(150, 78, "carga") + t(140, 140, "muestra", "middle", fill="#fff", font_size=12.5) + linea(206, 102, 232, 62, "#51606e", 1) + t(206, 56, "anillo rígido", font_size=12.5) + linea(90, 115, 46, 72, "#51606e", 1) + t(14, 66, "piedra porosa", font_size=12.5) + t(140, 222, "Célula edométrica", "middle", font_weight=600)
    o, yb = 350, 290; X = lambda p: o + 30 + (math.log10(p)-1)*140; Y = lambda e: yb - (e-.45)*420
    s += ejes(o, yb, 380, 275, "log σ′", "e")
    sp, e0, Cs, Cc = 110, 1.0, .05, .40
    def f(p):
        a = e0 - Cs*math.log10(p/10); b = e0 - Cs*math.log10(sp/10) - Cc*math.log10(p/sp); k = 55; return -math.log(math.exp(-a*k)+math.exp(-b*k))/k if True else 0
    f2 = lambda p: math.log(0+1) + min(e0 - Cs*math.log10(p/10), 9) - .022*math.log(1+math.exp((math.log10(p/sp))*(Cc-Cs)/.022))
    P = [10**(1+i/60) for i in range(0, 130)]; s += pol([(X(p), Y(f2(p))) for p in P], AZ, 2.8)
    pf = P[-1]; ef = f2(pf); s += pol([(X(pf), Y(ef)), (X(20), Y(ef+Cs*1.3*math.log10(pf/20)))], AZ, 2, 'stroke-dasharray="6 3"')
    # Casagrande
    q = sp*.92; eq = f2(q); d = (f2(q*1.01)-f2(q/1.01))/(2*math.log10(1.01)); L = .85; ux = lambda x: X(q*10**x)
    ang = math.atan(-d*420/140)/2; m2 = math.tan(ang)*140/420
    s += linea(X(q), Y(eq), ux(L), Y(eq), "#66717b", 1.2) + linea(ux(-.25), Y(eq-d*.25), ux(L*.8), Y(eq+d*L*.8), "#66717b", 1.2) + linea(X(q), Y(eq), ux(L), Y(eq-m2*L), RJ, 1.5)
    ev = lambda lp: e0 - Cs*math.log10(sp/10) - Cc*(lp-math.log10(sp)); l0 = math.log10(sp)-.13; s += linea(X(10**l0), Y(ev(l0)), X(pf), Y(ev(math.log10(pf))), VE, 1.5, 'stroke-dasharray="5 3"')
    b = math.log10(q); lp = (e0 - Cs*math.log10(sp/10) + Cc*math.log10(sp) - eq - m2*b)/(Cc-m2); ep = ev(lp)
    s += f'<circle cx="{X(q):.1f}" cy="{Y(eq):.1f}" r="4" fill="{TI}"/><circle cx="{X(10**lp):.1f}" cy="{Y(ep):.1f}" r="5" fill="{RJ}"/>' + linea(X(10**lp), Y(ep), X(10**lp), yb, RJ, 1.2, 'stroke-dasharray="4 3"') + t(X(10**lp), yb+18, "σ′<tspan dy='3' font-size='10'>p</tspan>", "middle", fill=RJ, font_weight=700)
    s += t(ux(L)+6, Y(eq)+4, "horizontal", font_size=12) + t(ux(L)+6, Y(eq-m2*L)+6, "bisectriz", font_size=12, fill=RJ) + t(ux(L*.8)+6, Y(eq+d*L*.8)+10, "tangente", font_size=12) + t(X(560), Y(.70), "pendiente C<tspan dy='3' font-size='10'>c</tspan>", font_size=12.5, fill=AZ) + t(X(11), Y(ef+Cs*1.3*math.log10(pf/20))-12, "descarga, pendiente C<tspan dy='3' font-size='10'>s</tspan>", font_size=12.5, fill=AZ)
    svg("t5/fig-5-2-edometro.svg", 760, 316, s, "Célula edométrica y curva edométrica con la construcción de Casagrande para la presión de preconsolidación")

def _U(T):
    if T <= 0: return 0
    if T < .05: return math.sqrt(4*T/math.pi)
    return 1 - sum(2/M**2*math.exp(-M*M*T) for M in (math.pi/2*(2*m+1) for m in range(60)))
def fig53():
    s = ""; D0, D1 = 40, 200
    # Taylor: T en 0..2 → raíz
    o = 50; X = lambda r: o + r*200; Y = lambda U: D0 + U*(D1-D0)
    s += linea(o, 240, o+300, 240, TI, 1.5, F) + linea(o, 20, o, 240, TI, 1.5) + t(o+298, 258, "√t", "end") + t(0, 0, "asiento", "middle", transform="translate(36,150) rotate(-90)", font_size=12.5)
    s += pol([(X(i/50), Y(_U((i/50)**2))) for i in range(72)], AZ, 2.8)
    k = 2/math.sqrt(math.pi); r1 = 1.2/k; r2 = 1.15*r1
    s += linea(o, Y(0), X(r1), Y(1.2), "#66717b", 1.3) + linea(o, Y(0), X(r2), Y(1.2), RJ, 1.6) + linea(o, Y(1.2), X(r2), Y(1.2), "#9aa8b5", .8, 'stroke-dasharray="3 3"') + t(X(r1/2), Y(1.2)-5, "a", "middle", font_size=12.5) + t(X(r2)+6, Y(1.2)+5, "1,15 a", font_size=12.5, fill=RJ)
    r90 = math.sqrt(.848); s += f'<circle cx="{X(r90):.1f}" cy="{Y(.9):.1f}" r="5" fill="{RJ}"/>' + linea(X(r90), Y(.9), X(r90), 240, RJ, 1.2, 'stroke-dasharray="4 3"') + t(X(r90), 258, "√t<tspan dy='3' font-size='10'>90</tspan>", "middle", fill=RJ, font_weight=700) + t(o+150, 290, "Método de Taylor", "middle", font_weight=600)
    # Casagrande
    o = 430; Xl = lambda T: o + 20 + (math.log10(T)+3)*72; f = lambda T: _U(T) + .035*max(0, math.log10(T/.9)) if T > .9 else _U(T)
    s += linea(o, 240, o+300, 240, TI, 1.5, F) + linea(o, 20, o, 240, TI, 1.5) + t(o+298, 258, "log t", "end")
    s += pol([(Xl(10**(-3+i/30)), Y(f(10**(-3+i/30)))) for i in range(114)], AZ, 2.8)
    for U, n in [(0, "0"), (.5, "50"), (1, "100")]: s += linea(o-5, Y(U), o, Y(U), TI, 1.2) + t(o-8, Y(U)+4, f"{n} %", "end", font_size=12)
    s += linea(o, Y(.5), Xl(.197), Y(.5), RJ, 1.2, 'stroke-dasharray="4 3"') + linea(Xl(.197), Y(.5), Xl(.197), 240, RJ, 1.2, 'stroke-dasharray="4 3"') + f'<circle cx="{Xl(.197):.1f}" cy="{Y(.5):.1f}" r="5" fill="{RJ}"/>' + t(Xl(.197), 258, "t<tspan dy='3' font-size='10'>50</tspan>", "middle", fill=RJ, font_weight=700)
    d = 0.9; m = (_U(.45)-_U(.35))/(math.log10(.45/.35)); T0 = .4; g = lambda lT: _U(T0)+m*(lT-math.log10(T0)); s += linea(Xl(.06), Y(g(math.log10(.06))), Xl(1.6), Y(g(math.log10(1.6))), "#66717b", 1.2) + linea(Xl(.35), Y(1+.035*math.log10(.35/.9)), Xl(8), Y(1+.035*math.log10(8/.9)), "#66717b", 1.2)
    s += t(o+298, Y(1)-26, "secundaria", "end", font_size=12.5) + t(o+150, 290, "Método de Casagrande", "middle", font_weight=600)
    svg("t5/fig-5-3-cv.svg", 750, 302, s, "Obtención del coeficiente de consolidación por los métodos de Taylor y Casagrande")

def fig54():
    s = f'<rect x="20" y="70" width="330" height="150" fill="#b5874a" opacity=".6"/><polygon points="50,40 320,40 345,58 25,58" fill="#c79a5b" stroke="{TI}"/><rect x="20" y="58" width="330" height="12" fill="#ecd08a" stroke="{TI}"/><rect x="20" y="220" width="330" height="14" fill="#6f7982"/>'
    for x in range(55, 330, 52): s += f'<rect x="{x-3}" y="58" width="6" height="150" fill="{AZ}"/>' + linea(x+23, 120, x+7, 120, TI, 1.3, F) + linea(x-23, 170, x-7, 170, TI, 1.3, F) + linea(x, 100, x, 76, "#fff", 1.4)
    s += t(185, 34, "terraplén", "middle", font_size=12.5) + t(185, 256, "El agua recorre solo media separación", "middle", font_weight=600)
    h = math.sqrt(3)/2*60
    for i, (a, b) in enumerate([(0, 0), (60, 0), (120, 0), (30, h), (90, h), (0, 2*h), (60, 2*h), (120, 2*h), (-30, h), (150, h)]): s += f'<circle cx="{430+a:.1f}" cy="{60+b:.1f}" r="4.5" fill="{AZ}"/>'
    cx, cy = 430+30, 60+h; s += f'<circle cx="{cx}" cy="{cy:.1f}" r="31.5" fill="{AZ}" fill-opacity=".14" stroke="{RJ}" stroke-width="1.6" stroke-dasharray="5 3"/>' + linea(cx, cy, cx+60, cy, TI, 1.2) + t(cx+36, cy-6, "S", "middle") + t(490, 206, "malla triangular", "middle") + t(490, 224, "D = 1,05 S", "middle", fill=RJ, font_weight=600)
    for a in range(3):
        for b in range(3): s += f'<circle cx="{620+a*55}" cy="{57+b*55}" r="4.5" fill="{AZ}"/>'
    s += f'<circle cx="675" cy="112" r="31.1" fill="{AZ}" fill-opacity=".14" stroke="{RJ}" stroke-width="1.6" stroke-dasharray="5 3"/>' + linea(675, 112, 730, 112, TI, 1.2) + t(708, 106, "S", "middle") + t(675, 206, "malla cuadrada", "middle") + t(675, 224, "D = 1,13 S", "middle", fill=RJ, font_weight=600)
    svg("t5/fig-5-4-drenes.svg", 760, 268, s, "Drenes verticales bajo un terraplén y mallas triangular y cuadrada con su cilindro de influencia")

def fig55():
    s = linea(40, 60, 620, 60, "#9aa8b5", 1.2, 'stroke-dasharray="6 4"'); P = [(80, 24), (250, 46), (420, 92), (590, 60)]
    s += pol([(x, 60+d) for x, d in P], AZ, 2.6) + linea(80, 84, 590, 120, "#66717b", 1.2, 'stroke-dasharray="4 3"')
    for (x, d), n in zip(P, "ABCD"): s += f'<rect x="{x-8}" y="20" width="16" height="32" fill="{RO}"/>' + linea(x, 60, x, 60+d-1, RJ, 1.6, F) + f'<circle cx="{x}" cy="{60+d}" r="4" fill="{AZ}"/>' + t(x, 14, n, "middle", font_weight=600)
    s += t(92, 76, "s<tspan dy='3' font-size='10'>A</tspan>", fill=RJ) + t(262, 90, "s<tspan dy='3' font-size='10'>B</tspan>", fill=RJ) + t(432, 126, "s<tspan dy='3' font-size='10'>C</tspan>", fill=RJ) + t(602, 94, "s<tspan dy='3' font-size='10'>D</tspan>", fill=RJ)
    s += linea(250, 106, 420, 106, "#9aa8b5", 1) + linea(410, 106, 410, 149, TI, 1.2, FF) + t(402, 136, "δs", "end") + linea(250, 178, 420, 178, TI, 1.2, FF) + t(335, 172, "L", "middle") + t(335, 200, "distorsión angular  β = δs / L", "middle", font_weight=600) + t(578, 106, "inclinación media", "end", font_size=12.5, fill="#51606e")
    svg("t5/fig-5-5-movimientos.svg", 650, 212, s, "Asientos de una fila de apoyos, asiento diferencial y distorsión angular")

# ---------------- Tema 6 ----------------
def fig61():
    s = f'<polygon points="120,190 440,240 440,290 120,240" fill="{TIE}" stroke="{TI}" stroke-width="1.5"/><polygon points="120,190 440,240 440,232 120,182" fill="{RO}"/><polygon points="120,240 440,290 440,298 120,248" fill="{RO}"/>'
    for x, y, h, n in [(190, 226, 70, "A"), (370, 254, 118, "B")]:
        s += f'<rect x="{x-5}" y="36" width="10" height="{y-36}" fill="#fff" stroke="{TI}"/><rect x="{x-4}" y="{h}" width="8" height="{y-h}" fill="{AG}"/><circle cx="{x}" cy="{y}" r="4.5" fill="#c0392b"/>' + t(x+9, y+16, n, font_weight=700)
    s += linea(60, 70, 520, 70, "#9aa8b5", 1, 'stroke-dasharray="5 4"') + linea(370, 118, 520, 118, "#9aa8b5", 1, 'stroke-dasharray="5 4"') + linea(500, 71, 500, 117, "#c0392b", 1.6, FF) + t(508, 99, "Δh", fill="#c0392b", font_weight=700)
    s += linea(190, 70, 370, 118, AZ, 1.8, 'stroke-dasharray="7 4"') + t(250, 62, "línea piezométrica", font_size=12.5, fill=AZ)
    s += linea(30, 330, 560, 330, TI, 1.2) + t(554, 347, "plano de referencia", "end", font_size=12.5) + linea(160, 227, 160, 329, TI, 1.2, FF) + t(152, 302, "z<tspan dy='3' font-size='10'>A</tspan>", "end") + linea(160, 71, 160, 225, TI, 1.2, FF) + t(152, 152, "u<tspan dy='3' font-size='10'>A</tspan><tspan dy='-3'>/γ</tspan><tspan dy='3' font-size='10'>w</tspan>", "end")
    s += linea(196, 250, 364, 276, TI, 1.2, FF) + t(276, 258, "L", "middle", font_weight=700) + linea(60, 200, 112, 208, AZ, 3, F) + linea(448, 262, 500, 270, AZ, 3, F) + t(56, 192, "flujo", fill=AZ)
    svg("t6/fig-6-1-darcy.svg", 580, 356, s, "Flujo en un tubo con suelo y dos piezómetros que marcan la pérdida de carga")

def fig62():
    s = f'<rect x="70" y="96" width="90" height="100" fill="{TIE}" stroke="{TI}"/><rect x="70" y="60" width="90" height="36" fill="{AG}"/><path d="M70,40 V210 H108 V226 H216 V150 M160,40 V210 H122 V212" fill="none" stroke="{TI}" stroke-width="1.8"/><rect x="71" y="196" width="88" height="13" fill="{AG}"/><path d="M115,210 V219 H209 V150" fill="none" stroke="{AG}" stroke-width="9"/>'
    s += linea(50, 60, 250, 60, "#9aa8b5", 1, 'stroke-dasharray="4 3"') + linea(216, 144, 250, 144, "#9aa8b5", 1, 'stroke-dasharray="4 3"') + linea(240, 61, 240, 143, "#c0392b", 1.5, FF) + t(247, 106, "Δh", fill="#c0392b", font_weight=700) + linea(52, 97, 52, 195, TI, 1.2, FF) + t(44, 150, "L", "end", font_weight=700) + t(115, 150, "área A", "middle") + linea(94, 22, 94, 56, AZ, 2, F) + t(102, 30, "nivel constante", font_size=12.5)
    s += linea(204, 144, 232, 160, AZ, 2) + f'<rect x="224" y="176" width="34" height="36" fill="none" stroke="{TI}"/><rect x="225" y="192" width="32" height="19" fill="{AG}"/>' + linea(234, 160, 240, 174, AZ, 2, F) + t(264, 204, "V en un tiempo t", font_size=12.5) + t(150, 252, "Carga constante: gravas y arenas", "middle", font_weight=600)
    s += f'<rect x="470" y="140" width="90" height="62" fill="#a9745b" stroke="{TI}"/><path d="M470,140 L508,118 V10 M560,140 L522,118 V10" fill="none" stroke="{TI}" stroke-width="1.8"/><polygon points="471,139 509,117 521,117 559,139" fill="{AG}"/><rect x="509" y="36" width="12" height="82" fill="{AG}" opacity=".45"/><rect x="509" y="78" width="12" height="40" fill="{AG}"/><path d="M440,178 V222 H590 V178" fill="none" stroke="{TI}" stroke-width="1.8"/><path d="M441,186 H469 V221 M561,186 H589 V221 H441 V186" fill="{AG}" opacity=".6"/>'
    s += linea(590, 186, 650, 186, "#9aa8b5", 1, 'stroke-dasharray="4 3"') + linea(522, 36, 650, 36, "#9aa8b5", 1, 'stroke-dasharray="4 3"') + linea(522, 78, 618, 78, "#9aa8b5", 1, 'stroke-dasharray="4 3"') + linea(640, 37, 640, 185, "#c0392b", 1.5, FF) + t(647, 110, "h<tspan dy='3' font-size='10'>1</tspan>", fill="#c0392b", font_weight=700) + linea(608, 79, 608, 185, "#c0392b", 1.5, FF) + t(602, 136, "h<tspan dy='3' font-size='10'>2</tspan>", "end", fill="#c0392b", font_weight=700) + t(500, 26, "tubo de área a", "end", font_size=12.5) + t(515, 176, "área A", "middle", fill="#fff") + linea(454, 141, 454, 201, TI, 1.2, FF) + t(446, 170, "L", "end", font_weight=700)
    s += t(530, 252, "Carga variable: limos y arcillas", "middle", font_weight=600)
    svg("t6/fig-6-2-permeametros.svg", 680, 264, s, "Permeámetros de carga constante y de carga variable")

def fig63():
    s = ""
    for o, n in [(40, "Flujo paralelo: manda la capa más permeable"), (390, "Flujo perpendicular: manda la menos permeable")]:
        y = 40
        for h, c, k in [(45, "#ecd08a", "1"), (30, "#a9745b", "2"), (55, "#dcc19a", "3")]:
            s += f'<rect x="{o}" y="{y}" width="260" height="{h}" fill="{c}" stroke="{TI}" stroke-width=".8"/>' + t(o+10, y+h/2+5, f"k<tspan dy='3' font-size='10'>{k}</tspan><tspan dy='-3'>, d</tspan><tspan dy='3' font-size='10'>{k}</tspan>"); y += h
        s += t(o+130, 204, n, "middle", font_weight=600, font_size=13)
    for y, w in [(62, 90), (100, 22), (142, 55)]: s += linea(170-w/2+20, y, 170+w/2+50, y, AZ, 3, F)
    for x in (480, 540, 600): s += linea(x, 22, x, 184, AZ, 2.4, F)
    svg("t6/fig-6-3-estratos.svg", 690, 216, s, "Flujo paralelo y perpendicular a un terreno estratificado")

def _red(s, T, nd, nf):
    import cmath
    m, m1 = math.sin(math.pi*s/2/T), math.cos(math.pi*s/2/T); tau = m/m1
    def K(k):
        a, b = 1, math.sqrt(1-k*k)
        for _ in range(30): a, b = (a+b)/2, math.sqrt(a*b)
        return math.pi/2/a
    def jac(u, k):
        a, c, b = [1], [k], math.sqrt(1-k*k)
        while abs(c[-1]) > 1e-15 and len(a) < 30: x = a[-1]; a.append((x+b)/2); c.append((x-b)/2); b = math.sqrt(x*b)
        f = 2**(len(a)-1)*a[-1]*u
        for i in range(len(a)-1, 0, -1): f = (f+math.asin(c[i]/a[i]*math.sin(f)))/2
        return math.sin(f), math.cos(f), math.sqrt(1-(k*math.sin(f))**2)
    Ka, Kb = K(m), K(m1)
    def P(a, b):
        p, c, d = jac(a, m); p1, c1, d1 = jac(b, m1); q = c1*c1+(m*p*p1)**2; W = tau*complex(p*d1, c*d*p1*c1)/q; Z = cmath.sqrt(W*W-tau*tau)
        if Z.imag < 0 or (abs(Z.imag) < 1e-13 and Z.real*a < 0): Z = -Z
        z = 2*T/math.pi*cmath.atanh(Z); return z.real, abs(z.imag)
    N = 80; e = [[P(Ka*(2*i/nd-1), Kb*min(1-1e-7, max(1e-7, j/N))) for j in range(N+1)] for i in range(1, nd)]
    return e, [[P(Ka*(2*j/N-1)*(1-1e-7), Kb*i/nf) for j in range(N+1)] for i in range(1, nf)]
def fig64():
    T, sp = 10, 5; k = 21; X = lambda x: 340+x*k; Y = lambda y: 96+y*k; eq, co = _red(sp, T, 10, 5)
    s = f'<rect x="20" y="28" width="317" height="68" fill="{AG}" opacity=".6"/><rect x="343" y="86" width="317" height="10" fill="{AG}" opacity=".6"/><rect x="20" y="96" width="640" height="210" fill="#f1e6d4"/><clipPath id="c64"><rect x="20" y="96" width="640" height="210"/></clipPath><g clip-path="url(#c64)">'
    L = lambda l: [(X(max(-60, min(60, a))), Y(b)) for a, b in l]
    s += "".join(pol(L(l), "#c0392b", 1.5, 'stroke-dasharray="6 4"') for l in eq) + "".join(pol(L(l), AZ, 2) for l in co) + "</g>"
    s += f'<rect x="20" y="306" width="640" height="12" fill="#6f7982"/><rect x="336" y="14" width="8" height="{82+sp*k}" fill="{TI}"/>' + linea(20, 96, 660, 96, TI, 1.6) + linea(360, 29, 360, 85, "#c0392b", 1.5, FF) + linea(344, 28, 372, 28, "#9aa8b5", 1) + t(368, 62, "H", fill="#c0392b", font_weight=700)
    s += t(28, 82, "aguas arriba", font_size=12.5) + t(652, 80, "aguas abajo", "end", font_size=12.5) + linea(26, 340, 62, 340, AZ, 2) + t(70, 344, "líneas de corriente", font_size=12.5) + linea(230, 340, 266, 340, "#c0392b", 1.6, 'stroke-dasharray="6 4"') + t(274, 344, "equipotenciales", font_size=12.5) + t(652, 344, "base impermeable", "end", font_size=12.5)
    svg("t6/fig-6-4-red.svg", 680, 356, s, "Red de flujo bajo una tablestaca, con líneas de corriente y equipotenciales")

def fig65():
    s = ""
    for o, n, f, h in [(40, "Sin flujo", 0, 60), (270, "Descendente", -1, 120), (500, "Ascendente", 1, 22)]:
        s += f'<rect x="{o}" y="60" width="90" height="40" fill="{AG}" opacity=".7"/><rect x="{o}" y="100" width="90" height="110" fill="{TIE}"/><path d="M{o},40 V210 H{o+90} V40" fill="none" stroke="{TI}" stroke-width="2"/><path d="M{o+90},202 H{o+125} V{h}" fill="none" stroke="{AZ}" stroke-width="4"/>' + linea(o+90, 60, o+150, 60, "#9aa8b5", 1, 'stroke-dasharray="4 3"')
        if f: s += linea(o+45, 112 if f < 0 else 200, o+45, 200 if f < 0 else 112, "#fff", 4) + f'<polygon points="{o+45},{204 if f<0 else 106} {o+36},{190 if f<0 else 120} {o+54},{190 if f<0 else 120}" fill="#fff"/>' + linea(o+140, 61 if f < 0 else 23, o+140, 119 if f < 0 else 59, "#c0392b", 1.4, FF) + t(o+147, 94 if f < 0 else 44, "i·L", fill="#c0392b", font_weight=700)
        s += t(o+60, 234, n, "middle", font_weight=600) + t(o+60, 254, ["σ′ = γ′·L", "σ′ = (γ′ − i·γ<tspan dy='3' font-size='10'>w</tspan><tspan dy='-3'>)·L</tspan>", "σ′ = (γ′ + i·γ<tspan dy='3' font-size='10'>w</tspan><tspan dy='-3'>)·L</tspan>"][f], "middle", font_size=13)
    s += linea(22, 101, 22, 209, TI, 1.2, FF) + t(14, 160, "L", "end", font_weight=700)
    svg("t6/fig-6-5-columnas.svg", 700, 266, s, "Columna de suelo sin flujo, con flujo descendente y con flujo ascendente")

def fig66():
    s = f'<rect x="20" y="30" width="147" height="50" fill="{AG}" opacity=".6"/><rect x="20" y="80" width="150" height="160" fill="#ecd08a"/><rect x="170" y="120" width="160" height="120" fill="#ecd08a"/><rect x="178" y="120" width="40" height="80" fill="#c0392b" fill-opacity=".3" stroke="#c0392b" stroke-width="1.6" stroke-dasharray="5 3"/><rect x="20" y="240" width="310" height="10" fill="#6f7982"/><rect x="168" y="16" width="9" height="184" fill="{TI}"/><path d="M110,90 C110,228 200,250 205,206" fill="none" stroke="{AZ}" stroke-width="2.4" marker-end="url(#f)"/><path d="M60,90 C60,270 270,262 262,130" fill="none" stroke="{AZ}" stroke-width="2" marker-end="url(#f)"/>'
    s += linea(176, 112, 219, 112, TI, 1.1, FF) + t(198, 104, "s/2", "middle", font_size=12.5) + linea(232, 121, 232, 199, TI, 1.1, FF) + t(238, 166, "s") + t(175, 274, "Sifonamiento junto a una pantalla", "middle", font_weight=600)
    s += f'<rect x="380" y="60" width="300" height="130" fill="#b5874a"/><rect x="460" y="58" width="140" height="72" fill="#fff"/><path d="M460,130 Q530,108 600,130 V190 Q530,168 460,190 z" fill="#c98f4a" stroke="#c0392b" stroke-width="1.6"/><rect x="380" y="190" width="300" height="50" fill="#ecd08a"/><rect x="380" y="190" width="300" height="50" fill="{AG}" opacity=".45"/><path d="M460,190 Q530,168 600,190 z" fill="{AG}"/>' + "".join(linea(x, 226, x, 194, AZ, 2, F) for x in (480, 513, 547, 580))
    s += linea(380, 60, 460, 60, TI, 1.5) + linea(600, 60, 680, 60, TI, 1.5) + linea(460, 60, 460, 130, TI, 1.5) + linea(600, 60, 600, 130, TI, 1.5) + f'<rect x="640" y="36" width="8" height="170" fill="#fff" stroke="{TI}"/><rect x="641" y="78" width="6" height="127" fill="{AZ}"/>' + t(420, 120, "arcilla", "middle", fill="#fff") + t(420, 222, "arena", "middle") + t(530, 274, "Levantamiento del fondo por subpresión", "middle", font_weight=600)
    svg("t6/fig-6-6-roturas.svg", 700, 286, s, "Sifonamiento junto a una pantalla y levantamiento del fondo de una excavación")

def fig67():
    h, d, al = 110, 478, math.radians(27); a = d/math.cos(al)-math.sqrt((d/math.cos(al))**2-(h/math.sin(al))**2); xp, yb = 640, 210
    crx, cry = xp-150/math.tan(al), yb-150; lx = crx-40; m = 1/math.tan(al); xA = lx-150*m+ (110)*m
    s = f'<polygon points="{lx-150*m:.1f},{yb} {lx:.1f},{cry} {crx:.1f},{cry} {xp},{yb}" fill="#dcc19a" stroke="{TI}" stroke-width="1.5"/><polygon points="10,{yb} 10,{yb-h} {xA:.1f},{yb-h} {lx-150*m:.1f},{yb}" fill="{AG}" opacity=".7"/><rect x="10" y="{yb}" width="680" height="12" fill="#6f7982"/>'
    ya, xa = a*math.sin(al), a*math.cos(al); x0 = d; c = (h*h-ya*ya)/(d-xa); y = lambda x: math.sqrt(ya*ya+c*(x-xa)); q = [(xp-x, yb-y(x)) for x in [xa+(xp-xA-45-xa)*i/60 for i in range(61)]]; w = [(xp-x, yb-y(x)) for x in [xp-xA-45+(d-xp+xA+45)*i/30 for i in range(31)]]; e0 = q[-1]; q += [((1-u)**2*e0[0]+2*u*(1-u)*(xA+9)+u*u*xA, (1-u)**2*e0[1]+2*u*(1-u)*(yb-h+8)+u*u*(yb-h)) for u in [i/10 for i in range(1, 10)]]
    zona = [(xA, yb-h)]+q[::-1]+[(xp, yb), (lx-150*m, yb)]; s += f'<polygon points="{" ".join(f"{u:.1f},{v:.1f}" for u, v in zona)}" fill="{AG}" opacity=".35"/>' + pol([(xA, yb-h)]+q[::-1], AZ, 2.6) + pol(w, AZ, 1.5, 'stroke-dasharray="5 4"') + linea(xp-d, yb-h-14, xA, yb-h-14, TI, 1.1, FF) + t(xp-d-6, yb-h-24, "0,3 Δ", font_size=12.5)
    s += linea(xp-d, yb-h, xp-d, yb, TI, 1.1, FF) + t(xp-d-8, yb-h/2+14, "h", "end", font_weight=700) + linea(xp-d, yb+28, xp, yb+28, TI, 1.1, FF) + t(xp-d/2, yb+46, "d", "middle", font_weight=700) + linea(xp+8, yb-8, xp-xa+9, yb-ya-14, "#c0392b", 1.5, FF) + t(xp-xa/2+20, yb-ya/2-18, "a", fill="#c0392b", font_weight=700) + t(xp-58, yb-9, "α") + linea(470, 70, 440, yb-y(xp-440)-2, AZ, 1) + t(476, 68, "línea de saturación", fill=AZ, font_size=12.5)
    svg("t6/fig-6-7-presa.svg", 700, 262, s, "Línea de saturación en una presa homogénea de tierra")

for f in (fig1, fig2, fig3, fig4, fig5, fig6, fig8, fig21, fig22, fig23, fig24, fig25, fig71, fig72, fig73, fig74, fig31, fig32, fig41, fig42, fig43, fig51, fig52, fig53, fig54, fig55, fig61, fig62, fig63, fig64, fig65, fig66, fig67): f()
