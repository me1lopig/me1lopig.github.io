// Dibujos SVG de los interactivos del tema 4.
import { fmt } from "./barras.js";
import { caja, texto, traza, HALO, TI, AZ, RO, OC, CL, GR } from "./dibujos.js";
import { momento } from "./dibujos2.js";
import { bola, apoyo, rayas } from "./dibujos3.js";
import { leyes, extremo } from "./cargas.js";

const f1 = (x) => x.toFixed(1), AZC = "#cfe0f1", OCC = "#f3d9b8", GT = "#51606e";
const pared = (x, y, izq) => { let s = traza(`M${x},${y - 26} v52`, TI, 2.2); for (let k = 0; k < 5; k++) s += traza(`M${x},${y - 22 + 10 * k} l${izq ? -8 : 8},8`, GR, 1.1); return s; };
const rot = (x, y, s, c = AZ, a = "middle") => texto(f1(x), f1(y), s, a, `${HALO} font-size="13.5" font-weight="700" fill="${c}"`);
// Carga repartida vertical sobre un tramo horizontal; q > 0 hacia abajo
const reparto = (flecha, x1, x2, y, q, alto = 30, dec = 0) => { const n = Math.max(3, Math.round((x2 - x1) / 26)), ab = q > 0; let s = traza(`M${x1},${y - alto} H${x2}`, RO, 1.8);
  for (let k = 0; k <= n; k++) { const x = f1(x1 + ((x2 - x1) * k) / n); s += ab ? flecha(x, y - alto, x, y - 5, RO, 1.6) : flecha(x, y - 5, x, y - alto, RO, 1.6); } return s + rot((x1 + x2) / 2, y - alto - 8, `${fmt(Math.abs(q), dec)} kN/m`, RO); };
// Diagrama de flectores de una barra horizontal, en el lado traccionado. e: px por kN·m
const diagrama = (l, X, y, e) => `<path d="M${f1(X(0))},${y} L${l.map((p) => `${f1(X(p.x))},${f1(y + p.M * e)}`).join(" L")} L${f1(X(l.at(-1).x))},${y} z" fill="${AZC}" stroke="${AZ}" stroke-width="1.4"/>`;

// Interactivo 1: barra aislada con una carga y sus fuerzas de empotramiento. b: barra calculada con los extremos fijos
export function svgEmpotrada({ b, carga, valor, a, artJ, artI }) {
  const w = 440, h = 330, x0 = 66, x1 = 374, y = 92, X = (x) => x0 + ((x1 - x0) * x) / b.L, l = leyes(b, 80), m = extremo(l), yM = 236, e = 52 / Math.max(Math.abs(m.M), 1e-9), P = b.Pe;
  return caja(w, h, (flecha) => {
    let s = pared(x0, y, true) + pared(x1, y, false); const k = 15 / Math.max(...l.map((p) => Math.abs(p.v)), 1e-12);
    s += traza(`M${x0},${y} H${x1}`, GR, 1.4, 'stroke-dasharray="6 4"') + traza("M" + l.map((p) => `${f1(X(p.x))},${f1(y - p.v * k)}`).join(" L"), AZ, 4);
    if (artI) s += `<circle cx="${x0 + 6}" cy="${y}" r="5.5" fill="#fff" stroke="${AZ}" stroke-width="2.2"/>`; if (artJ) s += `<circle cx="${x1 - 6}" cy="${y}" r="5.5" fill="#fff" stroke="${AZ}" stroke-width="2.2"/>`;
    if (carga === "Repartida") s += reparto(flecha, x0 + 4, x1 - 4, y, valor); else { const x = X(a); s += (valor > 0 ? flecha(f1(x), y - 50, f1(x), y - 6) : flecha(f1(x), y - 6, f1(x), y - 50)) + rot(x, y - 58, `${fmt(Math.abs(valor), 0)} kN`, RO); }
    [[x0, P[1], P[2], -1], [x1, P[4], P[5], 1]].forEach(([x, V, M, d]) => { const xx = x + d * 34;
      if (Math.abs(V) > 0.005) s += (V > 0 ? flecha(xx, y + 54, xx, y + 14, OC, 2.4) : flecha(xx, y + 14, xx, y + 54, OC, 2.4)) + rot(Math.min(Math.max(xx, 34), w - 34), y + 71, `${fmt(V, 2)}`, OC);
      if (Math.abs(M) > 0.005) s += momento(x + d * 34, y - 14, M, OC, 14) + rot(Math.min(Math.max(xx, 34), w - 34), y - 38, `${fmt(M, 2)}`, OC); });
    s += diagrama(l, X, yM, e) + traza(`M${x0},${yM} H${x1}`, TI, 2.4);
    [[l[0], x0 + 4, "start"], [l.at(-1), x1 - 4, "end"]].forEach(([p, x, an]) => { if (Math.abs(p.M) > 0.005) s += rot(x, yM + p.M * e + (p.M > 0 ? 16 : -7), fmt(Math.abs(p.M), 2), AZ, an); });
    const c = extremo(l.filter((p) => p.x > 0.12 * b.L && p.x < 0.88 * b.L && p.M * valor > 0).concat([{ M: 0 }])); if (Math.abs(c.M) > 0.005) s += rot(X(c.x), yM + c.M * e + (c.M > 0 ? 17 : -8), fmt(Math.abs(c.M), 2));
    return s + texto(6, h - 8, "ocre: fuerzas de empotramiento", "start", `font-size="13" fill="${GT}"`) + texto(w - 6, h - 8, "azul: flectores (kN·m)", "end", `font-size="13" fill="${GT}"`);
  }, `Barra con carga ${carga.toLowerCase()} y sus fuerzas de empotramiento`);
}

// Interactivo 2: viga de dos vanos en uno de los estados. r: resultado; em, ev: escalas comunes a los tres estados
export function svgEstado({ r, estado, L1, L2, q, M0, em, ev }) {
  const w = 440, h = 312, x0 = 34, x2 = 410, X = (x) => x0 + ((x2 - x0) * x) / (L1 + L2), y = 82, yM = 216, xb = X(L1);
  return caja(w, h, (flecha) => {
    let s = pared(x0, y, true) + traza(`M${x0},${y} H${x2}`, GR, 1.4, 'stroke-dasharray="6 4"') + apoyo(xb, y + 3, [0, 1, 0]) + apoyo(x2, y + 3, [1, 1, 0]);
    const ls = r.B.map((b) => leyes(b, 60)), O = [0, L1];
    ls.forEach((l, k) => (s += traza("M" + l.map((p) => `${f1(X(O[k] + p.x))},${f1(y - p.v * ev)}`).join(" L"), AZ, 4)));
    if (estado !== "b2") s += reparto(flecha, x0 + 4, xb, y - 8, q, 28);
    if (estado === "b1") s += `<rect x="${f1(xb - 9)}" y="${y - 9}" width="18" height="18" rx="2" fill="${TI}"/>` + rot(xb + 16, y - 12, `bloqueo: ${fmt(M0, 1)} kN·m`, OC, "start"); else s += bola(xb, y, 6);
    if (estado === "b2") s += momento(xb, y, 1, RO, 20) + rot(xb, y - 32, `${fmt(M0, 1)} kN·m`, RO);
    ls.forEach((l, k) => { const x = (t) => X(O[k] + t); s += diagrama(l, x, yM, em); }); s += traza(`M${x0},${yM} H${x2}`, TI, 2.4);
    const a = ls[0], pon = (x, M, an = "middle") => (Math.abs(M) > 0.05 ? rot(x, yM + M * em + (M > 0 ? 17 : -8), fmt(Math.abs(M), 1), AZ, an) : "");
    s += pon(x0 + 4, a[0].M, "start") + pon(xb - 5, a.at(-1).M, "end") + (Math.abs(a.at(-1).M - ls[1][0].M) > 0.05 ? pon(xb + 5, ls[1][0].M, "start") : "");
    const c = a.filter((p) => p.x > 0.15 * L1 && p.x < 0.85 * L1), m = extremo(c); if (estado !== "b2" && m.M > 0) s += pon(X(m.x), m.M);
    return s + texto(w - 6, h - 8, "flectores (kN·m), en el lado traccionado", "end", `font-size="13" fill="${GT}"`);
  }, `Viga de dos vanos, estado ${estado}`);
}

// Interactivo 3: temperatura en una barra. t: resultado de termica(); caso: "Libre" | "Biempotrada" | "Empotrada-articulada"
export function svgTermica({ t, Ts, Ti, caso, L }) {
  const w = 440, h = 330, x0 = 52, x1 = 388, y = 70, g = 15, libre = caso === "Libre", art = caso === "Empotrada-articulada", n = 40, yP = 176, H = 84, m = Math.max(Math.abs(Ts), Math.abs(Ti), 1);
  return caja(w, h, (flecha) => {
    const flex = t.k * (L * L) / 8, fmax = Math.max(Math.abs(flex), 1e-9), es = Math.min(20 / fmax, 700), forma = (s) => (libre ? 4 * s * (1 - s) * flex * es : art ? -t.k * L * L * (s * s * (1 - s)) / 4 * es * -1 : 0), al = libre ? Math.max(-14, Math.min(14, t.dL * 3000)) : 0;
    const col = (T) => { const k = Math.min(1, Math.abs(T) / 40); return T >= 0 ? `rgb(${Math.round(243 - 40 * k)},${Math.round(225 - 125 * k)},${Math.round(215 - 145 * k)})` : `rgb(${Math.round(215 - 120 * k)},${Math.round(228 - 80 * k)},243)`; };
    let s = ""; const pt = (k, d) => `${f1(x0 + ((x1 - x0 + al) * k) / n)},${f1(y - forma(k / n) + d)}`, K = Array.from({ length: n + 1 }, (_, k) => k), id = "gt" + Math.random().toString(36).slice(2, 8);
    s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col(Ts)}"/><stop offset="1" stop-color="${col(Ti)}"/></linearGradient></defs>`;
    s += `<path d="M${K.map((k) => pt(k, -g)).join(" L")} L${[...K].reverse().map((k) => pt(k, g)).join(" L")} z" fill="url(#${id})" stroke="${AZ}" stroke-width="2"/>`;
    if (libre) s += apoyo(x0, y + g, [1, 1, 0]) + apoyo(x1 + al, y + g, [0, 1, 0]); else { s += pared(x0, y, true) + (art ? `<circle cx="${x1}" cy="${y}" r="5.5" fill="#fff" stroke="${AZ}" stroke-width="2.2"/>` + pared(x1 + 6, y, false) : pared(x1, y, false)); }
    s += rot((x0 + x1) / 2, y - g - 26, `arriba ${Ts > 0 ? "+" : ""}${fmt(Ts, 0)} °C`, RO) + rot((x0 + x1) / 2, y + g + 34, `abajo ${Ti > 0 ? "+" : ""}${fmt(Ti, 0)} °C`, RO);
    // Perfiles en el canto: temperatura y tensión
    const perfil = (xc, a, b, max, tit, u, dec, cp, cn) => { const q = 62 / Math.max(max, 1e-9), xa = xc + a * q, xb = xc + b * q, y1 = yP + 18, y2 = y1 + H; let r = texto(xc, yP + 2, tit, "middle", 'font-weight="700" font-size="14"');
      const zona = (p1, v1, p2, v2) => `<path d="M${f1(xc)},${f1(p1)} L${f1(xc + v1 * q)},${f1(p1)} L${f1(xc + v2 * q)},${f1(p2)} L${f1(xc)},${f1(p2)} z" fill="${v1 + v2 >= 0 ? cp[0] : cn[0]}" stroke="${v1 + v2 >= 0 ? cp[1] : cn[1]}" stroke-width="1.3"/>`;
      if (a * b < 0) { const z = y1 + (H * a) / (a - b); r += zona(y1, a, z, 0) + zona(z, 0, y2, b); } else if (Math.abs(a) + Math.abs(b) > 1e-6) r += zona(y1, a, y2, b);
      const et = (v, x, yy) => rot(x + (v >= 0 ? 6 : -6), yy, fmt(v, dec), TI, v >= 0 ? "start" : "end"); return r + traza(`M${xc},${y1 - 4} V${y2 + 4}`, TI, 2) + et(a, xa, y1 + 6) + et(b, xb, y2 + 2) + texto(xc, y2 + 22, u, "middle", `font-size="13" fill="${GT}"`); };
    s += perfil(118, Ts, Ti, m, "Temperatura", "°C", 0, ["#f6dcd8", RO], [AZC, AZ]);
    const S = Math.max(Math.abs(t.ss), Math.abs(t.si)); s += perfil(322, t.ss, t.si, Math.max(S, 1e-6), art ? "Tensión en I" : "Tensión", S < 1e-6 ? "nula en toda la barra" : "MPa (tracción +)", 1, [AZC, AZ], [OCC, OC]);
    return s;
  }, `Barra ${caso.toLowerCase()} con ${Ts} grados arriba y ${Ti} abajo`);
}

// Interactivo 4: pórtico de cinco nudos con cargas en la viga, movimiento del apoyo 4 y temperatura
export function svgPorticoQ({ nudos, cargas, apoyos }, r, modo, { qc, Tb, dT, dx, dy }) {
  const w = 440, h = 410, e = 46, x0 = 128, y0 = 348, X = (x) => x0 + x * e, Y = (y) => y0 - y * e;
  return caja(w, h, (flecha) => {
    let s = "", tx = ""; const def = modo === "Deformada", ls = r.B.map((b) => leyes(b, 60)), P0 = (b) => nudos[b.i - 1], pto = (b, x, d) => { const c = Math.cos(b.a), z = Math.sin(b.a), [p, q] = P0(b); return [X(p) + (x * c) * e - d * z, Y(q) - (x * z) * e - d * c]; };
    if (def) {
      const m = Math.max(...ls.flat().map((p) => Math.hypot(p.u, p.v)), 1e-12), f = 36 / (m * e); for (const b of r.B) s += traza(`M${pto(b, 0, 0).map(f1)} L${pto(b, b.L, 0).map(f1)}`, GR, 1.5, 'stroke-dasharray="6 4"');
      r.B.forEach((b, k) => (s += traza("M" + ls[k].map((p) => pto(b, p.x + p.u * f, p.v * f * e).map(f1).join(",")).join(" L"), AZ, 3.6)));
      const N = (k) => [X(nudos[k][0] + r.u[3 * k] * f), Y(nudos[k][1] + r.u[3 * k + 1] * f)]; nudos.forEach((_, k) => (s += bola(...N(k))));
      s += Object.entries(apoyos).map(([k, a]) => apoyo(...N(k - 1), a)).join("");
      if (qc) s += reparto(flecha, X(0) + 6, X(4) - 6, Y(3) - 2, qc, 22);
      const H = cargas[2]?.[0]; if (H) s += (H > 0 ? flecha(X(0) - 62, Y(3), X(0) - 12, Y(3)) : flecha(X(0) - 12, Y(3), X(0) - 62, Y(3))) + rot(X(0) - 38, Y(3) - 10, `${fmt(Math.abs(H), 0)} kN`, RO);
      if (Tb) s += rot(X(1.6), Y(4.5) - 22, `${Tb > 0 ? "+" : "−"}${Math.abs(Tb)} °C`, OC, "end"); if (dT) s += rot(X(2), Y(3) + 34, `arriba ${dT > 0 ? "+" : "−"}${Math.abs(dT)} °C`, OC);
      if (dx || dy) s += rot(X(4) - 46, Y(0) - 4, [dx ? `Δx ${fmt(dx, 0)}` : "", dy ? `Δy ${fmt(-dy, 0)}` : ""].filter(Boolean).join(", ") + " mm", OC, "end");
      tx = `movimientos ampliados ${fmt(f, 0)} veces`;
    } else {
      const c = { "Axil N": "N", "Cortante V": "V", "Flector M": "M" }[modo], m = Math.max(...ls.flat().map((p) => Math.abs(p[c])), 1e-9), f = 38 / m, z = c === "M" ? -1 : 1; let et = "";
      r.B.forEach((b, k) => { const l = ls[k]; let g = [l[0]]; const cierra = () => { if (g.length > 1) { const pos = c === "M" || g.reduce((a, p) => a + p[c], 0) >= 0; s += `<path d="M${pto(b, g[0].x, 0).map(f1)} L${g.map((p) => pto(b, p.x, p[c] * f * z).map(f1).join(",")).join(" L")} L${pto(b, g.at(-1).x, 0).map(f1)} z" fill="${pos ? AZC : OCC}" stroke="${pos ? AZ : OC}" stroke-width="1.2"/>`; } };
        for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i]; if (p[c] * q[c] < 0) { const t = p[c] / (p[c] - q[c]), o = { x: p.x + t * (q.x - p.x), [c]: 0 }; g.push(o); cierra(); g = [o]; } g.push(q); } cierra();
        const pon = (t, v) => { if (Math.abs(v) < 0.05) return; const [x, y] = pto(b, t * b.L, Math.sign(v) * z * (Math.abs(v) * f + 13)); et += rot(x, y + 5, fmt(c === "M" ? Math.abs(v) : v, 1), c === "M" || v > 0 ? AZ : OC); };
        const [t1, t2] = [[0.1, 0.64], [0.3, 0.84], [0.12, 0.76], [0.22, 0.88], [0.14, 0.92]][k];
        if (c === "M") { pon(t1, b.MI); pon(t2, b.MJ); if (b.acc.length && qc) { const q = l.filter((p) => p.x > 0.25 * b.L && p.x < 0.75 * b.L), mm = extremo(q); if (mm.M * b.MI < 0 && k === 2) pon(mm.x / b.L, mm.M); } }
        else if (k === 2 && c === "V" && qc) { pon(0.1, l[0].V); pon(0.9, l.at(-1).V); } else pon(0.5, l[30][c]); });
      for (const b of r.B) s += traza(`M${pto(b, 0, 0).map(f1)} L${pto(b, b.L, 0).map(f1)}`, TI, 3);
      s += nudos.map((n) => bola(X(n[0]), Y(n[1]), 4.5, TI)).join("") + Object.entries(apoyos).map(([k, a]) => apoyo(X(nudos[k - 1][0]), Y(nudos[k - 1][1]), a)).join("") + et;
      tx = c === "M" ? "kN·m, en el lado traccionado" : c === "N" ? "kN · azul: tracción, ocre: compresión" : "kN · signo según los ejes de cada barra";
    }
    return s + texto(w - 6, h - 8, tx, "end", `font-size="13" fill="${GT}"`);
  }, `Pórtico de cinco nudos: ${modo.toLowerCase()}`);
}
