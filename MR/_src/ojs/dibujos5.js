// Dibujos SVG del tema 5: testigo, barras de carga, puntuación del RMR y sección del talud.
import { AZ, RO, OC, TI } from "./dibujos.js";
import { fmt } from "./rocas.js";
const HALO = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
const caja = (w, h, g, t) => `<svg viewBox="0 0 ${w} ${h}" width="${Math.round(w * 1.15)}" style="max-width:100%;height:auto" role="img" aria-label="${t}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="${TI}"><rect width="${w}" height="${h}" fill="#fff"/>${g}</svg>`;
const tx = (x, y, s, a = "middle", e = "") => `<text x="${x}" y="${y}" text-anchor="${a}" ${e}>${s}</text>`;
export const CLASES = ["#c0523f", "#dc9356", "#ead28a", "#a9c98c", "#6fa673"];          // de V a I

export function svgTestigo(piezas, total) {
  const w = 440, x0 = 12, e = (w - 24) / total; let x = x0, g = `<rect x="${x0}" y="40" width="${w - 24}" height="40" fill="#f3f5f7" stroke="#8fa3b7" stroke-dasharray="4 3"/>`;
  for (const p of piezas) { const a = p * e, si = p >= 10; g += `<rect x="${x + 0.8}" y="42" width="${Math.max(1, a - 1.6)}" height="36" rx="3" fill="${si ? "#d9b27c" : "#e3e6e9"}" stroke="${si ? "#5f4522" : "#7a8792"}" stroke-width="1.4"/>` + (a > 17 ? tx(x + a / 2, 65, fmt(p, p % 1 ? 1 : 0), "middle", `font-size="14" font-weight="${si ? 700 : 400}"`) : ""); x += a; }
  g += `<rect x="12" y="10" width="14" height="14" fill="#d9b27c" stroke="#5f4522"/>` + tx(32, 22, "cuenta (10 cm o más)", "start", 'font-size="14"') + `<rect x="210" y="10" width="14" height="14" fill="#e3e6e9" stroke="#7a8792"/>` + tx(230, 22, "no cuenta", "start", 'font-size="14"');
  g += `<path d="M${x0},86 V96 M${x0},91 H${w - 12} M${w - 12},86 V96" stroke="${TI}" fill="none"/>` + tx(w / 2, 110, `maniobra de ${fmt(total, 0)} cm`, "middle", 'font-size="14"');
  return caja(w, 118, g, "Testigo de sondeo con las piezas que cuentan para el RQD");
}
// filas: [{n, a, b}] en kPa (b opcional: intervalo)
export function svgCargas(filas) {
  const w = 440, M = Math.max(1, ...filas.map((f) => f.b ?? f.a)) * 1.28, X = (v) => 12 + (v / M) * (w - 24); let g = "";
  filas.forEach((f, i) => { const y = 20 + i * 54, b = f.b ?? f.a; g += tx(12, y, f.n, "start", 'font-weight="600"') + `<path d="M12,${y + 6} V${y + 30}" stroke="${TI}"/>`;
    g += f.b != null ? `<rect x="${X(f.a)}" y="${y + 8}" width="${Math.max(2, X(f.b) - X(f.a))}" height="20" fill="${f.c}" opacity=".85"/>` : `<rect x="12" y="${y + 8}" width="${Math.max(2, X(f.a) - 12)}" height="20" fill="${f.c}" opacity=".85"/>`;
    g += tx(X(b) + 6, y + 24, f.b != null ? `${fmt(f.a, 0)} – ${fmt(f.b, 0)} kPa` : `${fmt(f.a, 0)} kPa`, "start", 'font-size="14"'); });
  return caja(w, 20 + filas.length * 54, g, "Presión sobre el sostenimiento según cada método");
}
// partes: [{n, p, m}]; valor final
export function svgRMR(partes, valor, rotulo = "RMR") {
  const w = 440; let g = "";
  partes.forEach((q, i) => { const y = 12 + i * 27; g += tx(150, y + 15, q.n, "end", 'font-size="14"') + `<rect x="160" y="${y}" width="${q.m * 7}" height="19" fill="#e9eef3"/><rect x="160" y="${y}" width="${q.p * 7}" height="19" fill="${AZ}"/>` + tx(160 + q.m * 7 + 6, y + 15, `${q.p} de ${q.m}`, "start", 'font-size="14"'); });
  const y = 12 + partes.length * 27 + 40, X = (v) => 16 + v * 4.08;
  ["V", "IV", "III", "II", "I"].forEach((n, k) => { g += `<rect x="${X(20 * k)}" y="${y}" width="${20 * 4.08}" height="28" fill="${CLASES[k]}" stroke="#fff"/>` + tx(X(20 * k + 10), y + 20, n, "middle", 'font-weight="700"') + tx(X(20 * k), y + 45, 20 * k, "middle", 'font-size="14"'); });
  g += tx(X(100), y + 45, 100, "middle", 'font-size="14"') + `<path d="M${X(valor) - 7},${y - 14} h14 l-7,13 z" fill="${RO}"/>` + tx(Math.min(Math.max(X(valor), 50), 390), y - 20, `${rotulo} = ${fmt(valor, 0)}`, "middle", `font-weight="700" fill="${RO}"`);
  return caja(w, y + 54, g, `Puntuación de cada parámetro y clase según el ${rotulo}`);
}
export function svgTalud({ bs, bj, vuelco }) {
  const w = 440, h = 210, pie = [150, 180], H = 140, t = (a) => Math.tan(a * Math.PI / 180), cab = [pie[0] + H / t(bs), pie[1] - H], id = "t" + Math.random().toString(36).slice(2, 8);
  const roca = `M0,${pie[1]} L${pie} L${cab} L${w},${cab[1]} V${h} H0 z`; let g = `<clipPath id="${id}"><path d="${roca}"/></clipPath><path d="${roca}" fill="#ecd3a6" stroke="${TI}" stroke-width="2"/><g clip-path="url(#${id})">`;
  // El talud mira a la izquierda: las juntas de rotura plana buzan a la izquierda; las de vuelco, a la derecha
  const ang = (vuelco ? bj : -bj) * Math.PI / 180, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
  for (let k = -22; k <= 22; k++) { const cx = 230 + nx * k * 24, cy = 110 + ny * k * 24; g += `<path d="M${cx - 500 * ux},${cy - 500 * uy} L${cx + 500 * ux},${cy + 500 * uy}" stroke="${k ? "#5f4522" : RO}" stroke-width="${k ? 1.6 : 3}"/>`; }
  g += "</g>" + tx(66, 30, `talud: ${fmt(bs, 0)}°`, "middle", `font-weight="700" ${HALO}`) + tx(66, 52, `junta: ${fmt(bj, 0)}°`, "middle", `font-weight="700" fill="${RO}" ${HALO}`);
  return caja(w, h, g, "Sección del talud con la familia de juntas");
}
