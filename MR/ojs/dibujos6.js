// Dibujos SVG del tema 6: escala logarítmica de Q y carta del GSI.
import { AZ, RO, TI } from "./dibujos.js";
import { fmt } from "./rocas.js";
const HALO = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
const caja = (w, h, g, t) => `<svg viewBox="0 0 ${w} ${h}" width="${Math.round(w * 1.15)}" style="max-width:100%;height:auto" role="img" aria-label="${t}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="${TI}"><rect width="${w}" height="${h}" fill="#fff"/>${g}</svg>`;
const tx = (x, y, s, a = "middle", e = "") => `<text x="${x}" y="${y}" text-anchor="${a}" ${e}>${s}</text>`;
const C = ["#c0523f", "#cf7447", "#dc9356", "#ead28a", "#d5d58c", "#a9c98c", "#6fa673"];
export const numQ = (v) => v >= 10 ? fmt(v, 0) : v >= 1 ? fmt(v, 1) : String(+v.toPrecision(2)).replace(".", ",");

// partes: [{n, d, v}] (cociente, qué mide, valor)
export function svgQ(partes, Q) {
  const w = 440, X = (v) => 16 + (Math.min(3, Math.max(-3, Math.log10(v))) + 3) / 6 * 408; let g = "";
  partes.forEach((p, i) => { const x = 12 + i * 142; g += `<rect x="${x}" y="10" width="132" height="76" rx="6" fill="#eef3f8" stroke="#c4d2df"/>` + tx(x + 66, 31, p.n, "middle", 'font-weight="600"') + tx(x + 66, 56, numQ(p.v), "middle", `font-size="20" font-weight="700" fill="${AZ}"`) + tx(x + 66, 77, p.d, "middle", 'font-size="13"') + (i < 2 ? tx(x + 137, 54, "×", "middle", 'font-weight="700"') : ""); });
  const lim = [0.001, 0.01, 0.1, 1, 4, 10, 40, 1000], n = ["G", "F", "E", "D", "C", "B", "A"], y = 144;
  n.forEach((k, i) => { const a = X(lim[i]), b = X(lim[i + 1]); g += `<rect x="${a}" y="${y}" width="${b - a}" height="28" fill="${C[i]}" stroke="#fff"/>` + tx((a + b) / 2, y + 20, k, "middle", 'font-weight="700"'); });
  [0.001, 0.01, 0.1, 1, 4, 10, 40, 100, 1000].forEach((v) => { g += tx(Math.min(Math.max(X(v), 22), 420), y + 46, String(v).replace(".", ","), "middle", 'font-size="13"'); });
  g += `<path d="M${X(Q) - 7},${y - 14} h14 l-7,13 z" fill="${RO}"/>` + tx(Math.min(Math.max(X(Q), 44), 396), y - 20, `Q = ${numQ(Q)}`, "middle", `font-weight="700" fill="${RO}"`);
  return caja(w, y + 54, g, "Los tres cocientes de Q y su clase en escala logarítmica");
}
// Carta del GSI: x = 1,5·JCond (45 → 0), y = RQD/2 (40 → 0)
export function svgGSI(rqd, jc) {
  const w = 440, h = 330, x0 = 104, x1 = 430, y0 = 58, y1 = 300, X = (v) => x0 + (45 - v) / 45 * (x1 - x0), Y = (v) => y0 + (40 - Math.min(40, v)) / 40 * (y1 - y0), id = "g" + Math.random().toString(36).slice(2, 8);
  let g = tx((x0 + x1) / 2, 18, "superficie de las juntas", "middle", 'font-weight="600"'); const col = ["muy buena", "buena", "media", "mala", "muy mala"], fil = [["en", "bloques"], ["muy", "fracturada"], ["plegada o", "alterada"], ["desinte-", "grada"]];
  g += `<clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath><g clip-path="url(#${id})">`;
  for (let c = 0; c < 85; c += 1) { const k = Math.min(4, Math.floor(c / 20)); g += `<polygon points="${X(c)},${Y(0)} ${X(c - 40)},${Y(40)} ${X(c - 39)},${Y(40)} ${X(c + 1)},${Y(0)}" fill="${["#efc9c1", "#f5ddc4", "#f8efcb", "#dfecd3", "#cde2cf"][k]}" stroke="${["#efc9c1", "#f5ddc4", "#f8efcb", "#dfecd3", "#cde2cf"][k]}"/>`; }
  for (let c = 5; c < 85; c += 5) g += `<path d="M${X(c)},${Y(0)} L${X(c - 40)},${Y(40)}" stroke="#51606e" stroke-width="${c % 10 ? 0.7 : 1.6}"/>`;
  g += "</g>"; for (let i = 0; i <= 5; i++) g += `<path d="M${x0 + i * (x1 - x0) / 5},${y0} V${y1}" stroke="#8fa3b7" stroke-width=".8"/>` + (i < 5 ? tx(x0 + (i + 0.5) * (x1 - x0) / 5, 46, col[i], "middle", 'font-size="13"') : "");
  for (let i = 0; i <= 4; i++) { const y = y0 + i * (y1 - y0) / 4; g += `<path d="M${x0},${y} H${x1}" stroke="#8fa3b7" stroke-width=".8"/>`; if (i < 4) g += tx(x0 - 8, y + 26, fil[i][0], "end", 'font-size="13"') + tx(x0 - 8, y + 42, fil[i][1], "end", 'font-size="13"'); }
  for (let c = 10; c <= 80; c += 10) { const s = Math.min(40, Math.max(0, (c * 40) / 85)); g += tx(X(c - s), Y(s) + 5, c, "middle", `font-weight="700" font-size="14" ${HALO}`); }
  const px = X(1.5 * jc), py = Y(rqd / 2), G = 1.5 * jc + rqd / 2; g += `<circle cx="${px}" cy="${py}" r="7" fill="${RO}" stroke="#fff" stroke-width="2"/>` + tx(px > 340 ? px - 12 : px + 12, py < 75 ? py + 22 : py - 10, `GSI = ${fmt(G, 0)}`, px > 340 ? "end" : "start", `font-weight="700" fill="${RO}" ${HALO}`);
  g += tx((x0 + x1) / 2, 322, "peor →", "middle", 'font-size="13"') + `<text transform="translate(14,${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle" font-weight="600">estructura</text>`;
  return caja(w, h, g, "Carta del GSI con el punto calculado");
}
