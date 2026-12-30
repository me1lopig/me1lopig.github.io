// Figuras e interactivos del Tema 2 de placas: círculo de Mohr, bordes, torsor
// equivalente, reacciones y flexión pura. Devuelven cadenas SVG, sin dependencias.
import { COLOR } from "./dibujo.js";
import { nc } from "./formato.js";
import { f, abrir, poli, linea, texto, flecha, perspectiva } from "./dibujo-placas.js";
import { momentosGirados, momentosPrincipales } from "./placas.js";

const G = COLOR.linea, S = COLOR.suave, AC = COLOR.acento;
const CUR = 'font-style="italic"', MED = 'text-anchor="middle"';

// Cuña de placa vista en planta: caras x e y con sus momentos y cara inclinada de normal n
export function figuraCuna() {
  const W = 560, H = 270, al = (35 * Math.PI) / 180, L = 205, A = [170, 48];   // vértice de la cara x
  const B = [A[0], A[1] + L * Math.cos(al)], C = [A[0] + L * Math.sin(al), B[1] * 0 + A[1]];
  // la cara inclinada va de B (abajo) a C (derecha); su normal apunta hacia fuera (x+, y+)
  let s = abrir(W, H, 14, "Cuña de placa en planta con momentos en las caras x e y y en una cara de normal n");
  s += poli([A, B, C], `fill="${COLOR.elast}" stroke="${G}" stroke-width="1.4"`);
  const m = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], n = [Math.cos(al), Math.sin(al)], t = [-n[1], n[0]];
  s += flecha([m, [m[0] + 62 * n[0], m[1] + 62 * n[1]]], COLOR.trac, 2, 9) + texto(m[0] + 70 * n[0], m[1] + 70 * n[1] + 4, "n", CUR);
  s += flecha([m, [m[0] + 52 * t[0], m[1] + 52 * t[1]]], COLOR.comp, 2, 9) + texto(m[0] + 60 * t[0] - 10, m[1] + 60 * t[1] + 6, "t", CUR);
  s += linea([m, [m[0] + 74, m[1]]], `stroke="${S}" stroke-dasharray="4 3"`);
  s += linea(Array.from({ length: 11 }, (_, i) => [m[0] + 40 * Math.cos((al * i) / 10), m[1] + 40 * Math.sin((al * i) / 10)]), `stroke="${AC}" stroke-width="1.6"`) + texto(m[0] + 46, m[1] + 17, "α");
  s += texto(A[0] - 12, (A[1] + B[1]) / 2, "Cara x", 'text-anchor="end" font-weight="600"') + texto(A[0] - 12, (A[1] + B[1]) / 2 + 19, "M_x, M_xy", 'text-anchor="end"') + texto(A[0] - 12, (A[1] + B[1]) / 2 + 38, "longitud ds·cos α", 'text-anchor="end" font-size="12"');
  s += texto((A[0] + C[0]) / 2, A[1] - 26, "Cara y: M_y, M_yx", `${MED} font-weight="600"`) + texto((A[0] + C[0]) / 2, A[1] - 9, "longitud ds·sen α", `${MED} font-size="12"`);
  s += texto(m[0] + 90, m[1] + 58, "Cara inclinada", 'font-weight="600"') + texto(m[0] + 90, m[1] + 77, "M_n (flector) y M_nt (torsor)") + texto(m[0] + 90, m[1] + 95, "longitud ds", 'font-size="12"');
  s += flecha([[470, 40], [516, 40]], G, 1.3, 7) + texto(521, 44, "x", CUR) + flecha([[470, 40], [470, 86]], G, 1.3, 7) + texto(466, 102, "y", CUR);
  return s + "</svg>";
}

// Interactivo: elemento girado (planta) y círculo de Mohr. Devuelve los dos dibujos por
// separado para que en pantallas estrechas se coloquen uno debajo del otro
export function dibujoMohr(M, alfaGrados) {
  const W = 680, H = 312, al = (alfaGrados * Math.PI) / 180, g = momentosGirados(M, al), p = momentosPrincipales(M);
  let s = abrir(W, H, 13, "Elemento de placa girado y círculo de Mohr de momentos");
  // planta: x a la derecha, y hacia abajo
  const cx = 150, cy = 168, l = 52, dir = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  s += texto(cx, 18, "Planta", `${MED} font-weight="600"`);
  s += flecha([[cx - 118, cy], [cx + 118, cy]], S, 1, 6) + texto(cx + 122, cy + 4, "x", CUR) + flecha([[cx, cy - 118], [cx, cy + 118]], S, 1, 6) + texto(cx + 6, cy + 122, "y", CUR);
  if (p.radio > 1e-9) for (const [k, nombre] of [[0, "1"], [Math.PI / 2, "2"]]) {
    s += linea([dir(p.alfa + k, -104), dir(p.alfa + k, 104)], `stroke="${AC}" stroke-width="1.4" stroke-dasharray="7 4"`);
    const q = dir(p.alfa + k, 114); s += `<text x="${f(q[0])}" y="${f(q[1] + 4)}" fill="#8a5a00" ${MED} font-weight="600">${nombre}</text>`;
  }
  const esq = [45, 135, 225, 315].map((d) => dir(al + (d * Math.PI) / 180, l));
  s += poli(esq, `fill="${COLOR.elast}" fill-opacity="0.85" stroke="${G}" stroke-width="1.5"`);
  s += flecha([dir(al, l * 0.71), dir(al, 86)], COLOR.trac, 2.2, 9); const qn = dir(al, 98); s += texto(qn[0], qn[1] + 4, "n", `${MED} ${CUR}`);
  s += flecha([dir(al + Math.PI / 2, l * 0.71), dir(al + Math.PI / 2, 86)], COLOR.comp, 2.2, 9); const qt = dir(al + Math.PI / 2, 98); s += texto(qt[0], qt[1] + 4, "t", `${MED} ${CUR}`);
  // círculo
  const ox = 480, oy = 168, lim = Math.max(Math.abs(p.M1), Math.abs(p.M2), 1e-6), R0 = 112;
  // escala: cabe el círculo y el origen
  const lo = Math.min(0, p.M2), hi = Math.max(0, p.M1), e = Math.min(300 / Math.max(hi - lo, lim * 0.4), R0 / Math.max(p.radio, lim * 0.15));
  const X = (v) => ox + (v - (lo + hi) / 2) * e, Y = (v) => oy - v * e;
  s += texto(ox, 18, "Círculo de Mohr (kN·m/m)", `${MED} font-weight="600"`);
  s += flecha([[318, oy], [664, oy]], S, 1, 6) + texto(652, oy - 8, "M_n") + flecha([[X(0), oy + 124], [X(0), oy - 128]], S, 1, 6) + texto(X(0) + 6, oy - 120, "M_nt");
  s += `<circle cx="${f(X(p.centro))}" cy="${oy}" r="${f(Math.max(p.radio * e, 1.5))}" fill="${COLOR.elast}" fill-opacity="0.6" stroke="${G}" stroke-width="1.5"/>`;
  const pt = (a, b, c, t, dx, dy, r = 4.5) => `<circle cx="${f(X(a))}" cy="${f(Y(b))}" r="${r}" fill="${c}" stroke="#fff" stroke-width="1.2"/>` + texto(X(a) + dx, Y(b) + dy, t, 'font-weight="600"');
  s += linea([[X(M.Mx), Y(M.Mxy)], [X(M.My), Y(-M.Mxy)]], `stroke="${S}" stroke-dasharray="4 3"`);
  s += linea([[X(g.Mn), Y(g.Mnt)], [X(g.Mt), Y(-g.Mnt)]], `stroke="${COLOR.trac}" stroke-width="1.5"`);
  if (p.radio > 1e-9) s += pt(p.M1, 0, AC, "1", 6, 15) + pt(p.M2, 0, AC, "2", -13, 15);
  s += pt(M.Mx, M.Mxy, S, "x", 7, -6) + pt(M.My, -M.Mxy, S, "y", 7, 14);
  s += pt(g.Mn, g.Mnt, COLOR.trac, "n", 8, -7, 6) + pt(g.Mt, -g.Mnt, COLOR.comp, "t", 8, 16, 5);
  // giro de 2α
  if (p.radio * e > 24 && alfaGrados > 3) {
    const a0 = Math.atan2(M.Mxy, (M.Mx - M.My) / 2), r = Math.min(26, p.radio * e * 0.5), c = [X(p.centro), oy];
    s += flecha(Array.from({ length: 31 }, (_, i) => { const a = a0 - (2 * al * i) / 30; return [c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)]; }), AC, 1.5, 6);
  }
  s += "</svg>";
  const vista = (x, w) => s.replace(`viewBox="0 0 ${W} ${H}"`, `viewBox="${x} 0 ${w} ${H}"`).replace(`max-width:${W}px`, `max-width:${w}px`);
  return [vista(10, 290), vista(300, 380)];
}

// Seis tipos de borde, en alzado
export function figuraBordes() {
  const W = 720, H = 372, cw = 240, ch = 182;
  let s = abrir(W, H, 13, "Tipos de borde: empotrado, apoyado, libre, apoyo elástico, empotramiento elástico y viga de borde");
  const muro = (x, y) => `<line x1="${x}" x2="${x}" y1="${y - 26}" y2="${y + 26}" stroke="${G}" stroke-width="2"/>` + Array.from({ length: 7 }, (_, i) => `<line x1="${x}" x2="${x + 8}" y1="${y - 18 + i * 7}" y2="${y - 25 + i * 7}" stroke="${G}"/>`).join("");
  const apoyo = (x, y) => poli([[x, y], [x - 8, y + 13], [x + 8, y + 13]], `fill="#fff" stroke="${G}" stroke-width="1.3"`) + `<line x1="${x - 13}" x2="${x + 13}" y1="${y + 13}" y2="${y + 13}" stroke="${G}"/>`;
  const muelle = (x, y, l = 30) => linea([[x, y], [x, y + 5], ...Array.from({ length: 6 }, (_, i) => [x + (i % 2 ? 6 : -6), y + 7 + (i * (l - 12)) / 5]), [x, y + l - 4], [x, y + l]], `stroke="${G}" stroke-width="1.3"`) + `<line x1="${x - 13}" x2="${x + 13}" y1="${y + l}" y2="${y + l}" stroke="${G}"/>`;
  const casos = [
    // [título, condiciones, deformada w(t) con t = 1 en el borde, dibujo del borde]
    ["Empotrado", ["w = 0,  ∂w/∂x = 0"], (t) => 26 * Math.sin((Math.PI * Math.min(1, t)) / 1) ** 2 * (t < 0.5 ? 1 : 1), (x, y) => muro(x, y)],
    ["Apoyado", ["w = 0,  M_x = 0"], (t) => 30 * Math.cos((Math.PI * t) / 2), (x, y) => apoyo(x, y + 5)],
    ["Libre", ["M_x = 0,  V_x = 0"], (t) => 6 + 32 * t ** 1.6, () => ""],
    ["Apoyo elástico", ["M_x = 0,  V_x = −k w"], (t) => 14 + 24 * Math.cos((Math.PI * t) / 2), (x, y) => muelle(x, y + 5)],
    ["Empotramiento elástico", ["w = 0,  M_x = k_g ∂w/∂x"], (t) => 25 * (1 - t) * (1 + 1.35 * t), (x, y) => apoyo(x, y + 5) + linea(Array.from({ length: 34 }, (_, i) => { const a = i * 0.42, r = 3 + i * 0.33; return [x + 14 + r * Math.cos(a), y - 1 + r * Math.sin(a) * 0.9]; }), `stroke="${COLOR.comp}" stroke-width="1.4"`)],
    ["Viga de borde", ["M_x ≈ 0,  V_x = −EI ∂⁴w/∂y⁴"], (t) => 12 + 26 * Math.cos((Math.PI * t) / 2), (x, y) => `<rect x="${x - 7}" y="${f(y - 6)}" width="14" height="34" fill="${COLOR.compClaro}" stroke="${G}" stroke-width="1.3"/>`],
  ];
  casos.forEach(([t, cond, w, borde], i) => {
    const x0 = (i % 3) * cw + 26, y0 = Math.floor(i / 3) * ch + 58, L = 158, xb = x0 + L;
    s += texto((i % 3) * cw + cw / 2, y0 - 34, t, `${MED} font-weight="600" font-size="14"`);
    s += `<line x1="${x0}" x2="${xb}" y1="${y0}" y2="${y0}" stroke="${S}" stroke-dasharray="4 3"/>`;
    const eje = Array.from({ length: 41 }, (_, k) => [x0 + (L * k) / 40, y0 + w(k / 40)]);
    s += linea(eje, `stroke="${G}" stroke-width="10" stroke-linejoin="round"`) + linea(eje, `stroke="${COLOR.elast}" stroke-width="7.4" stroke-linejoin="round"`);
    s += borde(xb, y0 + w(1));
    s += cond.map((c, k) => texto((i % 3) * cw + cw / 2, y0 + 92 + 17 * k, c, `${MED}`)).join("");
  });
  return s + texto(W / 2, H - 6, "Borde x = a a la derecha de cada croquis; la carga actúa hacia abajo.", `${MED} font-size="12"`) + "</svg>";
}

// Torsor del borde sustituido por pares de fuerzas verticales (borde x = a visto desde el interior)
export function figuraTorsor() {
  const W = 700, H = 330, x0 = 60, d = 150, n = 3, g = COLOR.comp, r = COLOR.trac;
  let s = abrir(W, H, 13, "El torsor del borde equivale a pares de fuerzas verticales que se compensan salvo su variación");
  const fila = (y, fn) => { let t = `<rect x="${x0}" y="${y}" width="${n * d}" height="46" fill="${COLOR.elast}" stroke="${G}"/>`; for (let i = 1; i < n; i++) t += `<line x1="${x0 + i * d}" x2="${x0 + i * d}" y1="${y}" y2="${y + 46}" stroke="${S}" stroke-dasharray="4 3"/>`; for (let i = 0; i < n; i++) t += fn(x0 + i * d, y, i); return t; };
  const mom = ["M_xy", "M_xy + dM_xy", "M_xy + 2dM_xy"];
  // (a) giro del torsor visto desde dentro (x se aleja, y a la derecha, z hacia abajo): abajo hacia +y
  s += fila(34, (x, y, i) => { const c = [x + d / 2, y + 23]; return flecha(Array.from({ length: 25 }, (_, k) => { const a = 2.2 - (4.4 * k) / 24; return [c[0] + 15 * Math.sin(a + Math.PI) * -1, c[1] + 15 * Math.cos(a)]; }).reverse(), g, 2, 8) + texto(c[0], y - 8, mom[i], MED); });
  s += texto(x0 + n * d + 16, 52, "(a) Torsor real:") + texto(x0 + n * d + 16, 70, "M_xy·dy en cada") + texto(x0 + n * d + 16, 88, "tramo dy");
  // (b) pares: +Mxy (abajo) en el extremo izquierdo y −Mxy (arriba) en el derecho
  s += fila(136, (x, y, i) => flecha([[x + 9, y - 4], [x + 9, y + 40]], r, 2, 8) + flecha([[x + d - 9, y + 50], [x + d - 9, y + 6]], r, 2, 8) + texto(x + d / 2, y + 28, mom[i], `${MED} font-size="12"`));
  s += texto(x0 + n * d + 16, 154, "(b) Pares de fuerzas") + texto(x0 + n * d + 16, 172, "M_xy separadas dy");
  // (c) resultante
  s += fila(238, (x, y, i) => (i ? flecha([[x, y - 8], [x, y + 36]], g, 2.4, 9) + texto(x + 8, y + 30, "dM_xy", `font-size="12"`) : ""));
  s += flecha([[x0, 230], [x0, 274]], r, 2.4, 9) + flecha([[x0 + n * d, 292], [x0 + n * d, 248]], r, 2.4, 9);
  s += texto(x0 + n * d + 16, 250, "(c) Se compensan salvo") + texto(x0 + n * d + 16, 268, "dM_xy en cada unión y") + texto(x0 + n * d + 16, 286, "una fuerza en cada extremo");
  s += flecha([[x0, H - 14], [x0 + 46, H - 14]], G, 1.2, 7) + texto(x0 + 51, H - 10, "y", CUR) + texto(x0 + 80, H - 10, "Borde x = a visto desde el interior de la placa; z hacia abajo.", 'font-size="12"');
  return s + "</svg>";
}

// Placa apoyada: reacciones repartidas en los bordes y fuerzas de anclaje en las esquinas
export function dibujoReacciones(a, b, r, { conCortante = false } = {}) {
  const W = 620, L = Math.max(a, b), esc = (W - 150) / ((a + b) * Math.cos(Math.PI / 6)), n = 40;
  const vMax = Math.max(r.bordeY(a / 2), r.bordeX(b / 2)), kz = (0.26 * L) / vMax;
  const cy = 40 + 0.26 * L * esc, P = perspectiva(75 + b * Math.cos(Math.PI / 6) * esc, cy, esc), H = cy + (a + b) * 0.5 * esc + 84;
  let s = abrir(W, H, 13, "Reacciones de una placa apoyada en su contorno con carga uniforme");
  const diagrama = (fn, largo, punto, color, relleno) => {
    const base = Array.from({ length: n + 1 }, (_, i) => punto((i * largo) / n, 0));
    const alto = Array.from({ length: n + 1 }, (_, i) => punto((i * largo) / n, -Math.max(0, fn(Math.min(largo * 0.9999, Math.max(largo * 1e-4, (i * largo) / n)))) * kz));
    let t = poli([...base, ...alto.slice().reverse()], `fill="${relleno}" fill-opacity="0.75" stroke="${color}" stroke-width="1.3"`);
    for (let i = 4; i < n; i += 4) if (Math.hypot(alto[i][0] - base[i][0], alto[i][1] - base[i][1]) > 12) t += flecha([base[i], alto[i]], color, 1, 5);
    return t;
  };
  const bx = (x) => (t, z) => P(x, t, z), by = (y) => (t, z) => P(t, y, z);
  const V = [COLOR.comp, COLOR.compClaro];
  s += diagrama(r.bordeX, b, bx(0), ...V) + diagrama(r.bordeY, a, by(0), ...V);
  s += poli([P(0, 0), P(a, 0), P(a, b), P(0, b)], `fill="${COLOR.elast}" fill-opacity="0.9" stroke="${G}" stroke-width="1.5"`);
  s += diagrama(r.bordeX, b, bx(a), ...V) + diagrama(r.bordeY, a, by(b), ...V);
  if (conCortante) for (const [fn, l, p] of [[r.cortanteX, b, bx(a)], [r.cortanteY, a, by(b)]])
    s += linea(Array.from({ length: n + 1 }, (_, i) => p((i * l) / n, -fn((i * l) / n) * kz)), `stroke="${AC}" stroke-width="2" stroke-dasharray="6 3"`);
  for (const [x, y] of [[0, 0], [a, 0], [0, b], [a, b]]) { const q = P(x, y); s += flecha([[q[0], q[1] - 4], [q[0], q[1] + 42]], COLOR.trac, 2.8, 11); }
  const q = P(a, b); s += texto(q[0] + 10, q[1] + 38, "R", 'font-weight="600"');
  const ex = P(a / 2, b), ey = P(a, b / 2); s += texto(ex[0] - 14, ex[1] + 24, "x", CUR) + texto(ey[0] + 8, ey[1] + 24, "y", CUR);
  s += `<rect x="16" y="${H - 22}" width="14" height="10" fill="${COLOR.compClaro}" stroke="${COLOR.comp}"/>` + texto(35, H - 13, "V: reacción repartida (hacia arriba)", 'font-size="12"');
  s += `<rect x="246" y="${H - 19}" width="14" height="4" fill="${COLOR.trac}"/>` + texto(265, H - 13, "R: anclaje de esquina (hacia abajo)", 'font-size="12"');
  if (conCortante) s += linea([[472, H - 17], [492, H - 17]], `stroke="${AC}" stroke-width="2" stroke-dasharray="6 3"`) + texto(497, H - 13, "Q: cortante", 'font-size="12"');
  return s + "</svg>";
}

// Ensayo de torsión: placa cuadrada con fuerzas alternas en las esquinas
export function figuraEnsayoTorsion() {
  const W = 520, H = 250, a = 3, P = perspectiva(260, 64, 50), k = 0.16;
  const z = (x, y) => -k * (x - a / 2) * (y - a / 2);
  let s = abrir(W, H, 14, "Placa cuadrada con fuerzas P alternas en sus esquinas: torsión pura");
  s += poli([P(0, 0), P(a, 0), P(a, a), P(0, a)], `fill="none" stroke="${S}" stroke-dasharray="4 3"`);
  const n = 12;
  for (let t = 0; t < 2 * n - 1; t++) for (let i = 0; i < n; i++) { const j = t - i; if (j < 0 || j >= n) continue;
    const q = (u, v) => P((u * a) / n, (v * a) / n, z((u * a) / n, (v * a) / n));
    s += poli([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], `fill="${COLOR.elast}" stroke="${S}" stroke-width="0.6"`); }
  for (const [x, y, sg] of [[0, 0, -1], [a, a, -1], [a, 0, 1], [0, a, 1]]) {
    const q = P(x, y, z(x, y)); s += sg > 0 ? flecha([[q[0], q[1] - 46], q], COLOR.trac, 2.6, 10) : flecha([[q[0], q[1] + (x ? 46 : 0)], [q[0], q[1] - (x ? 0 : 46)]], COLOR.trac, 2.6, 10);
    s += texto(q[0] + 9, q[1] + (sg > 0 ? -28 : x ? 36 : -28), "P", 'font-weight="600"');
  }
  return s + "</svg>";
}
