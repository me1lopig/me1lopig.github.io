// Dibujos SVG del Bloque II (placas): superficies en perspectiva, mapas de color,
// diagramas en el espesor y figuras del Tema 1. Devuelven cadenas SVG, sin dependencias.
import { COLOR } from "./dibujo.js";
import { nc } from "./formato.js";
import { extremos, tensionFlexion, tensionCortante } from "./placas.js";

export const f = (x) => (Math.round(x * 100) / 100).toString();
export const abrir = (W, H, tam = 13, alt = "") =>
  `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px" xmlns="http://www.w3.org/2000/svg" font-family="Source Sans 3, sans-serif" font-size="${tam}"${alt ? ` role="img" aria-label="${alt}"` : ""}><rect width="${W}" height="${H}" fill="#fff"/>`;
export const poli = (ps, extra) => `<polygon points="${ps.map((p) => p.map(f).join(",")).join(" ")}" ${extra}/>`;
export const linea = (ps, extra) => `<polyline points="${ps.map((p) => p.map(f).join(",")).join(" ")}" fill="none" ${extra}/>`;
// los subíndices se escriben «M_x» o «τ_xy»
const sub = (t) => `<tspan dy="3" font-size="75%">${t}</tspan><tspan dy="-3">&#8203;</tspan>`;
export const texto = (x, y, t, extra = "") => `<text x="${f(x)}" y="${f(y)}" fill="${COLOR.linea}" ${extra}>${t.replace(/_([a-zθ]+)/g, (_, i) => sub(i))}</text>`;

// Punta de flecha en el último punto de una línea
export function flecha(ps, color, grosor = 1.6, tam = 7, extra = "") {
  const [x1, y1] = ps[ps.length - 1];
  let k = ps.length - 2;
  while (k > 0 && Math.hypot(x1 - ps[k][0], y1 - ps[k][1]) < tam * 0.8) k--;
  const t = Math.atan2(y1 - ps[k][1], x1 - ps[k][0]);
  const p = (d, s) => [x1 - d * Math.cos(t) + s * Math.sin(t), y1 - d * Math.sin(t) - s * Math.cos(t)];
  const cuerpo = [...ps.slice(0, -1).filter((q) => Math.hypot(x1 - q[0], y1 - q[1]) > tam * 0.6), p(tam * 0.7, 0)];
  return linea(cuerpo, `stroke="${color}" stroke-width="${grosor}" ${extra}`) + poli([[x1, y1], p(tam, tam * 0.42), p(tam, -tam * 0.42)], `fill="${color}"`);
}

// Perspectiva del bloque: x hacia abajo a la derecha, y hacia abajo a la izquierda, z hacia abajo
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
export const perspectiva = (cx, cy, esc, escZ = esc) => (x, y, z = 0) => [cx + (x - y) * C30 * esc, cy + (x + y) * S30 * esc + z * escZ];

// --- escalas de color ----------------------------------------------------------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, t) => "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
const NEUTRO = "#f2f3f5", AZUL = ["#9cc0e8", "#2f6db5", "#173f70"], ROJO = ["#eda79f", "#c0392b", "#74190f"];
const rampa = (r, t) => (t < 1 / 3 ? mezcla(NEUTRO, r[0], 3 * t) : t < 2 / 3 ? mezcla(r[0], r[1], 3 * t - 1) : mezcla(r[1], r[2], 3 * t - 2));
// valor entre −1 y 1: azul si es negativo, rojo si es positivo, gris claro en cero
export const colorDivergente = (t) => (t < 0 ? rampa(AZUL, Math.min(1, -t)) : rampa(ROJO, Math.min(1, t)));
export const colorSecuencial = (t) => rampa(AZUL, Math.max(0, Math.min(1, t)));

export function escalaDe(m, secuencial = false) {
  const e = extremos(m), cero = e.abs < 1e-12 ? 1 : e.abs;
  const uni = e.min >= -1e-9 * cero;
  return { ...e, uni, color: (v) => (e.abs < 1e-12 ? NEUTRO : uni && secuencial ? colorSecuencial(v / cero) : colorDivergente(v / cero)) };
}

export function leyenda(x, y, ancho, esc, unidad, d) {
  const n = 40, lo = esc.uni ? 0 : -esc.abs, hi = esc.abs;
  let s = "";
  if (esc.abs < 1e-9) return texto(x + ancho / 2, y + 10, "valor nulo en toda la placa", 'text-anchor="middle"');
  for (let i = 0; i < n; i++) s += `<rect x="${f(x + (i * ancho) / n)}" y="${y}" width="${f(ancho / n + 0.6)}" height="10" fill="${esc.color(lo + ((i + 0.5) * (hi - lo)) / n)}"/>`;
  s += `<rect x="${x}" y="${y}" width="${ancho}" height="10" fill="none" stroke="${COLOR.suave}" stroke-width="0.7"/>`;
  s += texto(x, y + 24, nc(lo, d), 'text-anchor="middle"') + texto(x + ancho, y + 24, nc(hi, d), 'text-anchor="middle"');
  s += texto(x + ancho / 2, y + 24, unidad, 'text-anchor="middle"');
  return s;
}

// Mapa en planta: x hacia la derecha, y hacia abajo (z entra en el papel)
export function mapaColor(m, a, b, { titulo = "", unidad = "", dec = 2, ancho = 320, marcar = true, secuencial = false, tenue = null, marcas = [] } = {}) {
  const W = ancho, mx = 34, my = 40, esc = Math.min((W - 2 * mx) / a, 250 / b);
  const Lx = a * esc, Ly = b * esc, x0 = (W - Lx) / 2, y0 = my, H = Ly + my + 52;
  const e = escalaDe(m, secuencial), ny = m.length - 1, nx = m[0].length - 1, dx = Lx / nx, dy = Ly / ny;
  let s = abrir(W, H, 12, `Mapa de ${titulo.replace("_", "")}`) + texto(W / 2, 16, titulo, 'text-anchor="middle" font-weight="600"');
  for (let r = 0; r < ny; r++) for (let k = 0; k < nx; k++) {
    const v = (m[r][k] + m[r][k + 1] + m[r + 1][k] + m[r + 1][k + 1]) / 4;
    s += `<rect x="${f(x0 + k * dx)}" y="${f(y0 + r * dy)}" width="${f(dx + 0.5)}" height="${f(dy + 0.5)}" fill="${e.color(v)}"${tenue && tenue(((k + 0.5) * a) / nx, ((r + 0.5) * b) / ny) ? ' fill-opacity="0.22"' : ""}><title>x = ${nc(((k + 0.5) * a) / nx, 2)} m, y = ${nc(((r + 0.5) * b) / ny, 2)} m: ${nc(v, dec)} ${unidad}</title></rect>`;
  }
  s += `<rect x="${f(x0)}" y="${f(y0)}" width="${f(Lx)}" height="${f(Ly)}" fill="none" stroke="${COLOR.linea}" stroke-width="1.2"/>`;
  s += flecha([[x0, y0 - 9], [x0 + 34, y0 - 9]], COLOR.suave, 1.1, 6) + texto(x0 + 38, y0 - 5, "x") + flecha([[x0 - 9, y0], [x0 - 9, y0 + 34]], COLOR.suave, 1.1, 6) + texto(x0 - 12, y0 + 46, "y");
  // marcas: { tipo: "parche", x, y, u, v }, { tipo: "punto", x, y, t } o { tipo: "linea", x1, y1, x2, y2 }
  for (const q of marcas) {
    const X = (v) => f(x0 + v * esc), Y = (v) => f(y0 + v * esc);
    if (q.tipo === "parche") s += `<rect x="${X(q.x - q.u / 2)}" y="${Y(q.y - q.v / 2)}" width="${f(q.u * esc)}" height="${f(q.v * esc)}" fill="none" stroke="${COLOR.linea}" stroke-width="1.3" stroke-dasharray="4 3"/>`;
    if (q.tipo === "linea") s += `<line x1="${X(q.x1)}" y1="${Y(q.y1)}" x2="${X(q.x2)}" y2="${Y(q.y2)}" stroke="${COLOR.linea}" stroke-width="1.6"/>`;
    if (q.tipo === "punto") s += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="3.5" fill="${COLOR.acento}" stroke="#fff"/>` + (q.t ? `<text x="${f(x0 + q.x * esc + 7)}" y="${f(y0 + q.y * esc - 5)}" fill="${COLOR.linea}" stroke="#fff" stroke-width="3" paint-order="stroke" font-weight="600">${q.t}</text>` : "");
  }
  if (marcar && e.max - e.min > 1e-6 * e.abs) {
    // señala dónde se alcanza el máximo en valor absoluto (puede haber varios puntos)
    const puntos = [];
    m.forEach((fila, r) => fila.forEach((v, k) => { if (Math.abs(v) > e.abs * (1 - 1e-6)) puntos.push([r, k]); }));
    if (puntos.length <= 4) for (const [r, k] of puntos) {
      const c = `cx="${f(x0 + k * dx)}" cy="${f(y0 + r * dy)}" r="5" fill="none"`;
      s += `<circle ${c} stroke="#fff" stroke-width="3.5"/><circle ${c} stroke="${COLOR.linea}" stroke-width="1.6"/>`;
    }
  }
  return s + leyenda(W / 2 - 80, y0 + Ly + 14, 160, e, unidad, dec) + "</svg>";
}

// Superficie deformada en perspectiva. w: malla de flechas; la altura se exagera hasta
// `realce` veces el lado mayor
export function superficie3D(w, a, b, { titulo = "", unidad = "mm", dec = 2, realce = 0.22, ancho = 380, tenue = null } = {}) {
  const ny = w.length - 1, nx = w[0].length - 1, L = Math.max(a, b), W = ancho;
  const esc = (W - 84) / ((a + b) * C30), e = escalaDe(w, true), kz = e.abs < 1e-12 ? 0 : (realce * L) / e.abs;
  const arriba = Math.max(0, -e.min * kz) * esc;
  const cy = 34 + arriba, alto = (a + b) * S30 * esc;
  const P = perspectiva(42 + b * C30 * esc, cy, esc), bajo = Math.max(...w.map((fl, i) => Math.max(...fl.map((v, j) => P((j * a) / nx, (i * b) / ny, v * kz)[1])))), H = Math.max(cy + alto + 16, bajo + 8) + 46;
  let s = abrir(W, H, 12, "Superficie deformada en perspectiva") + (titulo ? texto(W / 2, 16, titulo, 'text-anchor="middle" font-weight="600"') : "");
  const borde = [[0, 0], [a, 0], [a, b], [0, b]].map(([x, y]) => P(x, y));
  s += poli(borde, `fill="none" stroke="${COLOR.suave}" stroke-dasharray="4 3"`);
  const celdas = [];
  for (let r = 0; r < ny; r++) for (let k = 0; k < nx; k++) celdas.push([r, k]);
  celdas.sort((p, q) => (p[1] / nx) * a + (p[0] / ny) * b - (q[1] / nx) * a - (q[0] / ny) * b);
  for (const [r, k] of celdas) {
    const pt = (i, j) => P((j * a) / nx, (i * b) / ny, w[i][j] * kz);
    const v = (w[r][k] + w[r][k + 1] + w[r + 1][k] + w[r + 1][k + 1]) / 4;
    s += poli([pt(r, k), pt(r, k + 1), pt(r + 1, k + 1), pt(r + 1, k)], `fill="${e.color(v)}" stroke="#fff" stroke-width="0.5" stroke-opacity="0.75"${tenue && tenue(((k + 0.5) * a) / nx, ((r + 0.5) * b) / ny) ? ' fill-opacity="0.25"' : ""}`);
  }
  const ex = P(a, 0), ex2 = P(a + L * 0.09, 0), ey = P(0, b), ey2 = P(0, b + L * 0.09);
  s += flecha([ex, ex2], COLOR.linea, 1.1, 6) + texto(ex2[0] + 3, ex2[1] + 8, "x") + flecha([ey, ey2], COLOR.linea, 1.1, 6) + texto(ey2[0] - 9, ey2[1] + 8, "y");
  return s + leyenda(W / 2 - 80, H - 32, 160, e, unidad, dec) + "</svg>";
}

// Diagramas en el espesor de σx, σy, τxy y τxz. Esfuerzos en kN y m; h en mm
export function dibujoEspesor({ Mx, My, Mxy, Qx, h }) {
  const W = 660, H = 270, y0 = 52, alto = 150, hm = h / 1000;
  const Y = (t) => y0 + (t + 0.5) * alto;                       // t = z/h
  const series = [
    [`σ_x`, (t) => tensionFlexion(Mx, hm, t * hm) / 1000], [`σ_y`, (t) => tensionFlexion(My, hm, t * hm) / 1000],
    [`τ_xy`, (t) => tensionFlexion(Mxy, hm, t * hm) / 1000], [`τ_xz`, (t) => tensionCortante(Qx, hm, t * hm) / 1000],
  ];
  const sMax = Math.max(1e-9, ...series.slice(0, 3).map(([, g]) => Math.abs(g(0.5)))), tMax = Math.max(1e-9, Math.abs(series[3][1](0)));
  const amp = 52, x = (i) => 142 + i * 143;
  let s = abrir(W, H, 13, "Distribución de tensiones en el espesor");
  s += `<rect x="28" y="${y0}" width="34" height="${alto}" fill="${COLOR.elast}" stroke="${COLOR.linea}"/>`;
  s += `<line x1="18" x2="${W - 14}" y1="${Y(0)}" y2="${Y(0)}" stroke="${COLOR.suave}" stroke-dasharray="7 4"/>`;
  s += flecha([[14, Y(0)], [14, Y(0) + 40]], COLOR.linea, 1.2, 6) + texto(10, Y(0) + 54, "z") + texto(45, y0 - 10, `h = ${nc(h, 0)} mm`, 'text-anchor="middle" font-size="12"');
  series.forEach(([nombre, g], i) => {
    const c = x(i), max = i < 3 ? sMax : tMax, X = (v) => c + (v / max) * amp, n = 40;
    const tramo = (signo) => {
      const ps = Array.from({ length: n + 1 }, (_, k) => { const t = -0.5 + k / n, v = g(t); return [X(signo * v > 0 ? v : 0), Y(t)]; });
      return [[c, Y(-0.5)], ...ps, [c, Y(0.5)]];
    };
    s += poli(tramo(1), `fill="${COLOR.tracClaro}" stroke="${COLOR.trac}"`) + poli(tramo(-1), `fill="${COLOR.compClaro}" stroke="${COLOR.comp}"`);
    s += `<line x1="${c}" x2="${c}" y1="${Y(-0.5)}" y2="${Y(0.5)}" stroke="${COLOR.linea}"/>` + texto(c, y0 - 26, nombre, 'text-anchor="middle" font-weight="600" font-size="15"');
    if (i < 3) {
      s += texto(c, Y(-0.5) - 6, nc(g(-0.5), 2), 'text-anchor="middle" font-size="12"') + texto(c, Y(0.5) + 16, nc(g(0.5), 2) + " MPa", 'text-anchor="middle" font-size="12"');
    } else s += texto(c, Y(0.5) + 16, `máx. ${nc(g(0), 2)} MPa`, 'text-anchor="middle" font-size="12"');
  });
  s += texto(W / 2, H - 22, "Rojo: positivo (tracción en σ). Azul: negativo (compresión en σ).", `text-anchor="middle" font-size="12"`);
  return s + texto(W / 2, H - 6, "La escala de τ_xz es propia: suele ser mucho menor que las demás.", 'text-anchor="middle" font-size="12"') + "</svg>";
}

// --- figuras del Tema 1 ----------------------------------------------------------

// Placa en perspectiva: plano medio, espesor, carga y ejes
export function figuraPlaca() {
  const W = 600, H = 300, a = 3, b = 3.4, h = 0.34, P = perspectiva(318, 60, 60);
  let s = abrir(W, H, 14, "Placa de lados a y b y espesor h con carga q normal a su plano medio");
  const cara = (z) => [P(0, 0, z), P(a, 0, z), P(a, b, z), P(0, b, z)];
  s += poli([P(a, 0, -h / 2), P(a, b, -h / 2), P(a, b, h / 2), P(a, 0, h / 2)], `fill="#dfe7ef" stroke="${COLOR.linea}"`);
  s += poli([P(0, b, -h / 2), P(a, b, -h / 2), P(a, b, h / 2), P(0, b, h / 2)], `fill="#cdd9e5" stroke="${COLOR.linea}"`);
  s += poli(cara(-h / 2), `fill="${COLOR.elast}" stroke="${COLOR.linea}"`);
  s += linea([P(0, b, 0), P(a, b, 0), P(a, 0, 0)], `stroke="${COLOR.trac}" stroke-width="1.6" stroke-dasharray="6 3"`);
  // carga
  for (const x of [0.4, 1.13, 1.86, 2.6]) for (const y of [0.45, 1.28, 2.12, 2.95]) { const [u, v] = P(x, y, -h / 2); s += flecha([[u, v - 26], [u, v]], COLOR.comp, 1.3, 6); }
  s += texto(P(0.9, 0, 0)[0] + 20, P(0.9, 0, 0)[1] - 34, "q(x, y)", `font-style="italic"`);
  // ejes, desde la esquina del plano medio
  const O = P(0, 0, 0), X1 = P(a * 1.22, 0, 0), Y1 = P(0, b * 1.18, 0);
  s += flecha([P(a, 0, 0), X1], COLOR.linea, 1.4, 8) + texto(X1[0] + 6, X1[1] + 6, "x", 'font-style="italic"');
  s += flecha([P(0, b, 0), Y1], COLOR.linea, 1.4, 8) + texto(Y1[0] - 14, Y1[1] + 6, "y", 'font-style="italic"');
  const zx = 560; s += flecha([[zx, 40], [zx, 88]], COLOR.linea, 1.4, 8) + texto(zx + 8, 88, "z, w", 'font-style="italic"');
  // espesor y rótulos
  const e1 = P(a, b, -h / 2), e2 = P(a, b, h / 2);
  s += linea([[e1[0] + 3, e2[1] + 5], [e1[0] + 46, e2[1] + 16]], `stroke="${COLOR.suave}"`) + texto(e1[0] + 50, e2[1] + 22, "espesor h");
  const pm = P(0.9, b, 0); s += linea([pm, [pm[0] - 34, pm[1] + 36]], `stroke="${COLOR.trac}"`) + texto(pm[0] - 40, pm[1] + 52, "plano medio (z = 0)", 'text-anchor="middle"');
  return s + "</svg>";
}

// Giro de la normal: u = −z ∂w/∂x (corte en el plano x–z)
export function figuraNormal() {
  const W = 620, H = 300, h = 56, L = 470, x0 = 60, zA = 62;
  const w = (x) => 92 * Math.sin((Math.PI * x) / L) ** 1, dw = (x) => (92 * Math.PI / L) * Math.cos((Math.PI * x) / L);
  let s = abrir(W, H, 14, "Una normal al plano medio sigue recta y normal al plano medio deformado, y gira un ángulo igual a la pendiente");
  s += `<rect x="${x0}" y="${zA - h / 2}" width="${L}" height="${h}" fill="none" stroke="${COLOR.suave}" stroke-dasharray="4 3"/>`;
  s += `<line x1="${x0}" x2="${x0 + L}" y1="${zA}" y2="${zA}" stroke="${COLOR.suave}" stroke-dasharray="9 4 2 4"/>`;
  const pt = (x, z) => { const m = dw(x), n = Math.hypot(1, m); return [x0 + x - (z * m) / n, zA + 60 + w(x) + z / n]; };
  const xs = Array.from({ length: 61 }, (_, i) => (i * L) / 60);
  s += poli([...xs.map((x) => pt(x, -h / 2)), ...xs.slice().reverse().map((x) => pt(x, h / 2))], `fill="${COLOR.elast}" stroke="${COLOR.linea}" stroke-width="1.3"`);
  s += linea(xs.map((x) => pt(x, 0)), `stroke="${COLOR.trac}" stroke-width="1.5" stroke-dasharray="6 3"`);
  const xA = 105, z = 21;
  // normal inicial y deformada
  s += linea([[x0 + xA, zA - h / 2], [x0 + xA, zA + h / 2]], `stroke="${COLOR.comp}" stroke-width="2"`) + `<circle cx="${x0 + xA}" cy="${zA + z}" r="3.5" fill="${COLOR.comp}"/>` + texto(x0 + xA + 7, zA + z + 3, "P") + texto(x0 + xA + 6, zA - 5, "A");
  s += `<circle cx="${x0 + xA}" cy="${zA}" r="2.6" fill="${COLOR.linea}"/>`;
  const p1 = pt(xA, -h / 2), p2 = pt(xA, h / 2), A = pt(xA, 0), Q = pt(xA, z);
  s += linea([[A[0], A[1] - 40], [A[0], A[1] + 62]], `stroke="${COLOR.suave}" stroke-dasharray="3 3"`);
  s += linea([A, [A[0] + (p2[0] - A[0]) * 2.6, A[1] + (p2[1] - A[1]) * 2.6]], `stroke="${COLOR.acento}" stroke-width="1.3"`);
  s += linea([p1, p2], `stroke="${COLOR.comp}" stroke-width="2.4"`) + `<circle cx="${f(Q[0])}" cy="${f(Q[1])}" r="3.5" fill="${COLOR.comp}"/>` + texto(Q[0] - 17, Q[1] + 1, "P′") + `<circle cx="${f(A[0])}" cy="${f(A[1])}" r="2.6" fill="${COLOR.linea}"/>` + texto(A[0] + 6, A[1] - 6, "A′");
  // flecha w
  s += flecha([[x0 + xA + 62, zA], [x0 + xA + 62, zA + 60 + w(xA + 62)]], COLOR.linea, 1.3, 7) + texto(x0 + xA + 69, zA + 48, "w(x, y)", 'font-style="italic"');
  // tangente y ángulos
  const m = dw(xA), T = [A[0] + 165, A[1] + 165 * m];
  s += linea([A, [A[0] + 165, A[1]]], `stroke="${COLOR.suave}" stroke-dasharray="3 3"`) + linea([A, T], `stroke="${COLOR.acento}" stroke-width="1.3"`);
  const arco = (r, t0, t1) => Array.from({ length: 13 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / 12; return [A[0] + r * Math.cos(t), A[1] + r * Math.sin(t)]; });
  s += linea(arco(128, 0, Math.atan(m)), `stroke="${COLOR.acento}" stroke-width="1.6"`) + texto(A[0] + 100, A[1] + 82, "∂w/∂x", `font-style="italic"`);
  s += linea(arco(58, Math.PI / 2, Math.PI / 2 + Math.atan(m)), `stroke="${COLOR.acento}" stroke-width="1.6"`) + texto(A[0] - 22, A[1] + 88, "∂w/∂x", 'text-anchor="middle" font-style="italic"');
  s += texto(W - 118, 210, "u = −z ∂w/∂x", 'font-weight="600" text-anchor="middle"') + texto(x0 + L - 4, zA - h / 2 - 8, "posición inicial", `text-anchor="end" font-size="12"`) + texto(W - 118, 232, "plano medio deformado: a trazos rojos", 'text-anchor="middle" font-size="12"');
  s += flecha([[24, 26], [66, 26]], COLOR.linea, 1.3, 7) + texto(70, 30, "x", 'font-style="italic"') + flecha([[24, 26], [24, 68]], COLOR.linea, 1.3, 7) + texto(20, 84, "z", 'font-style="italic"');
  return s + "</svg>";
}

// Elemento diferencial: (a) carga y cortantes, (b) momentos en las caras vistas
export function figuraElemento() {
  const W = 700, H = 330, d = 2, h = 0.62, g = COLOR.linea;
  let s = abrir(W, H, 13, "Elemento diferencial de placa con la carga, los cortantes y los momentos");
  const bloque = (P) => poli([P(d, 0, -h / 2), P(d, d, -h / 2), P(d, d, h / 2), P(d, 0, h / 2)], `fill="#dfe7ef" stroke="${g}"`)
    + poli([P(0, d, -h / 2), P(d, d, -h / 2), P(d, d, h / 2), P(0, d, h / 2)], `fill="#cdd9e5" stroke="${g}"`)
    + poli([P(0, 0, -h / 2), P(d, 0, -h / 2), P(d, d, -h / 2), P(0, d, -h / 2)], `fill="${COLOR.elast}" stroke="${g}"`);
  // (a)
  const A = perspectiva(172, 96, 62);
  s += bloque(A);
  const ver = (p, dz, color) => flecha(dz > 0 ? [[p[0], p[1] - dz / 2], [p[0], p[1] + dz / 2]] : [[p[0], p[1] - dz / 2], [p[0], p[1] + dz / 2]], color, 2.2, 9);
  s += ver(A(d, d / 2, 0), 52, COLOR.trac) + ver(A(d / 2, d, 0), 52, COLOR.trac);
  s += ver([A(0, d / 2, 0)[0] - 13, A(0, d / 2, 0)[1] - 10], -50, COLOR.trac) + ver([A(d / 2, 0, 0)[0] + 13, A(d / 2, 0, 0)[1] - 10], -50, COLOR.trac);
  const c = A(d / 2, d / 2, -h / 2); s += flecha([[c[0], c[1] - 52], [c[0], c[1]]], COLOR.comp, 3, 11) + texto(c[0] + 8, c[1] - 30, "q dx dy", 'font-style="italic"');
  const xF = A(d, d / 2, 0), yF = A(d / 2, d, 0);
  s += texto(xF[0] + 8, xF[1] + 42, "Q_x + (∂Q_x/∂x)dx", "") + texto(yF[0] - 8, yF[1] + 42, "Q_y + (∂Q_y/∂y)dy", 'text-anchor="end"');
  s += texto(A(0, d / 2, 0)[0] - 20, A(0, d / 2, 0)[1] - 24, "Q_x", 'text-anchor="end"') + texto(A(d / 2, 0, 0)[0] + 20, A(d / 2, 0, 0)[1] - 24, "Q_y");
  s += texto(172, H - 34, "(a) Carga y cortantes", 'text-anchor="middle" font-weight="600"');
  // (b)
  const B = perspectiva(522, 96, 62);
  s += bloque(B);
  const curva = (fn, t0, t1) => Array.from({ length: 25 }, (_, i) => fn(t0 + ((t1 - t0) * i) / 24));
  const r = 0.56, rt = 0.25, ys = d * 0.72, xs = d * 0.72;
  // flectores: abajo hacia fuera, por fuera hacia arriba (traccionan la cara inferior)
  s += flecha(curva((t) => B(d + r * Math.sin(t), d * 0.3, r * Math.cos(t)), 0.15, Math.PI - 0.1), COLOR.trac, 2.2, 9);
  s += flecha(curva((t) => B(d * 0.3, d + r * Math.sin(t), r * Math.cos(t)), 0.15, Math.PI - 0.1), COLOR.trac, 2.2, 9);
  // torsores: giro en el plano de la cara, abajo hacia +y (cara x) y hacia +x (cara y)
  s += flecha(curva((t) => B(d, ys + rt * Math.sin(t), rt * Math.cos(t)), -0.6, 4.1), COLOR.comp, 2, 8);
  s += flecha(curva((t) => B(xs, d + 0, rt * Math.cos(t)).map((v, i) => v + (B(rt * Math.sin(t), 0, 0)[i] - B(0, 0, 0)[i])), -0.6, 4.1), COLOR.comp, 2, 8);
  const mx = B(d + r, d * 0.3, 0), my = B(d * 0.3, d + r, 0);
  s += texto(mx[0] + 8, mx[1] + 12, "M_x + …", "") + texto(my[0] - 8, my[1] + 12, "M_y + …", 'text-anchor="end"');
  s += texto(B(d, ys, h)[0] + 14, B(d, ys, h)[1] + 16, "M_xy + …") + texto(B(xs, d, h)[0] - 14, B(xs, d, h)[1] + 16, "M_yx + …", 'text-anchor="end"');
  s += texto(522, H - 34, "(b) Flectores (rojo) y torsores (azul)", 'text-anchor="middle" font-weight="600"');
  s += texto(W / 2, H - 10, "Todos los esfuerzos van multiplicados por el ancho de la cara en la que actúan (dy en las caras x, dx en las caras y).", 'text-anchor="middle" font-size="12"');
  // ejes
  const E = perspectiva(350, 44, 34); s += flecha([E(0, 0), E(1, 0)], g, 1.2, 7) + flecha([E(0, 0), E(0, 1)], g, 1.2, 7) + flecha([E(0, 0), E(0, 0, 1)], g, 1.2, 7);
  s += texto(E(1, 0)[0] + 4, E(1, 0)[1] + 6, "x", 'font-style="italic"') + texto(E(0, 1)[0] - 11, E(0, 1)[1] + 6, "y", 'font-style="italic"') + texto(E(0, 0, 1)[0] + 5, E(0, 0, 1)[1] + 6, "z", 'font-style="italic"');
  return s + "</svg>";
}
