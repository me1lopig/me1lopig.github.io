// Dibujos SVG de los interactivos del Tema 6
import { fmt } from "./suelos.js";
const TI = "#22303c", AZ = "#1f4e79", RO = "#c0392b", AG = "#8fc3ea", FU = 'font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="13"';
const cab = (w, h, et) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" style="max-width:100%;height:auto" role="img" aria-label="${et}" ${FU} fill="${TI}">`;
const flecha = (x1, y1, x2, y2, c = TI, g = 2) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (b) => `${x2 - 9 * Math.cos(a + b)},${y2 - 9 * Math.sin(a + b)}`; return `<line x1="${x1}" y1="${y1}" x2="${x2 - 6 * Math.cos(a)}" y2="${y2 - 6 * Math.sin(a)}" stroke="${c}" stroke-width="${g}"/><polygon points="${x2},${y2} ${p(.4)} ${p(-.4)}" fill="${c}"/>`; };

// Red de flujo de una tablestaca. r = red(...), H carga
export function svgRed(r, s, T, H) {
  const w = 640, e = 210 / T, y0 = 110, X = (x) => 320 + x * e, Y = (y) => y0 + y * e, id = "r" + Math.random().toString(36).slice(2, 8), hh = Math.min(80, 14 + H * 6), li = (p, c, g, d = "") => `<polyline points="${p.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ")}" fill="none" stroke="${c}" stroke-width="${g}" ${d}/>`;
  const f = p => Math.max(-9999, Math.min(9999, p)), lim = (l) => l.map(([x, y]) => [f(x), y]);
  return cab(w, 345, "Red de flujo bajo una tablestaca") + `<rect x="20" y="${y0 - hh}" width="297" height="${hh}" fill="${AG}" opacity=".6"/><rect x="323" y="${y0 - 8}" width="297" height="8" fill="${AG}" opacity=".6"/><rect x="20" y="${y0}" width="600" height="210" fill="#f1e6d4"/><rect x="20" y="${y0 + 210}" width="600" height="13" fill="#6f7982"/>
    <clipPath id="${id}"><rect x="20" y="${y0}" width="600" height="210"/></clipPath><g clip-path="url(#${id})">${r.eq.map((l) => li(lim(l), RO, 1.5, 'stroke-dasharray="6 4"')).join("")}${r.co.map((l) => li(lim(l), AZ, 1.9)).join("")}</g>
    <path d="M20,${y0} H620" stroke="${TI}" stroke-width="1.6"/><rect x="316" y="${y0 - 92}" width="8" height="${92 + s * e}" fill="${TI}"/>
    <path d="M338,${y0 - hh} V${y0 - 8} M332,${y0 - hh} h12 M332,${y0 - 8} h12" stroke="${TI}" fill="none"/><text x="346" y="${y0 - hh / 2}">H = ${fmt(H, 1)} m</text>${flecha(150, y0 + 6, 150, y0 + 30, AZ)}${flecha(490, y0 + 30, 490, y0 + 6, AZ)}<text x="28" y="${y0 + 203}" fill="#51606e">terreno permeable</text><text x="320" y="341" text-anchor="middle" font-size="12">base impermeable</text></svg>`;
}
// Columna con flujo vertical: L espesor, hw lámina, i gradiente (>0 asciende), leyes de tensión
export function svgColumna(L, hw, i, c) {
  const e = 190 / (L + hw), y0 = 60, ys = y0 + hw * e, yb = y0 + (L + hw) * e, hp = Math.max(y0 - 48, Math.min(yb - 6, y0 - i * L * e)), m = Math.max(c.s, c.u), k = 250 / m, ox = 300;
  const w0 = 9.81 * hw;
  let g = `<rect x="40" y="${y0}" width="110" height="${hw * e}" fill="${AG}" opacity=".7"/><rect x="40" y="${ys}" width="110" height="${L * e}" fill="${c.se <= 0 ? "#d98b7d" : "#c79a5b"}"/><path d="M40,${y0 - 20} V${yb} H150 V${y0 - 20}" fill="none" stroke="${TI}" stroke-width="2"/><path d="M150,${yb - 8} H200 V${y0 - 52}" fill="none" stroke="${AZ}" stroke-width="7" opacity=".25"/><path d="M150,${yb - 8} H200 V${hp}" fill="none" stroke="${AZ}" stroke-width="4"/><text x="208" y="${Math.max(16, hp + 4)}" fill="${AZ}" font-size="12">nivel en la base</text>`;
  if (i) g += flecha(95, i > 0 ? yb - 14 : ys + 12, 95, i > 0 ? ys + 12 : yb - 14, "#fff", 4);
  for (const [a, b, col] of [[w0, c.s, TI], [w0, c.u, "#1f6fb2"], [0, c.se, RO]]) g += `<line x1="${ox + a * k}" y1="${ys}" x2="${ox + b * k}" y2="${yb}" stroke="${col}" stroke-width="2.6"/>`;
  g += `<path d="M${ox},${y0} L${ox + w0 * k},${ys}" stroke="#1f6fb2" stroke-width="2.6"/><path d="M${ox},${y0 - 14} V${yb + 4} M${ox - 4},${ys} H590 M${ox - 4},${yb} H590" stroke="#9aa8b5" fill="none"/><text x="${ox}" y="${yb + 22}">Tensiones: <tspan font-weight="700">σ</tspan>, <tspan fill="#1f6fb2" font-weight="700">u</tspan> y <tspan fill="${RO}" font-weight="700">σ′</tspan></text><text x="95" y="${yb + 22}" text-anchor="middle">${i > 0 ? "flujo ascendente" : i < 0 ? "flujo descendente" : "sin flujo"}</text>`;
  return cab(610, 282, "Columna de suelo con flujo vertical y leyes de tensiones") + g + "</svg>";
}
// Excavación en arcilla sobre un acuífero confinado
export function svgFondo(D, e, zw, estado) {
  const k = 210 / D, y0 = 40, yb = y0 + D * k, ye = y0 + e * k, col = ["#b5874a", "#c98f4a", "#d98b7d"][estado];
  return cab(610, 310, "Excavación sobre un acuífero a presión") + `<rect x="30" y="${y0}" width="550" height="${D * k}" fill="#b5874a"/><rect x="180" y="${y0 - 2}" width="250" height="${e * k + 2}" fill="#fff"/><rect x="180" y="${ye}" width="250" height="${yb - ye}" fill="${col}"/><rect x="30" y="${yb}" width="550" height="34" fill="#ecd08a"/><rect x="30" y="${yb}" width="550" height="34" fill="${AG}" opacity=".45"/><path d="M30,${y0} H180 V${ye} H430 V${y0} H580 M30,${yb} H580" fill="none" stroke="${TI}" stroke-width="1.6"/>
    <rect x="92" y="${y0 - 22}" width="8" height="${D * k + 34}" fill="#fff" stroke="${TI}"/><rect x="93" y="${y0 + zw * k}" width="6" height="${(D - zw) * k + 11}" fill="${AZ}"/><path d="M60,${y0 + zw * k} H132" stroke="${AZ}" stroke-dasharray="5 3"/><text x="136" y="${y0 + zw * k + 4}" fill="#fff" font-size="12">nivel</text>${[215, 265, 345, 395].map((x) => flecha(x, yb + 26, x, yb + 3, AZ)).join("")}<text x="305" y="${(ye + yb) / 2 + 5}" text-anchor="middle" fill="#fff" font-weight="700">${estado === 2 ? "el fondo se levanta" : `${fmt(D - e, 1)} m de arcilla`}</text><text x="505" y="${yb + 22}" text-anchor="middle">acuífero a presión</text><text x="305" y="${y0 + e * k / 2 + 5}" text-anchor="middle">excavación: ${fmt(e, 1)} m</text></svg>`;
}
// Presa de tierra homogénea con su línea de saturación. p = presaSeccion(...)
export function svgPresa(p, { H, b, m, n, h }) {
  const e = Math.min(520 / p.base, 190 / H), y0 = 36 + H * e, X = (x) => 300 + p.base * e / 2 - x * e, Y = (y) => y0 - y * e, L = p.base;
  const fin = p.orilla - 0.12 * (p.orilla - p.xa), pts = Array.from({ length: 81 }, (_, i) => p.xa + (fin - p.xa) * i / 80), l = pts.map((x) => `${X(x).toFixed(1)},${Y(p.y(x)).toFixed(1)}`);
  const c = [X(p.orilla) + 0.35 * (X(fin) - X(p.orilla)), Y(p.y(fin)) + 0.25 * (Y(h) - Y(p.y(fin)))];      // enlace con la orilla, dibujado a mano como indica Casagrande
  const agua = `${X(L)},${Y(0)} ${X(p.orilla)},${Y(h)} 10,${Y(h)} 10,${Y(0)}`, humedo = `${X(0)},${y0} ${l.join(" ")} ${X(p.orilla)},${Y(h)} ${X(L)},${y0}`;
  return cab(600, y0 + 45, "Presa de tierra con su línea de saturación") + `<polygon points="${agua}" fill="${AG}" opacity=".6"/><polygon points="${X(L)},${y0} ${X(n * H + b)},${Y(H)} ${X(n * H)},${Y(H)} ${X(0)},${y0}" fill="#dcc19a" stroke="${TI}" stroke-width="1.4"/><polygon points="${humedo}" fill="${AZ}" opacity=".16"/><rect x="10" y="${y0}" width="580" height="10" fill="#6f7982"/>
    <polyline points="${l.join(" ")}" fill="none" stroke="${AZ}" stroke-width="2.8"/><path d="M${X(fin)},${Y(p.y(fin))} Q${c[0]},${c[1]} ${X(p.orilla)},${Y(h)}" fill="none" stroke="${AZ}" stroke-width="2.2" stroke-dasharray="5 3"/>
    <line x1="${X(0)}" y1="${y0}" x2="${X(p.xa)}" y2="${Y(p.ya)}" stroke="${RO}" stroke-width="5"/><text x="${Math.min(590, X(p.xa) + 80)}" y="${Math.min(y0 - 12, Y(p.ya)) - 8}" fill="${RO}" font-weight="700" text-anchor="end">a = ${fmt(p.a, 1)} m</text><text x="16" y="${Y(h) - 6}" fill="${AZ}">h = ${fmt(h, 1)} m</text><text x="300" y="${y0 + 32}" text-anchor="middle">base de ${fmt(L, 1)} m · d = ${fmt(p.d, 1)} m</text></svg>`;
}
