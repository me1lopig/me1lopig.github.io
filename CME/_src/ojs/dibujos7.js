// Dibujos SVG de la calculadora del tema 7: una estructura plana cualquiera, con sus datos o sus resultados.
import { fmt } from "./barras.js";
import { caja, texto, traza, HALO, TI, AZ, RO, OC, GR } from "./dibujos.js";
import { momento } from "./dibujos2.js";
import { bola } from "./dibujos3.js";
import { curva } from "./programa.js";
const f1 = (x) => (+x).toFixed(1), AZC = "#cfe0f1", OCC = "#f3d9b8", GT = "#51606e";
const rot = (x, y, s, c = AZ, a = "middle", t = 13) => texto(f1(x), f1(y), s, a, `${HALO} font-size="${t}" font-weight="700" fill="${c}"`);
const en = (x, y, a, s) => `<g transform="translate(${f1(x)},${f1(y)}) rotate(${f1(a)})">${s}</g>`;
const suelo = (w = 30) => traza(`M${-w / 2},0 h${w}`, TI, 1.9) + [0, 1, 2, 3].map((k) => traza(`M${-w / 2 + 6 + 7 * k},0 l-5,7`, GR, 1.1)).join("");
const TRI = `<path d="M0,0 l-9,14 h18 z" fill="#fff" stroke="${TI}" stroke-width="1.6"/>`, RUEDAS = [-5, 5].map((d) => `<circle cx="${d}" cy="18" r="3.4" fill="#fff" stroke="${TI}" stroke-width="1.3"/>`).join("");
const muelle = (L = 34) => traza(`M0,0 V6 ${Array.from({ length: 8 }, (_, k) => `L${k % 2 ? 6 : -6},${f1(8 + ((L - 14) * (k + 0.5)) / 8)}`).join(" ")} L0,${L - 6} V${L}`, OC, 1.8) + en(0, L, 0, suelo(24));
const espiral = traza("M" + Array.from({ length: 37 }, (_, k) => { const t = (k / 36) * 4.5 * Math.PI, r = 3 + (k / 36) * 11; return `${f1(r * Math.cos(t))},${f1(r * Math.sin(t))}`; }).join(" L"), OC, 1.8);
// Apoyo con los movimientos impedidos [u, v, θ]. a: giro del dibujo, para empotrar vigas en una pared
function apoyo([u, v, t], a) {
  if (u && v) return t ? en(0, 0, a, suelo()) : TRI + en(0, 14, 0, suelo());
  if (t) return en(0, 0, v ? 0 : 90, `<rect x="-12" y="1" width="24" height="5" fill="#fff" stroke="${TI}" stroke-width="1.4"/>` + en(0, -8, 0, RUEDAS) + en(0, 14, 0, suelo()));
  return v || u ? en(0, 0, v ? 0 : 90, TRI + RUEDAS + en(0, 21.5, 0, suelo())) : "";
}

// d: tablas del programa; r: su resultado; modo: Datos, Deformada, Axil N, Cortante V o Flector M
export function svgCalculadora(d, r, modo) {
  const xs = d.nudos.map((p) => p[0]), ys = d.nudos.map((p) => p[1]), W = Math.max(...xs) - Math.min(...xs), H = Math.max(...ys) - Math.min(...ys), w = 440, mg = 62, es = Math.min((w - 2 * mg) / Math.max(W, 1e-9), 250 / Math.max(H, 1e-9)), h = Math.round(H * es + 2 * mg + 34);
  const x0 = (w - W * es) / 2 - Math.min(...xs) * es, y0 = h - 34 - mg + Math.min(...ys) * es, X = (x) => x0 + x * es, Y = (y) => y0 - y * es, ls = r.B.map((b) => curva(b, 40)), LL = Math.max(W, H);
  const pto = (b, x, n) => [X(b.X[0]) + x * b.c * es - n * b.s, Y(b.X[1]) - x * b.s * es - n * b.c];     // n: píxeles hacia +y′
  const peque = d.barras.length > 9, tl = peque ? 12 : 13;
  return caja(w, h, (flecha) => {
    const def = modo === "Deformada", datos = modo === "Datos", m = Math.max(...ls.flat().map((p) => Math.hypot(p.u, p.v)), 1e-12), f = def ? Math.min(30, 0.09 * LL * es) / (m * es) : 0; let s = "", pie = "";
    const N = (k) => [X(d.nudos[k][0] + r.u[3 * k] * f), Y(d.nudos[k][1] + r.u[3 * k + 1] * f)];
    const sop = () => d.apoyos.map(([k, ...a]) => { const b = r.B.filter((q) => q.i === k || q.j === k), hor = b.length === 1 && Math.abs(b[0].s) < 0.3, lado = hor ? (b[0].i === k ? b[0].c > 0 : b[0].c < 0) : 0, [x, y] = N(k - 1); return en(x, y, 0, apoyo(a, hor ? (lado ? 90 : -90) : 0)); }).join("")
      + d.muelles.map(([k, kx, ky, kt]) => { const [x, y] = N(k - 1); return en(x, y, 0, (kx ? en(0, 0, 90, muelle()) : "") + (ky ? muelle() : "") + (kt ? espiral : "")); }).join("");
    const tir = (b) => !b.EI, ocupado = (k, ux, uy) => r.B.some((b) => (b.i === k ? ux * b.c + uy * b.s : b.j === k ? -ux * b.c - uy * b.s : 0) > 0.9);   // ux, uy: hacia dónde queda la cola de la flecha
    const rotulas = () => r.B.map((b, k) => tir(b) ? "" : [b.rI && [0, 10], b.rJ && [40, -10]].filter(Boolean).map(([i, o]) => { const p = ls[k][i], q = pto(b, p.x + p.u * f + o / es, p.v * f * es); return `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="${peque ? 3.4 : 4.2}" fill="#fff" stroke="${RO}" stroke-width="1.8"/>`; }).join("")).join("");
    const ejes = (c, g, ex = "") => r.B.map((b) => traza(`M${pto(b, 0, 0).map(f1)} L${pto(b, b.L, 0).map(f1)}`, c, tir(b) ? 0.65 * g : g, ex)).join("");
    if (datos) {
      s += sop() + ejes(AZ, 3.4) + rotulas();
      const qm = Math.max(...d.repartidas.map((q) => Math.hypot(q[1], q[2])), 1e-9);
      for (const [k, qx, qy] of d.repartidas) { const b = r.B[k - 1], q = Math.hypot(qx, qy); if (!q) continue; const L = 14 + (16 * q) / qm, ux = qx / q, uy = -qy / q, n = Math.max(3, Math.min(8, Math.round((b.L * es) / 26))), sep = Math.abs(ux * -b.s + uy * -b.c) < 0.2 ? 0 : 5, p = (i) => { const [x, y] = pto(b, b.L * (0.06 + (0.88 * i) / n), 0); return [x - ux * sep, y - uy * sep]; };
        s += traza(`M${p(0).map((v, i) => f1(v - (i ? uy : ux) * L))} L${p(n).map((v, i) => f1(v - (i ? uy : ux) * L))}`, RO, 1.4); for (let i = 0; i <= n; i++) { const [x, y] = p(i); s += flecha(f1(x - ux * L), f1(y - uy * L), f1(x), f1(y), RO, 1.4); }
        const hor = Math.abs(ux) > 0.6, [x, y] = hor ? [p(0), p(n)].reduce((a, b2) => (b2[1] < a[1] ? b2 : a)) : p(n / 2), lx = x - ux * (L + (hor ? 0 : 12)), ly = y - uy * (L + 12) - (hor ? 9 : 0), et = `${fmt(q, 1).replace(/,0$/, "")} kN/m`; s += rot(Math.max(28, Math.min(w - 28, lx)), ly + (uy > 0.5 ? 2 : uy < -0.5 ? 10 : 0), et, RO); }
      for (const [k, fx, fy, mo] of d.cargas) { const [x, y] = N(k - 1), sx = Math.sign(fx), sy = Math.sign(fy), v = (z) => `${fmt(Math.abs(z), 1).replace(/,0$/, "")}`; if (fx) { const a = ocupado(k, -sx, 0) ? [9, 44] : [-44, -9]; s += flecha(f1(x + sx * a[0]), f1(y), f1(x + sx * a[1]), f1(y), RO, 2.4) + rot(x + (sx * (a[0] + a[1])) / 2 - sx * 4, y - 9, `${v(fx)} kN`, RO); }
        if (fy) { const a = ocupado(k, 0, -sy) ? [9, 40] : [-44, -9], e = y - sy * (a[0] < 0 ? a[0] : a[1]); s += flecha(f1(x), f1(y - sy * a[0]), f1(x), f1(y - sy * a[1]), RO, 2.4) + rot(x + (a[0] > 0 ? 7 : 6), e + (e > y ? 0 : 10), `${v(fy)} kN`, RO, x > w - 66 ? "end" : "start"); }
        if (mo) s += momento(x, y, mo, RO, 18) + rot(x, y - 25, `${v(mo)} kN·m`, RO); }
      for (const [k, tm, tg] of d.termicas) { const b = r.B[k - 1], [x, y] = pto(b, b.L / 2, 16); s += rot(x, y, [tm && `${tm > 0 ? "+" : ""}${fmt(tm, 0)} °C`, tg && `${fmt(tg, 0)} °C/m`].filter(Boolean).join(", "), OC, b.s > 0.2 ? "end" : "middle"); }
      for (const [k, dx, dy] of d.asientos) { const [x, y] = N(k - 1); s += rot(Math.min(x, w - 50), y + 40, [dx && `${fmt(1000 * dx, 0)} mm →`, dy && `${fmt(Math.abs(1000 * dy), 0)} mm ${dy < 0 ? "↓" : "↑"}`].filter(Boolean).join(", "), OC); }
      r.B.forEach((b, k) => { const [x, y] = pto(b, b.L * 0.5, 0), c = 8.5; s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${c}" fill="#fff" stroke="${AZ}" stroke-width="1.2"/>` + texto(f1(x), f1(y + 4.2), k + 1, "middle", `font-size="12" font-style="italic" fill="${AZ}"`); });
      d.nudos.forEach((_, k) => { const [x, y] = N(k); s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="8.5" fill="${TI}"/>` + texto(f1(x), f1(y + 4.4), k + 1, "middle", 'font-size="12" font-weight="700" fill="#fff"'); }); pie = "nudos en negro, barras en azul";
    } else if (def) {
      s += ejes(GR, 1.4, 'stroke-dasharray="6 4"') + sop() + r.B.map((b, k) => traza("M" + ls[k].map((p) => pto(b, p.x + p.u * f, p.v * f * es).map(f1).join(",")).join(" L"), AZ, 3.2)).join("") + rotulas() + d.nudos.map((_, k) => bola(...N(k), 4.6)).join("");
      pie = `movimientos ampliados ${fmt(f, f < 10 ? 1 : 0)} veces`;
    } else {
      let tirantes = ""; const c = { "Axil N": "N", "Cortante V": "V", "Flector M": "M" }[modo], mx = Math.max(...ls.flat().map((p) => Math.abs(p[c])), 1e-9), nulo = mx < 1e-6, g = Math.min(34, 0.13 * LL * es) / mx, z = c === "M" ? -1 : 1, et = [], puestas = d.nudos.map((_, k) => [...N(k), 6]);
      if (!nulo) r.B.forEach((b, k) => { const l = ls[k]; if (tir(b)) { if (c === "N" && Math.abs(l[20].N) > 1e-6 * mx) { tirantes += traza(`M${pto(b, 0, 0).map(f1)} L${pto(b, b.L, 0).map(f1)}`, l[20].N > 0 ? AZ : OC, 2.5 + (5 * Math.abs(l[20].N)) / mx); et.push([b, l[20].N, [0.5, 0.4, 0.6], 1]); } return; } let t = [l[0]]; const cierra = () => { if (t.length > 1) { const pos = c === "M" || t.reduce((a, p) => a + p[c], 0) >= 0; s += `<path d="M${pto(b, t[0].x, 0).map(f1)} L${t.map((p) => pto(b, p.x, p[c] * g * z).map(f1).join(",")).join(" L")} L${pto(b, t.at(-1).x, 0).map(f1)} z" fill="${pos ? AZC : OCC}" stroke="${pos ? AZ : OC}" stroke-width="1.1"/>`; } };
        for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i]; if (p[c] * q[c] < 0) { const o = { x: p.x + (p[c] / (p[c] - q[c])) * (q.x - p.x), [c]: 0 }; t.push(o); cierra(); t = [o]; } t.push(q); } cierra();
        const A = l[0][c], Z = l.at(-1)[c]; if (Math.abs(A - Z) < 1e-6 * mx && c !== "M") et.push([b, A, [0.5, 0.36, 0.64]]); else { et.push([b, A, [0.08, 0.17, 0.26]], [b, Z, [0.92, 0.83, 0.74]]); if (c === "M") { const v = l.slice(4, -4).reduce((a, p) => (Math.abs(p.M) > Math.abs(a.M) ? p : a)); if (Math.abs(v.M) > 1.02 * Math.max(Math.abs(A), Math.abs(Z)) || v.M * A < 0 && v.M * Z < 0) et.push([b, v.M, [v.x / b.L]]); } } });
      s += ejes(TI, 2.6) + tirantes + sop() + rotulas() + d.nudos.map((_, k) => bola(...N(k), 3.8, TI)).join("");
      for (const [b, v, ts, enc] of et.sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))) { if (Math.abs(v) < 0.004 * mx || Math.abs(v) < 0.05) continue; const t = fmt(c === "M" ? Math.abs(v) : v, 1), an = 3.7 * t.length + 2, sit = ts.map((u) => pto(b, u * b.L, enc ? (Math.abs(b.c) < 0.3 ? 0 : 13 * Math.sign(b.c)) : Math.sign(v) * z * (Math.abs(v) * g + 11))), q = sit.find(([a, o]) => puestas.every(([p, e, n]) => Math.abs(a - p) > an + n || Math.abs(o - e) > 13)); if (!q && peque) continue; const [x, y] = q ?? sit[0]; puestas.push([x, y, an]); s += rot(Math.max(an, Math.min(w - an, x)), y + 4.5, t, c === "M" || v > 0 ? AZ : OC, "middle", tl); }
      pie = nulo ? `${c === "N" ? "sin axiles" : c === "V" ? "sin cortantes" : "sin flectores"}` : c === "M" ? "kN·m, en el lado traccionado" : c === "N" ? "kN · azul: tracción, ocre: compresión" : "kN · signo según los ejes de cada barra";
    }
    return s + texto(w - 6, h - 6, pie, "end", `font-size="13" fill="${GT}"`);
  }, `Estructura de ${d.nudos.length} nudos y ${d.barras.length} barras: ${modo.toLowerCase()}`);
}
