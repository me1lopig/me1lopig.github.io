// Dibujos SVG de los interactivos del tema 6.
import { fmt } from "./barras.js";
import { caja, texto, traza, HALO, TI, AZ, RO, OC, GR } from "./dibujos.js";
import { momento } from "./dibujos2.js";
import { bola, apoyo, rayas } from "./dibujos3.js";
const f1 = (x) => (+x).toFixed(1), AZC = "#cfe0f1", GT = "#51606e", S = Array.from({ length: 41 }, (_, k) => k / 40);
const rot = (x, y, s, c = AZ, a = "middle", t = 13.5) => texto(f1(x), f1(y), s, a, `${HALO} font-size="${t}" font-weight="700" fill="${c}"`);
const herm = (s, l, v1, t1, v2, t2) => v1 * (1 - 3 * s * s + 2 * s ** 3) + t1 * l * (s - 2 * s * s + s ** 3) + v2 * (3 * s * s - 2 * s ** 3) + t2 * l * (s ** 3 - s * s);
const camino = (p) => "M" + p.map((q) => q.map(f1).join(",")).join(" L"), rotula = (x, y) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="#fff" stroke="${RO}" stroke-width="2.2"/>`;

// Pilar y viga con la base en (x, y) y escala e (px/m)
function codo({ x, y, e, h, L }) {
  const C = [x, y - h * e], D = [x + L * e, y - h * e];
  return { C, D, base: (c = AZ, g = 4) => traza(camino([[x, y], C, D]), c, g), ejes: traza(camino([[x, y], C, D]), GR, 1.5, 'stroke-dasharray="6 4"'),
    // u = [u₂, θ₂, v₃, θ₃]; g(s): flecha adicional de la viga biempotrada, hacia abajo
    deformada: ([u, t, v, z], f, g = () => 0) => { const P = S.map((s) => [x - herm(s, h, 0, 0, -u, t) * f * e, y - s * h * e]), V = S.map((s) => [x + (u * f + s * L) * e, y - (h + (herm(s, L, 0, t, v, z) - g(s)) * f) * e]); return { s: traza(camino(P), AZ, 3.8) + traza(camino(V), AZ, 3.8), C: V[0], D: V.at(-1) }; },
    // P = momentos en los extremos; q: carga de la viga; k: px por kN·m. Se dibuja en el lado traccionado
    momentos: (P, q, k) => { const a = (s) => -P[0] + (P[1] + P[0]) * s, b = (s) => -P[2] + (P[3] + P[2]) * s + (q * L * L * s * (1 - s)) / 2, r = (z) => `<path d="${camino(z)} z" fill="${AZC}" stroke="${AZ}" stroke-width="1.2"/>`;
      return r([[x, y], ...S.map((s) => [x + a(s) * k, y - s * h * e]), C]) + r([C, ...S.map((s) => [C[0] + s * L * e, C[1] + b(s) * k]), D]); } };
}
const maxM = (P, q, L) => Math.max(...P.map(Math.abs), ...S.map((s) => Math.abs(-P[2] + (P[3] + P[2]) * s + (q * L * L * s * (1 - s)) / 2)));

// Estado unidad de la coordenada general j (1…4). modo: columna de α (movimiento) o de b (fuerza)
export function svgUnidad({ h, L, j, cinem, col }) {
  const w = 440, H = 300, e = Math.min(210 / L, 150 / h), x = (w - L * e) / 2, y = 236, c = codo({ x, y, e, h, L });
  return caja(w, H, (flecha) => {
    let s = rayas(x, y, 38); const u = [0, 0, 0, 0]; let C = c.C, D = c.D;
    if (cinem) { u[j - 1] = 1; const f = j === 1 || j === 3 ? 40 / e : 0.55, d = c.deformada(u, f); s += c.ejes + d.s; C = d.C; D = d.D; }
    else { const m = Math.max(...col.map(Math.abs)); s += c.momentos(col, 0, 40 / m) + c.base(TI, 3);
      const et = [[x, y, -1, 0, col[0]], [C[0], C[1], -1, 0, col[1], 1], [C[0], C[1], 0, -1, col[2]]]; if (j === 4) et.push([D[0], D[1], 0, -1, -col[3]]);
      const n = (v) => fmt(Math.abs(v), Number.isInteger(+v.toFixed(6)) ? 0 : 1), lado = (P) => (P > 0 ? -1 : 1);
      if (Math.abs(col[0]) > 1e-9) s += rot(x + lado(col[0]) * ((40 * Math.abs(col[0])) / m + 14), y - 8, n(col[0]));
      if (Math.abs(col[1]) > 1e-9) s += rot(x - lado(col[1]) * ((40 * Math.abs(col[1])) / m + 14), C[1] + 20, n(col[1]));
      if (Math.abs(col[2]) > 1e-9) s += rot(C[0] + 22, C[1] + lado(col[2]) * ((40 * Math.abs(col[2])) / m + 12) + 5, n(col[2]));
      if (Math.abs(col[3]) > 1e-9) s += rot(D[0] - 18, D[1] - lado(col[3]) * ((40 * Math.abs(col[3])) / m + 12) + 5, n(col[3])); }
    s += bola(...C) + bola(...D); const t = cinem ? ["u₂ = 1", "θ₂ = 1", "v₃ = 1", "θ₃ = 1"][j - 1] : ["F₁ = 1", "M₂ = 1", "F₃ = 1", "M₃ = 1"][j - 1];
    if (j === 1) s += flecha(f1(C[0] - 62), f1(C[1]), f1(C[0] - 10), f1(C[1])) + rot(C[0] - 40, C[1] - 12, t, RO, "end");
    if (j === 2) s += momento(C[0], C[1], 1, RO, 22) + rot(C[0] - 30, C[1] - 18, t, RO, "end");
    if (j === 3) s += flecha(f1(D[0]), f1(D[1] + (cinem ? 62 : 58)), f1(D[0]), f1(D[1] + 10)) + rot(D[0] + 10, D[1] + 44, t, RO, "start");
    if (j === 4) s += momento(D[0], D[1], 1, RO, 22) + rot(Math.min(D[0] + 30, w - 58), D[1] + 40, t, RO, "start");
    return s + texto(w - 6, H - 6, cinem ? "los demás movimientos están impedidos" : "flectores, en el lado traccionado", "end", `font-size="13" fill="${GT}"`);
  }, cinem ? `Deformada con un movimiento unidad en la coordenada ${j} y los demás impedidos` : `Momentos flectores con una fuerza unidad en la coordenada ${j}`);
}

// Resultado del pilar y viga con rodillo. r: salida de rigidezIndirecta
export function svgResultado(r, o, modo) {
  const w = 440, H = 330, { h, L } = r, e = Math.min(230 / L, 160 / h), x = (w - L * e) / 2, y = 268, c = codo({ x, y, e, h, L }), { H: F = 0, q = 0, s: as = 0 } = o, g = (s) => (q * L ** 4 * s * s * (1 - s) ** 2) / (24 * o.EI * o.r);
  return caja(w, H, (flecha) => {
    let s = "", pie; const [C, D] = [c.C, c.D];
    if (modo === "Deformada") { const m = Math.max(...S.flatMap((t) => [Math.abs(herm(t, h, 0, 0, -r.u[0], r.u[1])), Math.abs(herm(t, L, 0, r.u[1], r.u[2], r.u[3]) - g(t))]), 1e-9), f = 32 / (m * e), d = c.deformada(r.u, f, g); s += c.ejes + rayas(x, y) + apoyo(...d.D, [0, 1, 0]) + d.s + bola(...d.C) + bola(...d.D); pie = `movimientos ampliados ${fmt(f, 0)} veces`;
      if (F) s += (F > 0 ? flecha(f1(C[0] - 62), f1(C[1]), f1(C[0] - 12), f1(C[1])) : flecha(f1(C[0] - 12), f1(C[1]), f1(C[0] - 62), f1(C[1]))) + rot(C[0] - 40, C[1] - 12, `${fmt(Math.abs(F), 0)} kN`, RO);
      if (q) { const yy = C[1] - 14; s += traza(`M${f1(C[0] + 6)},${f1(yy - 24)} H${f1(D[0] - 6)}`, RO, 1.8); for (let i = 0; i <= 7; i++) { const a = f1(C[0] + 6 + ((D[0] - C[0] - 12) * i) / 7); s += flecha(a, f1(yy - 24), a, f1(yy), RO, 1.6); } s += rot((C[0] + D[0]) / 2, yy - 32, `${fmt(q, 0)} kN/m`, RO); }
    } else { const m = Math.max(maxM(r.P, q, L), 1e-9), k = 42 / m, l = (P) => (P > 0 ? -1 : 1), v = (P) => Math.abs(P) > 0.05; s += c.momentos(r.P, q, k) + c.base(TI, 3) + rayas(x, y) + apoyo(...D, [0, 1, 0]) + bola(...C, 4.5, TI) + bola(...D, 4.5, TI);
      if (v(r.P[0])) s += rot(x + l(r.P[0]) * (Math.abs(r.P[0]) * k + 20), y - 4, fmt(Math.abs(r.P[0]), 1)); if (v(r.P[1])) s += rot(x - l(r.P[1]) * (Math.abs(r.P[1]) * k + 20), C[1] + (r.P[1] < 0 ? 5 : 20), fmt(Math.abs(r.P[1]), 1));
      const M = S.map((t) => -r.P[2] + (r.P[3] + r.P[2]) * t + (q * L * L * t * (1 - t)) / 2), i = M.reduce((b, z, n) => (z > M[b] ? n : b), 0); if (q && i > 2 && M[i] > 0.05) s += rot(C[0] + S[i] * L * e, C[1] + M[i] * k + 17, fmt(M[i], 1)); pie = "kN·m, en el lado traccionado"; }
    return s + texto(w - 6, H - 6, pie, "end", `font-size="13" fill="${GT}"`);
  }, `Pilar y viga con un rodillo: ${modo.toLowerCase()}`);
}

// Superposición del método de la flexibilidad: cargas + X · estado unidad = total. f: salida de flexibilidadIndirecta
export function svgSuperposicion(f, { q = 0 }, k) {
  const w = 440, H = 262, { h, L } = f, e = Math.min(84 / L, 84 / h), PX = f.bH.map((x) => x * f.X), M = Math.max(maxM(f.P0, q, L), maxM(PX, 0, L), maxM(f.P, q, L), 1e-9), g = 26 / M, tit = [["Cargas,", "con X = 0"], ["Hiperestática,", `X = ${fmt(f.X, 1)} ${k ? "kN·m" : "kN"}`], ["Resultado:", "la suma"]];
  return caja(w, H, (flecha) => [[f.P0, q], [PX, 0], [f.P, q]].map(([P, c], i) => {
    const x = 34 + 147 * i, y = 168, d = codo({ x, y, e, h, L }), z = (v) => fmt(Math.abs(v), 1); let s = texto(74 + 147 * i, 18, tit[i][0], "middle", 'font-weight="700" font-size="14"') + texto(74 + 147 * i, 36, tit[i][1], "middle", `font-size="14" ${i === 1 ? `fill="${RO}" font-weight="700"` : ""}`);
    s += d.momentos(P, c, g) + d.base(TI, 2.4) + rayas(x, y, 28) + bola(...d.C, 3.6, TI) + bola(...d.D, 3.6, TI);
    if (i < 2 ? k !== 0 : true) s += `<path d="M${f1(d.D[0])},${f1(d.D[1] + 3)} l-6,10 h12 z" fill="#fff" stroke="${TI}" stroke-width="1.4"/>` + traza(`M${f1(d.D[0] - 9)},${f1(d.D[1] + 17)} h18`, TI, 1.6);
    if (i < 2 && k === 1) s += rotula(x, y - 6); if (i < 2 && k === 2) s += rotula(x, d.C[1] + 7);
    if (i === 1 && !k) s += f.X >= 0 ? flecha(f1(d.D[0]), f1(d.D[1] + 40), f1(d.D[0]), f1(d.D[1] + 6)) : flecha(f1(d.D[0]), f1(d.D[1] + 6), f1(d.D[0]), f1(d.D[1] + 40));
    s += texto(74 + 147 * i, 204, `base: ${z(P[0])}`, "middle", `font-size="13.5" fill="${AZ}" font-weight="600"`) + texto(74 + 147 * i, 223, `esquina: ${z(P[1])}`, "middle", `font-size="13.5" fill="${AZ}" font-weight="600"`);
    return s + (i < 2 ? texto(150 + 147 * i, 112, i ? "=" : "+", "middle", 'font-size="20" font-weight="700"') : "");
  }).join("") + texto(w - 6, H - 8, "flectores en kN·m, en el lado traccionado", "end", `font-size="13" fill="${GT}"`), "Flectores por las cargas en la estructura base, por la hiperestática y su suma");
}

// Viga continua, hiperestáticas elegidas y matriz de flexibilidad
export function svgViga(n, r, momentos) {
  const w = 440, m = n - 1, x0 = 32, a = (w - 64) / n, y = 48, c = Math.min(46, 260 / m), X = (w - m * c) / 2, Y = 122, H = Y + m * c + 34, mx = Math.max(...r.M.flat().map(Math.abs)), d = mx >= 10 ? 1 : 2;
  return caja(w, H, (flecha) => {
    let s = traza(`M${x0},${y} H${w - x0}`, AZ, 4); for (let i = 0; i <= n; i++) { const x = x0 + i * a, int = i > 0 && i < n; if (!int || momentos) s += apoyo(x, y, [i ? 0 : 1, 1, 0]);
      if (int) s += momentos ? rotula(x, y) + momento(x - 9, y - 4, 1, RO, 9).replace(/stroke-width="2.2"/, 'stroke-width="1.6"') : flecha(f1(x), y + 38, f1(x), y + 6); if (int) s += rot(x, momentos ? y - 24 : y + 54, `X${"₁₂₃₄₅₆₇"[i - 1]}`, RO); }
    r.M.forEach((f, i) => f.forEach((v, j) => { const t = Math.abs(v) / mx, cl = `rgb(${Math.round(255 - 130 * t)},${Math.round(255 - 88 * t)},${Math.round(255 - 45 * t)})`; s += `<rect x="${f1(X + j * c)}" y="${f1(Y + i * c)}" width="${f1(c)}" height="${f1(c)}" fill="${v ? cl : "#fff"}" stroke="#b9c4ce"/>` + texto(f1(X + (j + 0.5) * c), f1(Y + (i + 0.5) * c + 4.5), v ? fmt(v, d) : "0", "middle", `font-size="${c < 40 ? 12 : 13}" ${v ? "" : `fill="${GR}"`}`); }));
    return s + texto(w / 2, H - 8, momentos ? "flexibilidad, en unidades de L/EI" : "flexibilidad, en unidades de L³/EI", "middle", `font-size="13.5" fill="${GT}"`);
  }, `Viga continua de ${n} vanos con ${momentos ? "los momentos en los apoyos" : "las reacciones"} como hiperestáticas y su matriz de flexibilidad`);
}
