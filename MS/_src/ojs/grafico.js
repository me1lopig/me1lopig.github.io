// Gráfico de líneas en SVG para los interactivos de los temas 3 a 5.
import { fmt } from "./suelos.js";
const TI = "#22303c", FU = 'font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13"';
const pasos = (a, b, n = 6) => { const r = (b - a) / n, e = 10 ** Math.floor(Math.log10(r)), p = [1, 2, 2.5, 5, 10].find((k) => k * e >= r) * e, v = []; for (let x = Math.ceil(a / p - 1e-9) * p; x <= b + p * 1e-6; x += p) v.push(Math.abs(x) < p * 1e-9 ? 0 : x); return [v, Math.max(0, -Math.floor(Math.log10(p) + 1e-9) + (p / e === 2.5 ? 1 : 0))]; };
// x, y: [mín, máx]; logx; abajo: el eje y crece hacia abajo (profundidades y asientos), con las x arriba
// series: [{p: [[x, y]], c, g, d, n (rótulo), area}], puntos: [{x, y, c, n, dx, dy, a}], rectas: [{x | y, c, d, n}]
export function grafico({ w = 600, h = 330, x, y, xt, yt, logx = false, abajo = false, series = [], puntos = [], rectas = [], titulo = "Gráfico" }) {
  const L = 62, R = 18, A = abajo ? 46 : 18, B = abajo ? 14 : 46, f = logx ? Math.log10 : (v) => v, x0 = f(x[0]), x1 = f(x[1]);
  const X = (v) => L + (f(v) - x0) / (x1 - x0) * (w - L - R), Y = (v) => abajo ? A + (v - y[0]) / (y[1] - y[0]) * (h - A - B) : h - B - (v - y[0]) / (y[1] - y[0]) * (h - A - B);
  let g = ""; const yb = abajo ? A : h - B, id = "c" + Math.random().toString(36).slice(2, 8);
  if (logx) { for (let k = Math.floor(x0); k <= x1; k++) for (let m = 1; m < 10; m++) { const v = m * 10 ** k; if (v < x[0] * .999 || v > x[1] * 1.001) continue; g += `<line x1="${X(v)}" x2="${X(v)}" y1="${A}" y2="${h - B}" stroke="${m > 1 ? "#e3e9ef" : "#b9c6d2"}" stroke-width=".8"/>`; if (m === 1 || (x1 - x0 < 1.8 && (m === 2 || m === 5))) g += `<text x="${X(v)}" y="${abajo ? A - 8 : h - B + 16}" text-anchor="middle" font-size="12">${v < 1 ? String(+v.toPrecision(1)).replace(".", ",") : Math.round(v)}</text>`; } }
  else { const [v, d] = pasos(...x); for (const a of v) g += `<line x1="${X(a)}" x2="${X(a)}" y1="${A}" y2="${h - B}" stroke="#e3e9ef" stroke-width=".8"/><text x="${X(a)}" y="${abajo ? A - 8 : h - B + 16}" text-anchor="middle" font-size="12">${fmt(a, d)}</text>`; }
  const [v, d] = pasos(y[0], y[1], 5); for (const a of v) g += `<line x1="${L}" x2="${w - R}" y1="${Y(a)}" y2="${Y(a)}" stroke="#e3e9ef" stroke-width=".8"/><text x="${L - 7}" y="${Y(a) + 4}" text-anchor="end" font-size="12">${fmt(a, d)}</text>`;
  g += `<clipPath id="${id}"><rect x="${L}" y="${A}" width="${w - L - R}" height="${h - A - B}"/></clipPath><g clip-path="url(#${id})">`;
  for (const s of series) { const p = s.p.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(" "); if (s.area != null) g += `<polygon points="${X(s.area)},${Y(s.p[0][1])} ${p} ${X(s.area)},${Y(s.p.at(-1)[1])}" fill="${s.c}" opacity=".14"/>`; g += `<polyline points="${p}" fill="none" stroke="${s.c}" stroke-width="${s.g ?? 2.5}" ${s.d ? `stroke-dasharray="${s.d}"` : ""}/>`; }
  for (const r of rectas) g += r.x != null ? `<line x1="${X(r.x)}" x2="${X(r.x)}" y1="${A}" y2="${h - B}" stroke="${r.c}" stroke-dasharray="${r.d ?? "5 3"}" stroke-width="1.4"/>` : `<line x1="${L}" x2="${w - R}" y1="${Y(r.y)}" y2="${Y(r.y)}" stroke="${r.c}" stroke-dasharray="${r.d ?? "5 3"}" stroke-width="1.4"/>`;
  g += "</g>";
  for (const r of rectas) if (r.n) g += r.x != null ? `<text x="${X(r.x) + 5}" y="${h - B - 8}" fill="${r.c}" font-weight="600">${r.n}</text>` : `<text x="${w - R - 5}" y="${Y(r.y) - 6}" text-anchor="end" fill="${r.c}" font-weight="600">${r.n}</text>`;
  for (const q of puntos) g += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="${q.r ?? 5}" fill="${q.c}" stroke="#fff" stroke-width="1.3"/>` + (q.n ? `<text x="${X(q.x) + (q.dx ?? 9)}" y="${Y(q.y) + (q.dy ?? -8)}" text-anchor="${q.a ?? "start"}" fill="${q.c}" font-weight="600">${q.n}</text>` : "");
  g += `<path d="M${L},${A} V${h - B} M${L},${yb} H${w - R}" stroke="${TI}" stroke-width="1.4" fill="none"/><text x="${(L + w - R) / 2}" y="${abajo ? 16 : h - 8}" text-anchor="middle">${xt}</text><text transform="translate(16,${(A + h - B) / 2}) rotate(-90)" text-anchor="middle">${yt}</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" style="max-width:100%;height:auto" role="img" aria-label="${titulo}" ${FU} fill="${TI}">${g}</svg>`;
}
