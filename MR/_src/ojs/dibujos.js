// Dibujos SVG de los interactivos. Lienzos de 440 de ancho y letra de 15 para que se lean en el móvil.
import { fmt } from "./rocas.js";
export const TI = "#22303c", AZ = "#1f4e79", RO = "#b23a2b", OC = "#a8641f";
const FU = `font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="${TI}"`;
const caja = (w, h, g, titulo) => `<svg viewBox="0 0 ${w} ${h}" width="${Math.round(w * 1.15)}" style="max-width:100%;height:auto" role="img" aria-label="${titulo}" ${FU}><rect width="${w}" height="${h}" fill="#fff"/>${g}</svg>`;
const texto = (x, y, s, a = "middle", ex = "") => `<text x="${x}" y="${y}" text-anchor="${a}" ${ex}>${s}</text>`;
// Borde claro alrededor de los rótulos, para que se lean aunque pasen por encima de una línea
const HALO = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
const pasos = (a, b, n) => { const r = (b - a) / n, e = 10 ** Math.floor(Math.log10(r)), p = [1, 2, 2.5, 5, 10].find((k) => k * e >= r * 0.999) * e, v = []; for (let x = Math.ceil(a / p - 1e-9) * p; x <= b + p * 1e-6; x += p) v.push(Math.abs(x) < p * 1e-9 ? 0 : x); return [v, Math.max(0, -Math.floor(Math.log10(p) + 1e-9) + (p / e === 2.5 ? 1 : 0))]; };

// Banda de clases con un marcador. clases: [{a, b, n, c}] en las unidades de x; log: escala logarítmica
export function svgBanda({ clases, valor, rotulo, marcas, log = false, titulo, intervalo }) {
  const w = 440, h = intervalo ? 122 : 108, x0 = 16, x1 = w - 16, f = log ? Math.log10 : (v) => v;
  const a = f(clases[0].a), b = f(clases.at(-1).b), X = (v) => x0 + (Math.min(Math.max(f(v), a), b) - a) / (b - a) * (x1 - x0);
  let g = "";
  for (const c of clases) { const xa = X(c.a), xb = X(c.b), dentro = valor >= c.a && valor < c.b;
    g += `<rect x="${xa}" y="44" width="${xb - xa}" height="32" fill="${c.c}" stroke="#fff" stroke-width="1.5"/>`;
    if (xb - xa > 9 * c.n.length + 4) g += texto((xa + xb) / 2, 65, c.n, "middle", `font-weight="${dentro ? 700 : 400}"`); }
  for (const m of marcas) g += texto(X(m), 95, fmt(m, m > 0 && m < 1 ? 2 : 0), "middle", 'font-size="14"');
  if (intervalo) g += `<path d="M${X(intervalo[0])},106 H${X(intervalo[1])}" stroke="${AZ}" stroke-width="6" opacity=".55"/>` + texto(Math.min(Math.max((X(intervalo[0]) + X(intervalo[1])) / 2, 90), w - 90), 121, intervalo[2], "middle", `font-size="13" fill="${AZ}"`);
  const x = X(valor);
  g += `<path d="M${x - 7},30 H${x + 7} L${x},43 z" fill="${RO}"/><path d="M${x},43 V78" stroke="${RO}" stroke-width="2"/>` + texto(Math.min(Math.max(x, 70), w - 70), 22, rotulo, "middle", `fill="${RO}" font-weight="700"`);
  return caja(w, h, g, titulo);
}
const PAL = ["#f3e3c8", "#ecd3a6", "#e2bf83", "#d5a862", "#c39250", "#b98650", "#ad7b4c"];
export const svgRCS = (s, intervalo) => svgBanda({ log: true, valor: s, intervalo, rotulo: `${fmt(s, s < 10 ? 1 : 0)} MPa`, marcas: [0.25, 1, 5, 25, 50, 100, 250], titulo: "Clase de la roca según su resistencia a compresión simple",
  clases: [[0.25, 1, "R0"], [1, 5, "R1"], [5, 25, "R2"], [25, 50, "R3"], [50, 100, "R4"], [100, 250, "R5"], [250, 600, "R6"]].map(([a, b, n], i) => ({ a, b, n, c: PAL[i] })) });
export const svgDurabilidad = (id2) => svgBanda({ valor: 100 * id2, rotulo: `Id2 = ${fmt(100 * id2, 1)} %`, marcas: [0, 30, 60, 85, 100], titulo: "Clase de durabilidad según el índice Id2",
  clases: [[0, 30, "muy baja"], [30, 60, "baja"], [60, 85, "media"], [85, 95, ""], [95, 98, ""], [98, 100.01, ""]].map(([a, b, n], i) => ({ a, b, n, c: PAL[i] })) });

// Gráfico de líneas. x, y: [mín, máx]; lx, ly: escalas logarítmicas. series: [{p, c, g, d, n, en}], puntos: [{x, y, c, n, dx, dy, a}], zonas: [{p, c}]
export function grafico({ w = 440, h = 320, x, y, xt, yt, lx = false, ly = false, series = [], puntos = [], zonas = [], notas = [], titulo }) {
  const L = 58, R = 14, A = 14, B = 48, fx = lx ? Math.log10 : (v) => v, fy = ly ? Math.log10 : (v) => v;
  const X = (v) => L + (fx(v) - fx(x[0])) / (fx(x[1]) - fx(x[0])) * (w - L - R), Y = (v) => h - B - (fy(v) - fy(y[0])) / (fy(y[1]) - fy(y[0])) * (h - A - B);
  const id = "c" + Math.random().toString(36).slice(2, 8), DEC = [1, 2, 5]; let g = "";
  const ejes = (r, log) => { if (!log) return pasos(r[0], r[1], 5); const v = [], largo = Math.log10(r[1] / r[0]) > 4; for (let k = Math.floor(Math.log10(r[0]) + 1e-9); k <= Math.log10(r[1]) + 1e-9; k += 1) for (const m of largo ? (k % 2 ? [] : [1]) : Math.log10(r[1] / r[0]) > 3.2 ? [1] : DEC) { const z = m * 10 ** k; if (z >= r[0] * 0.999 && z <= r[1] * 1.001) v.push(z); } return [v, largo ? "pot" : null]; };
  const et = (v, d) => d === "pot" ? `10<tspan dy="-6" font-size="11">${String(Math.round(Math.log10(v))).replace("-", "−")}</tspan>` : d == null ? String(+v.toPrecision(2)).replace(".", ",") : fmt(v, d);
  const [vx, dx] = ejes(x, lx), [vy, dy] = ejes(y, ly);
  for (const v of vx) g += `<path d="M${X(v)},${A} V${h - B}" stroke="#e3e9ef"/>` + texto(X(v), h - B + 18, et(v, dx), "middle", 'font-size="14"');
  for (const v of vy) g += `<path d="M${L},${Y(v)} H${w - R}" stroke="#e3e9ef"/>` + texto(L - 6, Y(v) + 5, et(v, dy), "end", 'font-size="14"');
  const tr = (p) => p.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(" ");
  g += `<clipPath id="${id}"><rect x="${L}" y="${A}" width="${w - L - R}" height="${h - A - B}"/></clipPath><g clip-path="url(#${id})">`;
  for (const z of zonas) g += `<polygon points="${tr(z.p)}" fill="${z.c}"/>`;
  for (const s of series) g += `<polyline points="${tr(s.p)}" fill="none" stroke="${s.c}" stroke-width="${s.g ?? 2.5}" ${s.d ? `stroke-dasharray="${s.d}"` : ""}/>`;
  g += "</g>";
  for (const n of notas) g += texto(X(n.x) + (n.dx ?? 0), Y(n.y) + (n.dy ?? 0), n.n, n.a ?? "start", `${HALO} fill="${n.c ?? TI}" font-weight="600" ${n.giro ? `transform="rotate(${n.giro} ${X(n.x)} ${Y(n.y)})"` : ""}`);
  for (const q of puntos) g += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="6" fill="${q.c}" stroke="#fff" stroke-width="1.5"/>` + (q.n ? texto(X(q.x) + (q.dx ?? 10), Y(q.y) + (q.dy ?? -9), q.n, q.a ?? "start", `${HALO} fill="${q.c}" font-weight="700"`) : "");
  g += `<path d="M${L},${A} V${h - B} H${w - R}" stroke="${TI}" stroke-width="1.4" fill="none"/>` + texto((L + w - R) / 2, h - 8, xt) + `<text transform="translate(15,${(A + h - B) / 2}) rotate(-90)" text-anchor="middle">${yt}</text>`;
  return caja(w, h, g, titulo);
}
