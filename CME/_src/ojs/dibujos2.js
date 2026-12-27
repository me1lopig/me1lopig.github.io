// Dibujos SVG de los interactivos del tema 2.
import { fmt } from "./barras.js";
import { caja, texto, traza, HALO, TI, AZ, RO, OC, GR } from "./dibujos.js";
import { flecha as deformada, articuladaRigida, rigidaArticulada } from "./matrices.js";

const pol = (x, y, a, r, d = 0) => [x + r * Math.cos(a) - d * Math.sin(a), y - r * Math.sin(a) - d * Math.cos(a)];
const f1 = (x) => x.toFixed(1);
const nudo = (x, y, art) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="6" fill="${art ? "#fff" : AZ}" stroke="${art ? AZ : "#fff"}" stroke-width="${art ? 2.2 : 1.4}"/>`;
// Arco con punta para un momento; s > 0 antihorario
export const momento = (x, y, s, c = RO, r = 20) => { const a = (g) => [x + r * Math.cos(g), y - r * Math.sin(g)], [p, q] = s > 0 ? [-0.6, 3.5] : [3.74, -0.36], [x0, y0] = a(p), [x1, y1] = a(q), t = s > 0 ? q + Math.PI / 2 : q - Math.PI / 2, u = [Math.cos(t), -Math.sin(t)];
  return traza(`M${f1(x0)},${f1(y0)} A${r},${r} 0 1 ${s > 0 ? 0 : 1} ${f1(x1)},${f1(y1)}`, c, 2.2) + `<path d="M${f1(x1 + 6 * u[0])},${f1(y1 + 6 * u[1])} L${f1(x1 - 5 * u[0] - 5 * u[1])},${f1(y1 - 5 * u[1] + 5 * u[0])} L${f1(x1 - 5 * u[0] + 5 * u[1])},${f1(y1 - 5 * u[1] - 5 * u[0])} z" fill="${c}"/>`; };

// Barra deformada con las fuerzas de sus extremos en ejes locales. dl y P en ejes locales; ang en radianes
export function svgBarraDef({ ang = 0, tipo, dl, L, P, uf = 2, titulo }) {
  const inclinada = Math.abs(Math.sin(ang)) > 1e-6, w = 440, h = inclinada ? 380 : 230, l = 210, cx = w / 2, cy = h / 2 + (inclinada ? 0 : 12);
  const I = [cx - (l / 2) * Math.cos(ang), cy + (l / 2) * Math.sin(ang)], m = Math.max(...Array.from({ length: 41 }, (_, k) => Math.abs(deformada(dl, L, tipo, k / 40))), Math.abs(dl[0]), Math.abs(dl[3]), 1e-12), e = 26 / m;
  const punto = (s) => pol(...I, ang, s * l + (dl[0] + (dl[3] - dl[0]) * s) * e, deformada(dl, L, tipo, s) * e);
  return caja(w, h, (flecha) => {
    const J = pol(...I, ang, l); let g = traza(`M${f1(I[0])},${f1(I[1])} L${f1(J[0])},${f1(J[1])}`, GR, 1.6, 'stroke-dasharray="6 4"');
    g += traza("M" + Array.from({ length: 41 }, (_, k) => punto(k / 40).map(f1).join(",")).join(" L"), AZ, 4);
    [[0, "I", tipo === articuladaRigida], [1, "J", tipo === rigidaArticulada]].forEach(([s, n, art]) => {
      const [x, y] = punto(s), b = 3 * s, fuera = s ? 1 : -1, [N, V, M] = [P[b], P[b + 1], P[b + 2]], cero = 0.5 * 10 ** -uf;
      g += nudo(x, y, art) + texto(...pol(x, y, ang, 4 * fuera, -32).map((v, i) => f1(v + 5 * i)), n, "middle", `font-weight="700" fill="${AZ}" ${HALO}`);
      const rot = (r, d, v, c = RO) => { const [a, q] = pol(x, y, ang, r, d); return texto(f1(Math.min(Math.max(a, 26), w - 26)), f1(q + 5), fmt(v, uf), "middle", `${HALO} fill="${c}" font-weight="700" font-size="14"`); };
      if (Math.abs(N) > cero) { const a = pol(x, y, ang, fuera * (N * fuera > 0 ? 28 : 64)), q = pol(x, y, ang, fuera * (N * fuera > 0 ? 64 : 28)); g += flecha(...a.map(f1), ...q.map(f1)) + rot(fuera * 50, -19 - 13 * Math.abs(Math.sin(ang)), N); }
      if (Math.abs(V) > cero) { const a = pol(x, y, ang, 0, V > 0 ? 24 : 58), q = pol(x, y, ang, 0, V > 0 ? 58 : 24); g += flecha(...a.map(f1), ...q.map(f1)) + rot(0, 71, V); }
      if (Math.abs(M) > cero) g += momento(x, y, M, OC) + rot(fuera * 46, 30, M, OC);
    });
    return g + (inclinada ? "" : texto(w - 6, h - 8, "rojo: fuerzas · ocre: momentos", "end", 'font-size="13" fill="#51606e"'));
  }, titulo);
}

// Barra girada con sus ejes locales y los globales en I
export function svgEjes({ ang, artI, artJ }) {
  const w = 440, h = 300, l = 150, cx = w / 2 - (l / 2) * Math.cos(ang), cy = h / 2 + (l / 2) * Math.sin(ang);
  return caja(w, h, (flecha) => {
    const J = pol(cx, cy, ang, l), eje = (a, r, n, c) => { const q = pol(cx, cy, a, r), t = pol(cx, cy, a, r + 14); return flecha(f1(cx), f1(cy), ...q.map(f1), c, 2) + texto(f1(t[0]), f1(t[1] + 5), n, "middle", `${HALO} fill="${c}" font-weight="700"`); };
    let g = eje(0, 62, "x", RO) + eje(Math.PI / 2, 62, "y", RO) + traza(`M${f1(cx)},${f1(cy)} L${J.map(f1).join(",")}`, AZ, 5) + eje(ang + Math.PI / 2, 52, "y′", AZ) + ((q, t) => flecha(...J.map(f1), ...q.map(f1), AZ, 2) + texto(f1(t[0]), f1(t[1] + 5), "x′", "middle", `${HALO} fill="${AZ}" font-weight="700"`))(pol(cx, cy, ang, l + 36), pol(cx, cy, ang, l + 50));
    const q = pol(cx, cy, ang, 30); if (ang > 0.05) g += traza(`M${f1(cx + 30)},${f1(cy)} A30,30 0 ${ang > Math.PI ? 1 : 0} 0 ${q.map(f1).join(",")}`, TI, 1.4) + ((t) => texto(f1(t[0]), f1(t[1] + 5), "α", "middle", `${HALO} font-weight="700"`))(pol(cx, cy, ang / 2, 44));
    const e = (p, n) => texto(f1(p[0]), f1(p[1] + 5), n, "middle", `${HALO} font-weight="700"`);
    return g + nudo(cx, cy, artI) + nudo(...J, artJ) + e(pol(cx, cy, ang, -8, -22), "I") + e(pol(cx, cy, ang, l + 4, -22), "J");
  }, `Barra girada ${fmt((ang * 180) / Math.PI, 0)} grados respecto al eje x global`);
}

// Gráfico de líneas sencillo. x, y: [mín, máx, paso, decimales]; series: [{p, c, n, en: [x, y]}]
export function svgCurvas({ x, y, xt, yt, series, puntos = [], titulo }) {
  const w = 440, h = 290, L = 56, R = 14, A = 14, B = 48, X = (v) => L + ((v - x[0]) / (x[1] - x[0])) * (w - L - R), Y = (v) => h - B - ((v - y[0]) / (y[1] - y[0])) * (h - A - B);
  return caja(w, h, () => {
    let g = ""; for (let v = x[0]; v <= x[1] + 1e-9; v += x[2]) g += traza(`M${f1(X(v))},${A} V${h - B}`, "#e3e9ef") + texto(f1(X(v)), h - B + 18, fmt(v, x[3]), "middle", 'font-size="14"');
    for (let v = y[0]; v <= y[1] + 1e-9; v += y[2]) g += traza(`M${L},${f1(Y(v))} H${w - R}`, "#e3e9ef") + texto(L - 6, f1(Y(v) + 5), fmt(v, y[3]), "end", 'font-size="14"');
    for (const s of series) g += traza("M" + s.p.map(([a, b]) => `${f1(X(a))},${f1(Y(b))}`).join(" L"), s.c, 3) + texto(f1(X(s.en[0])), f1(Y(s.en[1])), s.n, "start", `${HALO} fill="${s.c}" font-weight="600"`);
    for (const q of puntos) g += `<circle cx="${f1(X(q.x))}" cy="${f1(Y(q.y))}" r="6" fill="${q.c}" stroke="#fff" stroke-width="1.5"/>`;
    return g + traza(`M${L},${A} V${h - B} H${w - R}`, TI, 1.4) + texto((L + w - R) / 2, h - 8, xt) + `<text transform="translate(15,${(A + h - B) / 2}) rotate(-90)" text-anchor="middle">${yt}</text>`;
  }, titulo);
}
