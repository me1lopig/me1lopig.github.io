// Dibujos SVG de los interactivos. Lienzos de 440 de ancho y letra de 15 para que se lean en el móvil.
import { fmt } from "./barras.js";
export const TI = "#22303c", AZ = "#1f4e79", RO = "#b23a2b", OC = "#a8641f", CL = "#e3edf7", GR = "#8d949b";
const FU = `font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="${TI}"`;
let serieId = 0;
// Cada dibujo lleva sus propias puntas de flecha, con identificadores que no se repiten en la página
export function caja(w, h, dibuja, titulo) {
  const id = "d" + ++serieId, punta = (n, c) => `<marker id="${id}${n}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`;
  const color = { [RO]: "r", [AZ]: "a", [OC]: "o", [TI]: "t" };
  const flecha = (x1, y1, x2, y2, c = RO, g = 2.6) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="${c}" stroke-width="${g}" fill="none" marker-end="url(#${id}${color[c]})"/>`;
  return `<svg viewBox="0 0 ${w} ${h}" width="${Math.round(w * 1.15)}" style="max-width:100%;height:auto" role="img" aria-label="${titulo}" ${FU}><defs>${punta("r", RO)}${punta("a", AZ)}${punta("o", OC)}${punta("t", TI)}</defs><rect width="${w}" height="${h}" fill="#fff"/>${dibuja(flecha)}</svg>`;
}
export const texto = (x, y, s, a = "middle", ex = "") => `<text x="${x}" y="${y}" text-anchor="${a}" ${ex}>${s}</text>`;
export const HALO = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
export const traza = (d, c = TI, g = 1.3, ex = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" ${ex}/>`;
const pared = (x, y, h, izq = true) => { let s = traza(`M${x},${y - h / 2} V${y + h / 2}`, TI, 2.2); for (let k = 0; k < Math.floor(h / 9); k++) s += traza(`M${x},${y - h / 2 + 4 + 9 * k} l${izq ? -8 : 8},8`, GR, 1.1); return s; };
const SUB = ["₀", "₁", "₂", "₃", "₄"];

// Pórtico de v vanos y p plantas
export function svgPortico(v, p, empotrado) {
  const w = 440, a = Math.min(92, 372 / v), h = Math.min(64, 208 / p), H = p * h + 62, x0 = (w - v * a) / 2, y0 = 20 + p * h;
  const X = (i) => x0 + i * a, Y = (j) => y0 - j * h;
  return caja(w, H, () => {
    let s = "";
    for (let j = 1; j <= p; j++) s += traza(`M${X(0)},${Y(j)} H${X(v)}`, AZ, 3.2);
    for (let i = 0; i <= v; i++) { s += traza(`M${X(i)},${Y(0)} V${Y(p)}`, AZ, 3.2);
      const yb = empotrado ? Y(0) : Y(0) + 15;
      if (!empotrado) s += `<path d="M${X(i)},${Y(0)} l-9,15 h18 z" fill="#fff" stroke="${TI}" stroke-width="1.6"/>`;
      s += traza(`M${X(i) - 15},${yb} h30`, TI, 1.9); for (let k = 0; k < 4; k++) s += traza(`M${X(i) - 10 + 7 * k},${yb} l-5,7`, GR, 1.1);
      for (let j = 1; j <= p; j++) s += `<circle cx="${X(i)}" cy="${Y(j)}" r="5" fill="${RO}" stroke="#fff" stroke-width="1.4"/>`;
      if (!empotrado) s += `<circle cx="${X(i)}" cy="${Y(0)}" r="4.5" fill="#fff" stroke="${RO}" stroke-width="2"/>`; }
    return s + texto(w / 2, H - 6, empotrado ? "● nudo libre" : "● nudo libre   ○ apoyo que puede girar", "middle", `font-size="14" fill="${RO}"`);
  }, `Pórtico plano de ${v} vanos y ${p} plantas`);
}
// Barras horizontales para comparar cantidades: [{n, v, c}]
export function svgCantidades(filas, titulo) {
  const w = 440, x0 = 188, m = Math.max(...filas.map((f) => f.v), 1), H = filas.length * 34 + 8;
  return caja(w, H, () => filas.map((f, i) => { const y = 6 + i * 34, L = (f.v / m) * (w - x0 - 50); return texto(x0 - 8, y + 19, f.n, "end", 'font-size="14"') + `<rect x="${x0}" y="${y + 3}" width="${Math.max(L, 1.5)}" height="23" rx="3" fill="${f.c}"/>` + texto(x0 + Math.max(L, 1.5) + 7, y + 20, f.v, "start", 'font-weight="700"'); }).join(""), titulo);
}

// Muelles en serie con sus nudos movidos. u: movimientos; F: fuerzas exteriores; modo: qué se impone ("u" | "F"), en el nudo j
export function svgMuelles({ k, u, F, modo, j, uu, uf }) {
  const w = 440, n = k.length, x0 = 30, d = (w - x0 - 62) / n, y = 84, m = Math.max(...u.map(Math.abs), 1e-12), esc = 34 / m;
  const base = (i) => x0 + d * i, X = (i) => base(i) + (i ? u[i - 1] * esc : 0);
  return caja(w, 176, (flecha) => {
    let s = pared(x0, y, 62);
    for (let i = 1; i <= n; i++) s += traza(`M${base(i)},${y - 22} V${y + 50}`, GR, 1.2, 'stroke-dasharray="4 3"');
    for (let e = 0; e < n; e++) { const a = X(e) + (e ? 8 : 0), b = X(e + 1) - 8, l = b - a, q = l / 12; let p = `M${a},${y} l${q},0`; for (let i = 0; i < 10; i++) p += ` L${a + q * (i + 1.5)},${y + (i % 2 ? 9 : -9)}`; p += ` L${b - q},${y} L${b},${y}`;
      s += traza(p, AZ, 2) + texto((a + b) / 2, y + 28, "k" + SUB[e + 1], "middle", `font-size="14" fill="${AZ}"`); }
    for (let i = 1; i <= n; i++) {
      const f = F[i - 1], activo = i === j; s += `<circle cx="${X(i)}" cy="${y}" r="9" fill="${activo ? OC : AZ}"/>` + texto(X(i), y + 5, i, "middle", 'font-size="13" font-weight="700" fill="#fff"');
      if (Math.abs(f) > 1e-9) { const g = Math.sign(f); s += flecha(X(i) - (g * 32) / 2, y - 26, X(i) + (g * 32) / 2, y - 26) + texto(X(i), y - 38, `${fmt(f, uf)}`, "middle", `${HALO} fill="${RO}" font-weight="700"`); }
      const v = u[i - 1]; if (Math.abs(v) * esc > 7) s += flecha(base(i), y + 44, X(i), y + 44, OC, 2);
      s += texto((base(i) + X(i)) / 2, y + 68, `${fmt(v, uu)}`, "middle", `${HALO} fill="${OC}" font-weight="700"`);
    }
    return s + texto(w - 4, 18, "fuerzas (kN)", "end", `font-size="14" fill="${RO}"`) + texto(w - 4, 172, "movimientos (mm)", "end", `font-size="14" fill="${OC}"`);
  }, modo === "u" ? `Fuerzas necesarias para mover una unidad el nudo ${j}` : `Movimientos que produce una fuerza unidad en el nudo ${j}`);
}

// Barra de dos tramos con su diagrama de axiles. fijo: extremo derecho bloqueado
export function svgBarra({ L1, L2, h1 = 34, h2 = 22, F1, F2 = 0, N1, N2, fijo, titulo }) {
  const w = 440, x0 = 44, x2 = fijo ? 396 : 372, x1 = x0 + ((x2 - x0) * L1) / (L1 + L2), y = 58, yN = 166, m = Math.max(Math.abs(N1), Math.abs(N2), 1e-9), e = 32 / m;
  return caja(w, 232, (flecha) => {
    let s = pared(x0, y, 60) + `<rect x="${x0}" y="${y - h1 / 2}" width="${x1 - x0}" height="${h1}" fill="${CL}" stroke="${AZ}" stroke-width="1.6"/><rect x="${x1}" y="${y - h2 / 2}" width="${x2 - x1}" height="${h2}" fill="${CL}" stroke="${AZ}" stroke-width="1.6"/>`;
    if (fijo) s += pared(x2, y, 60, false);
    const carga = (x, F, n) => { if (Math.abs(F) < 1e-9) return ""; const g = Math.sign(F); return flecha(x, y, x + g * 46, y) + texto(x + g * 24, y - 24, `${fmt(Math.abs(F), 0)} kN`, "middle", `${HALO} fill="${RO}" font-weight="700"`); };
    s += carga(x1, F1) + (fijo ? "" : carga(x2, F2));
    const pinta = (N) => (N >= 0 ? "#cfe0f1" : "#f3d9b8"), borde = (N) => (N >= 0 ? AZ : OC);
    for (const [a, b, N] of [[x0, x1, N1], [x1, x2, N2]]) { const alto = Math.abs(N) * e; s += `<rect x="${a}" y="${N >= 0 ? yN - alto : yN}" width="${b - a}" height="${alto}" fill="${pinta(N)}" stroke="${borde(N)}" stroke-width="1.5"/>` + texto((a + b) / 2, N >= 0 ? yN + 19 : yN - 8, `${fmt(N, 1)} kN`, "middle", `fill="${borde(N)}" font-weight="700"`); }
    return s + traza(`M${x0},${yN} H${x2}`, TI, 1.6) + texto(x0, 114, "Axil N (tracción +)", "start", 'font-size="14"');
  }, titulo);
}
