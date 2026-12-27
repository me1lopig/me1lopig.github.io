// Dibujos SVG de los interactivos del tema 5.
import { fmt } from "./barras.js";
import { caja, texto, traza, HALO, TI, AZ, RO, OC, GR } from "./dibujos.js";
import { bola, apoyo, rayas } from "./dibujos3.js";
import { leyes, extremo } from "./cargas.js";
const f1 = (x) => (+x).toFixed(1), AZC = "#cfe0f1", OCC = "#f3d9b8", GT = "#51606e";
const rot = (x, y, s, c = AZ, a = "middle") => texto(f1(x), f1(y), s, a, `${HALO} font-size="13.5" font-weight="700" fill="${c}"`);
const espiral = (x, y, c = OC) => traza("M" + Array.from({ length: 41 }, (_, k) => { const t = (k / 40) * 4.5 * Math.PI, r = 3 + (k / 40) * 12; return `${f1(x + r * Math.cos(t))},${f1(y + r * Math.sin(t))}`; }).join(" L"), c, 1.8);
const grupo = (x, y, a, s) => `<g transform="translate(${f1(x)},${f1(y)}) rotate(${f1(a)})">${s}</g>`;

// Estructura plana con su deformada o un diagrama. ops: { ancho, alto, muelles, giro, rotulas: [[barra, extremo]…], q: [[barra, valor]…], pie }
export function svgMarco(e, r, modo, ops = {}) {
  const { nudos, apoyos, cargas = {}, giro = {}, muelles = {} } = e, w = 440, h = ops.alto ?? 380, xs = nudos.map((n) => n[0]), ys = nudos.map((n) => n[1]), W = Math.max(...xs) - Math.min(...xs), H = Math.max(...ys) - Math.min(...ys);
  const es = Math.min((ops.ancho ?? 250) / W, (h - 150) / H), x0 = (w - W * es) / 2 - Math.min(...xs) * es, y0 = h - 66 + Math.min(...ys) * es, X = (x) => x0 + x * es, Y = (y) => y0 - y * es, ls = r.B.map((b) => leyes(b, 60));
  const pto = (b, x, d) => { const c = Math.cos(b.a), z = Math.sin(b.a), [p, q] = nudos[b.i - 1]; return [X(p) + x * c * es - d * z, Y(q) - x * z * es - d * c]; };
  return caja(w, h, (flecha) => {
    let s = "", pie = ""; const def = modo === "Deformada", m = Math.max(...ls.flat().map((p) => Math.hypot(p.u, p.v)), 1e-12), f = def ? 34 / (m * es) : 0, N = (k) => [X(nudos[k][0] + r.u[3 * k] * f), Y(nudos[k][1] + r.u[3 * k + 1] * f)], puestas = [];
    const sop = () => Object.entries(apoyos).map(([k, a]) => { const [x, y] = N(k - 1), g = giro[k]; let t = g === undefined ? apoyo(x, y, a) : grupo(x, y, (-g * 180) / Math.PI, apoyo(0, 0, a)); if (muelles[k]?.[2]) t += espiral(x, y); return t; }).join("");
    const rotulas = () => (ops.rotulas ?? []).map(([k, j]) => { const b = r.B[k], l = ls[k], p = j ? l.at(-1) : l[0], d = j ? -11 : 11, q = pto(b, p.x + p.u * f + d / es, p.v * f * es); return `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="5" fill="#fff" stroke="${RO}" stroke-width="2.2"/>`; }).join("");
    if (def) {
      for (const b of r.B) s += traza(`M${pto(b, 0, 0).map(f1)} L${pto(b, b.L, 0).map(f1)}`, GR, 1.5, 'stroke-dasharray="6 4"');
      s += sop(); r.B.forEach((b, k) => (s += traza("M" + ls[k].map((p) => pto(b, p.x + p.u * f, p.v * f * es).map(f1).join(",")).join(" L"), AZ, 3.6))); nudos.forEach((_, k) => (s += bola(...N(k)))); s += rotulas();
      for (const [k, v] of ops.q ?? []) { const b = r.B[k], [xa, ya] = pto(b, 0, 0), [xb] = pto(b, b.L, 0), n = 7, y = ya - 6; s += traza(`M${f1(Math.min(xa, xb) + 6)},${f1(y - 22)} H${f1(Math.max(xa, xb) - 6)}`, RO, 1.8); for (let i = 0; i <= n; i++) { const x = f1(Math.min(xa, xb) + 6 + ((Math.abs(xb - xa) - 12) * i) / n); s += flecha(x, f1(y - 22), x, f1(y), RO, 1.6); } s += rot((xa + xb) / 2, y - 30, `${fmt(v, 0)} kN/m`, RO); }
      for (const [k, [fx, fy]] of Object.entries(cargas)) { const x = X(nudos[k - 1][0]), y = Y(nudos[k - 1][1]); if (fx) s += (fx > 0 ? flecha(f1(x - 58), f1(y), f1(x - 11), f1(y)) : flecha(f1(x - 11), f1(y), f1(x - 58), f1(y))) + rot(x - 36, y - 10, `${fmt(Math.abs(fx), 0)} kN`, RO); if (fy < 0) s += flecha(f1(x), f1(y - 52), f1(x), f1(y - 12)) + rot(x - 8, y - 36, `${fmt(-fy, 0)} kN`, RO, "end"); }
      if (ops.reac) { const { x, y, fx, fy, t } = ops.reac(N), L = 58; s += flecha(f1(x - fx * L), f1(y + fy * L), f1(x - fx * 8), f1(y + fy * 8), OC, 2.6) + rot(Math.min(x - fx * (L + 14), w - 30), y + fy * (L + 14) + (Math.abs(fx) > 0.7 ? 22 : 5), t, OC); }
      pie = `movimientos ampliados ${fmt(f, 0)} veces`;
    } else {
      const c = { "Axil N": "N", "Cortante V": "V", "Flector M": "M" }[modo], mx = Math.max(...ls.flat().map((p) => Math.abs(p[c])), 1e-9), g = 36 / mx, z = c === "M" ? -1 : 1, et = [];
      r.B.forEach((b, k) => { const l = ls[k]; let t = [l[0]]; const cierra = () => { if (t.length > 1) { const pos = c === "M" || t.reduce((a, p) => a + p[c], 0) >= 0; s += `<path d="M${pto(b, t[0].x, 0).map(f1)} L${t.map((p) => pto(b, p.x, p[c] * g * z).map(f1).join(",")).join(" L")} L${pto(b, t.at(-1).x, 0).map(f1)} z" fill="${pos ? AZC : OCC}" stroke="${pos ? AZ : OC}" stroke-width="1.2"/>`; } };
        for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i]; if (p[c] * q[c] < 0) { const o = { x: p.x + (p[c] / (p[c] - q[c])) * (q.x - p.x), [c]: 0 }; t.push(o); cierra(); t = [o]; } t.push(q); } cierra();
        if (c === "M") { et.push([b, b.MI, [0.1, 0.2, 0.3, 0.4]], [b, b.MJ, [0.9, 0.8, 0.7, 0.6]]); if (b.acc.length) { const v = extremo(l.filter((p) => p.x > 0.2 * b.L && p.x < 0.8 * b.L)); if (v.M * b.MI <= 0) et.push([b, v.M, [v.x / b.L]]); } } else et.push([b, l[30][c], [0.5, 0.35, 0.65]]); });
      for (const b of r.B) s += traza(`M${pto(b, 0, 0).map(f1)} L${pto(b, b.L, 0).map(f1)}`, TI, 3);
      s += sop() + nudos.map((_, k) => bola(...N(k), 4.5, TI)).join("") + rotulas();
      // Se prueba cada rótulo en varias posiciones hasta que no pise a otro
      for (const [b, v, ts] of et.sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))) { if (Math.abs(v) < 0.05) continue; const t = fmt(c === "M" ? Math.abs(v) : v, 1), an = 4 * t.length + 3, sit = ts.map((u) => pto(b, u * b.L, Math.sign(v) * z * (Math.abs(v) * g + 13))), [x, y] = sit.find(([a, d]) => puestas.every(([p, q, n]) => Math.abs(a - p) > an + n || Math.abs(d - q) > 14)) ?? sit[0]; puestas.push([x, y, an]); s += rot(x, y + 5, t, c === "M" || v > 0 ? AZ : OC); }
      pie = c === "M" ? "kN·m, en el lado traccionado" : c === "N" ? "kN · azul: tracción, ocre: compresión" : "kN · signo según los ejes de cada barra";
    }
    return s + texto(w - 6, h - 6, pie, "end", `font-size="13" fill="${GT}"`);
  }, ops.titulo ?? `Estructura plana: ${modo.toLowerCase()}`);
}

// Forjado rígido sobre pilares: posición desplazada y reparto de la fuerza. p: [{ h, art }], r: resultado de forjado()
export function svgForjado(p, r, F) {
  const w = 440, h = 330, xs = [96, 226, 356], yt = 78, e = 26, d = 16, col = [AZ, OC, "#2f7d4f"], m = Math.max(...r.V, 1e-9);
  return caja(w, h, (flecha) => {
    let s = ""; p.forEach((q, i) => { const x = xs[i], L = q.h * e, yb = yt + L; s += traza(`M${x},${yb} V${yt}`, GR, 1.4, 'stroke-dasharray="6 4"') + rayas(x, yb, 34);
      s += traza("M" + Array.from({ length: 25 }, (_, k) => { const t = k / 24, v = q.art ? (3 * t * t - t ** 3) / 2 : 3 * t * t - 2 * t ** 3; return `${f1(x + d * v)},${f1(yb - L * t)}`; }).join(" L"), col[i], 4) + (q.art ? `<circle cx="${x + d}" cy="${yt + 3}" r="5" fill="#fff" stroke="${col[i]}" stroke-width="2.2"/>` : "") + rot(x - 10, yb - L / 2, `${fmt(q.h, 1)} m`, TI, "end"); });
    s += `<rect x="${xs[0] - 26 + d}" y="${yt - 13}" width="${xs[2] - xs[0] + 52}" height="13" rx="2" fill="${TI}"/>` + flecha(xs[0] - 78, yt - 7, xs[0] - 18, yt - 7) + rot(xs[0] - 50, yt - 18, `${fmt(F, 0)} kN`, RO) + rot(226 + d, yt - 24, `forjado rígido: u = ${fmt(1000 * r.u, 2)} mm`, TI);
    const y0 = 262; p.forEach((_, i) => { const L = (r.V[i] / F) * 200, y = y0 + 22 * i - 10; s += rot(64, y + 13, `pilar ${i + 1}`, col[i], "end") + `<rect x="72" y="${y}" width="${f1(Math.max(L, 1))}" height="16" rx="2" fill="${col[i]}"/>` + rot(80 + L, y + 13, `${fmt(r.V[i], 1)} kN (${fmt((100 * r.V[i]) / F, 0)} %)`, col[i], "start"); });
    return s;
  }, "Tres pilares unidos por un forjado rígido y reparto de la fuerza horizontal");
}
