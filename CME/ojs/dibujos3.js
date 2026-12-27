// Dibujos SVG de los interactivos del tema 3.
import { fmt } from "./barras.js";
import { caja, texto, traza, HALO, TI, AZ, RO, OC, CL, GR } from "./dibujos.js";
import { flecha as deformada } from "./matrices.js";
import { NUDOS5, BARRAS5 } from "./estructuras.js";

const f1 = (x) => x.toFixed(1);
export const bola = (x, y, r = 5.5, c = AZ) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${c}" stroke="#fff" stroke-width="1.4"/>`;
export const rayas = (x, y, w = 34) => { let s = traza(`M${f1(x - w / 2)},${f1(y)} h${w}`, TI, 1.9); for (let k = 0; k < 4; k++) s += traza(`M${f1(x - w / 2 + 7 + 8 * k)},${f1(y)} l-5,7`, GR, 1.1); return s; };
export function apoyo(x, y, [ux, uy, g]) {
  if (g) return rayas(x, y); if (!uy) return ""; const r = ux ? 0 : 8;
  return `<path d="M${f1(x)},${f1(y)} l-10,16 h20 z" fill="#fff" stroke="${TI}" stroke-width="1.6"/>` + (r ? [-6, 6].map((d) => `<circle cx="${f1(x + d)}" cy="${f1(y + 20)}" r="3.6" fill="#fff" stroke="${TI}" stroke-width="1.3"/>`).join("") : "") + rayas(x, y + 16 + r);
}
const COLOR = { a: "#1f4e79", b: "#b23a2b", c: "#a8641f", d: "#2f7d4f", e: "#6b4a9c" }, FONDO = { a: "#dbe7f3", b: "#f6dcd8", c: "#f5e4cf", d: "#d9eee0", e: "#e6def2" };

// Pórtico de cinco nudos y matriz por bloques, con las k primeras barras ensambladas
export function svgEnsamblaje(k) {
  const w = 440, h = 300, X = (n) => 26 + NUDOS5[n - 1][0] * 29, Y = (n) => 246 - NUDOS5[n - 1][1] * 33, x0 = 196, y0 = 40, c = 47;
  return caja(w, h, () => {
    let s = ""; BARRAS5.forEach(([i, j, n], m) => { const on = m < k, ult = m === k - 1; s += traza(`M${X(i)},${Y(i)} L${X(j)},${Y(j)}`, on ? COLOR[n] : "#cdd6de", ult ? 6 : 4);
      const [dx, dy] = { a: [-13, 5], b: [-9, -6], c: [0, 20], d: [13, 5], e: [13, 5] }[n]; s += texto((X(i) + X(j)) / 2 + dx, (Y(i) + Y(j)) / 2 + dy, n, "middle", `font-weight="700" fill="${on ? COLOR[n] : GR}" ${HALO}`); });
    s += rayas(X(1), Y(1), 30) + rayas(X(4), Y(4), 30);
    [[1, -15, -6], [2, -13, -8], [3, 0, -13], [4, 15, -6], [5, 15, 5]].forEach(([n, dx, dy]) => (s += bola(X(n), Y(n), 5, TI) + texto(X(n) + dx, Y(n) + dy, n, "middle", `font-weight="700" ${HALO}`)));
    for (let i = 1; i <= 5; i++) s += texto(x0 + c * (i - 0.5), y0 - 9, i, "middle", 'font-weight="700"') + texto(x0 - 10, y0 + c * (i - 0.5) + 5, i, "middle", 'font-weight="700"');
    for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) {
      const v = BARRAS5.slice(0, k).filter(([p, q]) => [p, q].includes(i) && [p, q].includes(j)).map((b) => b[2]), ult = k && v.includes(BARRAS5[k - 1][2]), n = v.at(-1);
      s += `<rect x="${x0 + c * (j - 1)}" y="${y0 + c * (i - 1)}" width="${c}" height="${c}" fill="${ult ? FONDO[n] : v.length ? "#f1f4f7" : "#fff"}" stroke="#b9c4ce"/>`;
      s += texto(x0 + c * (j - 0.5), y0 + c * (i - 0.5) + 5, v.length ? v.map((z) => `<tspan fill="${COLOR[z]}">${z}</tspan>`).join("+") : "0", "middle", v.length ? 'font-weight="700"' : `fill="${GR}"`);
    }
    return s + texto(x0 + 2.5 * c, h - 8, "K, por bloques de 3 × 3", "middle", 'font-size="14"');
  }, `Pórtico de cinco nudos y su matriz de rigidez por bloques con ${k} barras ensambladas`);
}

// Pórtico numerado y posiciones no nulas de su matriz. { v, p, n, num, barras, d }
export function svgBanda({ v, p, n, num, barras, d }) {
  const w = 440, M = 232, x0 = w - M - 6, y0 = 10, q = M / n, a = Math.min(150 / Math.max(v, 1), 60), b = Math.min(200 / p, 60), X = (i) => 20 + i * a, Y = (j) => 226 - j * b, peq = n > 24;
  return caja(w, 254, () => {
    let s = ""; for (let j = 0; j <= p; j++) for (let i = 0; i <= v; i++) { if (j) s += traza(`M${f1(X(i))},${f1(Y(j - 1))} V${f1(Y(j))}`, AZ, 2); if (i && j) s += traza(`M${f1(X(i - 1))},${f1(Y(j))} H${f1(X(i))}`, AZ, 2); }
    const peor = barras.find(([i, j]) => Math.abs(i - j) === d), pos = Object.fromEntries(Object.entries(num).map(([k, z]) => [z, k.split(",").map(Number)])), [A, B] = peor.map((z) => pos[z]);
    s += traza(`M${f1(X(A[0]))},${f1(Y(A[1]))} L${f1(X(B[0]))},${f1(Y(B[1]))}`, RO, 4.5);
    for (const [z, [i, j]] of Object.entries(pos)) s += texto(f1(X(i)), f1(Y(j) + 4), z, "middle", `font-size="${peq ? 11 : 13}" font-weight="700" ${HALO}`);
    s += `<rect x="${x0}" y="${y0}" width="${M}" height="${M}" fill="#fff" stroke="#8d949b"/>`;
    const e = (d + 1) * q; s += `<path d="M${x0},${y0} h${f1(e)} L${x0 + M},${f1(y0 + M - e)} V${y0 + M} h${f1(-e)} L${x0},${f1(y0 + e)} z" fill="${CL}"/>`;
    const cel = (i, j, c) => `<rect x="${f1(x0 + (j - 1) * q)}" y="${f1(y0 + (i - 1) * q)}" width="${f1(q)}" height="${f1(q)}" fill="${c}"/>`;
    for (let i = 1; i <= n; i++) s += cel(i, i, AZ);
    for (const [i, j] of barras) { const c = [i, j] + "" === peor + "" ? RO : "#5b8ab8"; s += cel(i, j, c) + cel(j, i, c); }
    return s + `<rect x="${x0}" y="${y0}" width="${M}" height="${M}" fill="none" stroke="#8d949b"/>`;
  }, `Pórtico numerado y mapa de los bloques no nulos de su matriz, con diferencia máxima ${d}`);
}

// Estructura con su deformada o con un diagrama. modo: "Deformada" | "Axil N" | "Cortante V" | "Flector M"
export function svgEstructura({ nudos, apoyos, cargas }, r, modo) {
  const w = 440, h = 400, xs = nudos.map((n) => n[0]), ys = nudos.map((n) => n[1]), W = Math.max(...xs) - Math.min(...xs), H = Math.max(...ys) - Math.min(...ys), e = Math.min(230 / W, 270 / H), x0 = (w - W * e) / 2 - Math.min(...xs) * e, y0 = h - 58 + Math.min(...ys) * e, X = (x) => x0 + x * e, Y = (y) => y0 - y * e;
  return caja(w, h, (flecha) => {
    let s = ""; const def = modo === "Deformada"; let fd = 0; const L = (b) => [nudos[b.i - 1], nudos[b.j - 1]];
    if (def) {
      const m = Math.max(...r.u.map((x, i) => (i % 3 < 2 ? Math.abs(x) : 0)), ...r.B.flatMap((b) => [0.25, 0.5, 0.75].map((t) => Math.abs(deformada(b.dl, b.L, b.tipo, t)))), 1e-12), f = 34 / (m * e); fd = f;
      for (const b of r.B) { const [p, q] = L(b); s += traza(`M${f1(X(p[0]))},${f1(Y(p[1]))} L${f1(X(q[0]))},${f1(Y(q[1]))}`, GR, 1.6, 'stroke-dasharray="6 4"'); }
      for (const b of r.B) { const [p] = L(b), c = Math.cos(b.a), z = Math.sin(b.a); s += traza("M" + Array.from({ length: 31 }, (_, k) => { const t = k / 30, u = (b.dl[0] + (b.dl[3] - b.dl[0]) * t) * f + b.L * t, v = deformada(b.dl, b.L, b.tipo, t) * f; return `${f1(X(p[0] + u * c - v * z))},${f1(Y(p[1] + u * z + v * c))}`; }).join(" L"), AZ, 3.6); }
      nudos.forEach((n, k) => (s += bola(X(n[0] + r.u[3 * k] * f), Y(n[1] + r.u[3 * k + 1] * f))));
      s += texto(w - 6, h - 8, `movimientos ampliados ${fmt(f, 0)} veces`, "end", 'font-size="13" fill="#51606e"');
    } else {
      const val = (b) => (modo === "Axil N" ? [b.N, b.N] : modo === "Cortante V" ? [b.V, b.V] : [b.MI, b.MJ]), m = Math.max(...r.B.flatMap((b) => val(b).map(Math.abs)), 1e-9), f = 36 / m, lado = modo === "Flector M" ? -1 : 1; let rot = "";
      for (const b of r.B) {
        const [p, q] = L(b), [v1, v2] = val(b), c = Math.cos(b.a), z = Math.sin(b.a), P = (t, d) => [X(p[0]) + b.L * e * t * c - d * z, Y(p[1]) - b.L * e * t * z - d * c].map(f1).join(",");
        const zona = (t1, a1, t2, a2) => { const pos = modo === "Flector M" || a1 + a2 >= 0; s += `<path d="M${P(t1, 0)} L${P(t1, a1 * f * lado)} L${P(t2, a2 * f * lado)} L${P(t2, 0)} z" fill="${pos ? "#cfe0f1" : "#f3d9b8"}" stroke="${pos ? AZ : OC}" stroke-width="1.2"/>`; };
        if (v1 * v2 < 0) { const t = v1 / (v1 - v2); zona(0, v1, t, 0); zona(t, 0, 1, v2); } else zona(0, v1, 1, v2);
        const pon = (t, v) => { if (Math.abs(v) < 0.05) return; const d = (Math.sign(v) * lado) * (Math.abs(v) * f + 13), [x, y] = P(t, d).split(","); rot += texto(x, +y + 5, fmt(lado < 0 ? Math.abs(v) : v, 1), "middle", `${HALO} font-size="13" font-weight="700" fill="${lado < 0 || v > 0 ? AZ : OC}"`); };
        if (modo === "Flector M") { const [t1, t2] = [[0.1, 0.64], [0.3, 0.84], [0.12, 0.76], [0.22, 0.88], [0.14, 0.92]][r.B.indexOf(b)] ?? [0.13, 0.87]; pon(t1, v1); pon(t2, v2); } else pon(0.5, v1);
      }
      for (const b of r.B) { const [p, q] = L(b); s += traza(`M${f1(X(p[0]))},${f1(Y(p[1]))} L${f1(X(q[0]))},${f1(Y(q[1]))}`, TI, 3); }
      s += nudos.map((n) => bola(X(n[0]), Y(n[1]), 4.5, TI)).join("") + rot + texto(w - 6, h - 8, modo === "Flector M" ? "kN·m, en el lado traccionado" : modo === "Axil N" ? "kN · azul: tracción, ocre: compresión" : "kN · signo según los ejes de cada barra", "end", 'font-size="13" fill="#51606e"');
    }
    for (const [k, a] of Object.entries(apoyos)) s += apoyo(X(nudos[k - 1][0] + r.u[3 * k - 3] * fd), Y(nudos[k - 1][1]), a);
    if (def) for (const [k, [fx, fy]] of Object.entries(cargas)) { const x = X(nudos[k - 1][0]), y = Y(nudos[k - 1][1]);
      if (fx) { const g = Math.sign(fx), izq = nudos[k - 1][0] === Math.min(...xs), o = izq ? -1 : 1, a = x + o * (o * g > 0 ? 14 : 52), b = x + o * (o * g > 0 ? 52 : 14); s += flecha(f1(a), f1(y), f1(b), f1(y)) + texto(f1(x + o * 34), f1(y - 9), `${fmt(Math.abs(fx), 0)} kN`, "middle", `${HALO} fill="${RO}" font-weight="700" font-size="14"`); }
      if (fy) { s += (fy < 0 ? flecha(f1(x), f1(y - 52), f1(x), f1(y - 13)) : flecha(f1(x), f1(y - 13), f1(x), f1(y - 52))) + texto(f1(x - 7), f1(y - 38), `${fmt(Math.abs(fy), 0)} kN`, "end", `${HALO} fill="${RO}" font-weight="700" font-size="14"`); } }
    return s;
  }, `Pórtico de cinco nudos: ${modo.toLowerCase()}`);
}
