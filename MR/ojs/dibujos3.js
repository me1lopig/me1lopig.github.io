// Diagrama de Mohr con la misma escala en los dos ejes, para el tema 3.
import { TI } from "./dibujos.js";
import { fmt } from "./rocas.js";
// x: [mín, máx]; alto: τ máxima. circulos: [{s1, s3, c, f, d}], curvas: [{p: [[σ, τ]], c, d}], puntos: [{x, y, c, n, a, dx, dy}], notas: igual que puntos, sin marca
export function mohr({ x, alto, circulos = [], curvas = [], puntos = [], notas = [], titulo = "Círculos de Mohr" }) {
  const w = 440, L = 48, R = 12, A = 14, B = 46, e = (w - L - R) / (x[1] - x[0]), h = Math.round(alto * e + A + B), X = (v) => L + (v - x[0]) * e, Y = (v) => h - B - v * e;
  const HALO = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"', id = "o" + Math.random().toString(36).slice(2, 8);
  const r = (x[1] - x[0]) / 5, p10 = 10 ** Math.floor(Math.log10(r)), paso = [1, 2, 5, 10].find((k) => k * p10 >= r * 0.999) * p10; let g = "";
  for (let v = Math.ceil(x[0] / paso) * paso; v <= x[1] + 1e-9; v += paso) g += `<path d="M${X(v)},${A} V${h - B}" stroke="#e3e9ef"/><text x="${X(v)}" y="${h - B + 18}" text-anchor="middle" font-size="14">${fmt(v + 0, paso < 1 ? 1 : 0)}</text>`;
  for (let v = 0; v <= alto + 1e-9; v += paso) g += `<path d="M${L},${Y(v)} H${w - R}" stroke="#e3e9ef"/><text x="${L - 6}" y="${Y(v) + 5}" text-anchor="end" font-size="14">${fmt(v, paso < 1 ? 1 : 0)}</text>`;
  g += `<clipPath id="${id}"><rect x="${L}" y="${A}" width="${w - L - R}" height="${h - A - B}"/></clipPath><g clip-path="url(#${id})">`;
  for (const c of circulos) { const a = ((c.s1 - c.s3) / 2) * e; g += `<path d="M${X(c.s3)},${Y(0)} A${a},${a} 0 0 1 ${X(c.s1)},${Y(0)}" fill="${c.c}" fill-opacity="${c.f ?? 0.1}" stroke="${c.c}" stroke-width="2.4" ${c.d ? `stroke-dasharray="${c.d}"` : ""}/>`; }
  for (const c of curvas) g += `<polyline points="${c.p.map(([a, b]) => `${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join(" ")}" fill="none" stroke="${c.c}" stroke-width="3" ${c.d ? `stroke-dasharray="${c.d}"` : ""}/>`;
  g += "</g>";
  if (x[0] < 0) g += `<path d="M${X(0)},${A} V${h - B}" stroke="${TI}" stroke-width="1.1"/>`;
  for (const q of puntos) g += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="6" fill="${q.c}" stroke="#fff" stroke-width="1.5"/>`;
  for (const q of [...puntos, ...notas]) if (q.n) g += `<text x="${X(q.x) + (q.dx ?? 10)}" y="${Y(q.y) + (q.dy ?? -9)}" text-anchor="${q.a ?? "start"}" fill="${q.c}" font-weight="700" ${HALO}>${q.n}</text>`;
  g += `<path d="M${L},${A} V${h - B} H${w - R}" stroke="${TI}" stroke-width="1.4" fill="none"/><text x="${(L + w - R) / 2}" y="${h - 7}" text-anchor="middle">tensión normal (MPa)</text><text transform="translate(14,${(A + h - B) / 2}) rotate(-90)" text-anchor="middle">τ (MPa)</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="${Math.round(w * 1.15)}" style="max-width:100%;height:auto" role="img" aria-label="${titulo}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="${TI}"><rect width="${w}" height="${h}" fill="#fff"/>${g}</svg>`;
}
