// Dibujos del Tema 6 de placas: líneas de rotura en planta y figuras.
import { COLOR } from "./dibujo.js";
import { f, abrir, poli, linea, texto, flecha } from "./dibujo-placas.js";
import { ROTURA } from "./datos-rotura.js";

const G = COLOR.linea, S = COLOR.suave, CUR = 'font-style="italic"', MED = 'text-anchor="middle"', NEG = 'font-weight="600"';
const recta = (p, q, extra) => `<line x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}" ${extra}/>`;
const POS = `stroke="${COLOR.trac}" stroke-width="2.8" stroke-linecap="round"`, NGT = `stroke="${COLOR.comp}" stroke-width="2.8" stroke-dasharray="8 5"`;

// Borde de p a q con el símbolo del apoyo por fuera (el interior queda a la izquierda de p → q)
function borde(p, q, tipo) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [-t[1], t[0]], h = 8;
  if (tipo === "libre") return recta(p, q, `stroke="${G}" stroke-width="1"`);
  let s = ""; const N = Math.max(3, Math.round(L / 11));
  for (let i = 0; i < N; i++) {
    const c = [p[0] + (t[0] * L * (i + 0.5)) / N, p[1] + (t[1] * L * (i + 0.5)) / N], a = [c[0] - t[0] * 4, c[1] - t[1] * 4], b = [c[0] + t[0] * 4, c[1] + t[1] * 4], e = (v) => [v[0] + n[0] * h, v[1] + n[1] * h];
    s += recta(a, e(b), `stroke="${S}"`) + (tipo === "empotrado" ? recta(b, e(a), `stroke="${S}"`) : "");
  }
  return s + recta(p, q, `stroke="${G}" stroke-width="1.8"`);
}

// Planta de una losa a × b con su mecanismo. bordes: { x0, xa, y0, yb }; pos: líneas positivas [[x, y], [x, y]]
export function plantaRotura({ a, b, bordes, pos, titulo = "", ancho = 340 }) {
  const mx = 40, my = 44, esc = Math.min((ancho - 2 * mx) / a, 250 / b), Lx = a * esc, Ly = b * esc, x0 = (ancho - Lx) / 2, H = Ly + my + 52, P = (p) => [x0 + p[0] * esc, my + p[1] * esc];
  const c = [P([0, 0]), P([a, 0]), P([a, b]), P([0, b])];
  let s = abrir(ancho, H, 12, "Planta de la losa con las líneas de rotura") + texto(ancho / 2, 16, titulo, `${MED} ${NEG}`) + poli(c, `fill="${COLOR.elast}" stroke="none"`);
  s += borde(c[1], c[0], bordes.y0) + borde(c[2], c[1], bordes.xa) + borde(c[3], c[2], bordes.yb) + borde(c[0], c[3], bordes.x0);
  const m = 5, ng = { y0: [[c[0][0], c[0][1] + m], [c[1][0], c[1][1] + m]], yb: [[c[3][0], c[3][1] - m], [c[2][0], c[2][1] - m]], x0: [[c[0][0] + m, c[0][1]], [c[3][0] + m, c[3][1]]], xa: [[c[1][0] - m, c[1][1]], [c[2][0] - m, c[2][1]]] };
  for (const k of Object.keys(ng)) if (bordes[k] === "empotrado") s += recta(...ng[k], NGT);
  for (const [p, q] of pos) if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) s += recta(P(p), P(q), POS);
  s += flecha([[x0, my - 16], [x0 + 32, my - 16]], S, 1.1, 6) + texto(x0 + 36, my - 12, "x") + flecha([[x0 - 18, my], [x0 - 18, my + 32]], S, 1.1, 6) + texto(x0 - 21, my + 45, "y");
  const y = H - 12, w = ancho / 2;
  return s + recta([w - 128, y - 4], [w - 104, y - 4], POS) + texto(w - 98, y, "positiva") + recta([w + 6, y - 4], [w + 34, y - 4], NGT) + texto(w + 40, y, "negativa") + "</svg>";
}

// Polígono regular de n lados (0 = círculo). modo: "piramide" o "abanico"
export function plantaPoligono({ n, empotrado, modo, puntual, ancho = 320 }) {
  const N = n || 72, c = ancho / 2, R0 = 104, R = n ? R0 / Math.max(1, 0.94 / Math.cos(Math.PI / n) * 0.9) : R0, r = n ? R * 0.92 : R, H = ancho + 34, cy = 28 + ancho / 2 - 6;
  const rc = n ? r / Math.cos(Math.PI / N) : R, k = rc > 128 ? 128 / rc : 1, V = Array.from({ length: N }, (_, i) => { const t = Math.PI / 2 + Math.PI / N + (2 * Math.PI * i) / N; return [c + k * rc * Math.cos(t), cy + k * rc * Math.sin(t)]; });
  let s = abrir(ancho, H, 12, "Planta de una losa poligonal con las líneas de rotura") + poli(V, `fill="${COLOR.elast}" stroke="none"`);
  for (let i = 0; i < N; i++) s += borde(V[(i + 1) % N], V[i], empotrado ? "empotrado" : "apoyado");
  const cir = (ra, extra) => `<circle cx="${c}" cy="${cy}" r="${f(ra)}" fill="none" ${extra}/>`, ri = k * r;
  if (modo === "abanico") {
    const ra = ri * 0.62; for (let i = 0; i < 20; i++) { const t = (2 * Math.PI * i) / 20; s += recta([c, cy], [c + ra * Math.cos(t), cy + ra * Math.sin(t)], `stroke="${COLOR.trac}" stroke-width="1.6"`); }
    s += cir(ra, NGT);
  } else {
    const paso = n ? 1 : 4; for (let i = 0; i < N; i += paso) s += recta([c, cy], V[i], n ? POS : `stroke="${COLOR.trac}" stroke-width="1.6"`);
    if (empotrado) s += n ? poli(V.map((v) => [c + (v[0] - c) * 0.95, cy + (v[1] - cy) * 0.95]), `fill="none" ${NGT}`) : cir(ri * 0.95, NGT);
  }
  if (n && modo !== "abanico") s += cir(ri, `stroke="${S}" stroke-dasharray="3 4"`);
  if (puntual) s += `<circle cx="${c}" cy="${cy}" r="6" fill="${COLOR.acento}" stroke="#fff" stroke-width="1.5"/><text x="${c + 10}" y="${cy - 8}" fill="${G}" stroke="#fff" stroke-width="3" paint-order="stroke" ${NEG}>P</text>`;
  const y = H - 10; return s + recta([c - 128, y - 4], [c - 104, y - 4], POS) + texto(c - 98, y, "positiva") + recta([c + 6, y - 4], [c + 34, y - 4], NGT) + texto(c + 40, y, "negativa") + "</svg>";
}

// (a) mecanismo y ejes de giro; (b) criterio escalonado de Johansen
export function figuraMecanismo() {
  const W = 700, H = 270; let s = abrir(W, H, 13, "Mecanismo de una losa y criterio de rotura de Johansen");
  const x0 = 40, y0 = 34, A = 270, B = 160, c = [[x0, y0], [x0 + A, y0], [x0 + A, y0 + B], [x0, y0 + B]], p = [x0 + 88, y0 + B / 2], q = [x0 + A - 88, y0 + B / 2];
  s += poli(c, `fill="${COLOR.elast}" stroke="none"`) + borde(c[1], c[0], "apoyado") + borde(c[2], c[1], "apoyado") + borde(c[3], c[2], "apoyado") + borde(c[0], c[3], "apoyado");
  s += recta(c[0], p, POS) + recta(c[3], p, POS) + recta(c[1], q, POS) + recta(c[2], q, POS) + recta(p, q, POS);
  const n = (x, y, t) => `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${G}"/><text x="${x}" y="${y + 4.5}" ${MED} fill="${G}">${t}</text>`;
  s += n(x0 + A / 2, y0 + 32, "1") + n(x0 + A - 30, y0 + B / 2, "2") + n(x0 + A / 2, y0 + B - 32, "3") + n(x0 + 30, y0 + B / 2, "4") + texto(x0 + A / 2, y0 + B / 2 - 7, "δ = 1", MED);
  s += texto(x0 + A / 2, H - 34, "(a) Losa apoyada: cuatro regiones rígidas", `${MED} ${NEG}`) + texto(x0 + A / 2, H - 15, "Cada una gira alrededor de su apoyo", `${MED} font-size="12"`);
  // (b)
  const X = 400, Y = 24, L = 250, HH = 178; s += `<rect x="${X}" y="${Y}" width="${L}" height="${HH}" fill="${COLOR.elast}"/>`;
  for (let i = 1; i < 6; i++) s += recta([X, Y + (HH * i) / 6], [X + L, Y + (HH * i) / 6], `stroke="${S}" stroke-width="1.2"`);
  for (let i = 1; i < 8; i++) s += recta([X + (L * i) / 8, Y], [X + (L * i) / 8, Y + HH], `stroke="${S}" stroke-width="1.2"`);
  const a = [X + 26, Y + HH - 14], b = [X + L - 26, Y + 16], N = 6, e = []; for (let i = 0; i < N; i++) { const u = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], v = u(i / N), w = u((i + 1) / N); e.push(v, [w[0], v[1]]); } e.push(b);
  s += linea(e, `stroke="${COLOR.acento}" stroke-width="1.8"`) + recta(a, b, POS);
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(b[0] - a[0], b[1] - a[1]), no = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d];
  s += flecha([m, [m[0] + no[0] * 52, m[1] + no[1] * 52]], G, 1.6, 8) + texto(m[0] + no[0] * 52 - 10, m[1] + no[1] * 52 - 3, "n", CUR);
  s += recta(m, [m[0] - 66, m[1]], `stroke="${G}" stroke-dasharray="4 3"`) + linea(Array.from({ length: 13 }, (_, i) => { const t = Math.PI + (Math.atan2(-no[1], -no[0]) * i) / 12; return [m[0] + 34 * Math.cos(t), m[1] + 34 * Math.sin(t)]; }), `stroke="${G}"`) + texto(m[0] - 50, m[1] - 8, "α", CUR);
  s += texto(X + L + 6, Y + HH / 2 + 4, "m_x") + texto(X + L / 2, Y - 8, "m_y", MED) + texto(X + L / 2, H - 34, "(b) Línea de rotura y armadura", `${MED} ${NEG}`) + texto(X + L / 2, H - 15, "Los escalones (naranja) cortan las barras en ángulo recto", `${MED} font-size="12"`);
  return s + "</svg>";
}

// Cuatro mecanismos con las reglas de trazado
export function figuraReglas() {
  const W = 720, H = 216; let s = abrir(W, H, 12, "Mecanismos típicos de losas con distintos apoyos");
  const caja = (x, A, B, t, sub, bd, pos, ng = [], extra = "") => {
    const y = 26 + (130 - B) / 2, P = (u, v) => [x + u * A, y + v * B], c = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
    s += poli(c, `fill="${COLOR.elast}" stroke="none"`) + borde(c[1], c[0], bd[0]) + borde(c[2], c[1], bd[1]) + borde(c[3], c[2], bd[2]) + borde(c[0], c[3], bd[3]);
    for (const l of ng) s += recta(P(l[0], l[1]), P(l[2], l[3]), NGT); for (const l of pos) s += recta(P(l[0], l[1]), P(l[2], l[3]), POS);
    s += extra.replace(/@(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)/g, (_, u, v) => { const p = P(+u, +v); return `cx="${f(p[0])}" cy="${f(p[1])}"`; }) + texto(x + A / 2, 182, t, `${MED} ${NEG}`) + texto(x + A / 2, 200, sub, `${MED} font-size="11"`);
  };
  const ap = "apoyado", em = "empotrado", li = "libre";
  caja(22, 140, 100, "Un borde empotrado", "El vértice se aleja de él", [ap, ap, ap, em], [[0, 0, 0.42, 0.5], [0, 1, 0.42, 0.5], [1, 0, 0.7, 0.5], [1, 1, 0.7, 0.5], [0.42, 0.5, 0.7, 0.5]], [[0.035, 0, 0.035, 1]]);
  caja(204, 140, 100, "Un borde libre", "Las líneas llegan hasta él", [ap, ap, li, ap], [[0, 0, 0.5, 0.65], [1, 0, 0.5, 0.65], [0.5, 0.65, 0.5, 1]]);
  caja(386, 130, 120, "Dos bordes y un pilar", "Un eje (naranja) pasa por el pilar", [ap, li, li, ap], [[0, 0, 0.5, 0.5], [0.5, 0.5, 1, 0.3077], [0.5, 0.5, 0.3077, 1]], [], `<circle @0.9,0.9 r="6" fill="${G}"/>`);
  { const x = 386, A = 130, y = 31; s += recta([x + 0.74 * A, y + 1.06 * 120], [x + 1.06 * A, y + 0.74 * 120], `stroke="${COLOR.acento}" stroke-width="1.6" stroke-dasharray="7 3 2 3"`); }
  caja(558, 140, 100, "Dos bordes opuestos", "Como una viga", [li, ap, li, ap], [[0.5, 0, 0.5, 1]]);
  return s + "</svg>";
}

// Mecanismos encontrados por programación lineal
export function figuraAutomatica(cargas) {
  const W = 720, H = 300, L = 200, y0 = 30; let s = abrir(W, H, 12, "Mecanismos de una losa cuadrada encontrados por programación lineal");
  [["apoyada", "Apoyada, m′ = m", "apoyado"], ["sinSuperior", "Apoyada, m′ = 0", "apoyado"], ["empotrada", "Empotrada, m′ = m", "empotrado"]].forEach(([k, t, tipo], i) => {
    const x = 24 + i * 238, P = (u, v) => [x + u * L, y0 + (1 - v) * L], c = [P(0, 1), P(1, 1), P(1, 0), P(0, 0)];
    s += poli(c, `fill="${COLOR.elast}" stroke="none"`) + borde(c[1], c[0], tipo) + borde(c[2], c[1], tipo) + borde(c[3], c[2], tipo) + borde(c[0], c[3], tipo);
    for (const [a, b, d, e, g] of ROTURA[k]) s += recta(P(a, b), P(d, e), `stroke="${g > 0 ? COLOR.trac : COLOR.comp}" stroke-width="${f(0.6 + 3 * Math.sqrt(Math.abs(g)))}" stroke-linecap="round"`);
    s += texto(x + L / 2, y0 + L + 30, t, `${MED} ${NEG}`) + texto(x + L / 2, y0 + L + 48, `q = ${cargas[i]} m/a²`, MED);
  });
  return s + "</svg>";
}
