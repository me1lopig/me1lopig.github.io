// Dibujo SVG del tema 7: barras de intervalo para la sensibilidad al GSI.
import { AZ, RO, TI } from "./dibujos.js";
import { fmt } from "./rocas.js";
// filas: [{n, u, v: [mín, medio, máx], d}]. Cada fila se dibuja respecto a su valor medio, de 0 al 200 %
export function svgSensibilidad(filas) {
  const w = 440, x0 = 116, x1 = 428, X = (r) => x0 + Math.min(2.2, Math.max(0, r)) / 2.2 * (x1 - x0), h = 40 + filas.length * 52; let g = "";
  for (const k of [0.5, 1, 1.5, 2]) g += `<path d="M${X(k)},10 V${h - 30}" stroke="${k === 1 ? "#8fa3b7" : "#e3e9ef"}"/><text x="${X(k)}" y="${h - 10}" text-anchor="middle" font-size="14">${100 * k} %</text>`;
  filas.forEach((f, i) => { const y = 34 + i * 52, [a, m, b] = f.v; g += `<text x="${x0 - 10}" y="${y + 5}" text-anchor="end" font-weight="600">${f.n}</text><path d="M${X(a / m)},${y} H${X(b / m)}" stroke="${AZ}" stroke-width="12" stroke-linecap="round" opacity=".55"/><circle cx="${X(1)}" cy="${y}" r="6" fill="${RO}"/>`;
    const j = X(b / m) - X(a / m) < 46, xa = j ? X(1) - 6 : X(a / m) - 2, xb = j ? X(1) + 6 : X(b / m) + 2;   // si están juntos, uno a cada lado
    g += `<text x="${xa}" y="${y + 25}" text-anchor="${j ? "end" : "middle"}" font-size="14">${fmt(a, f.d)}</text><text x="${xb}" y="${y + 25}" text-anchor="${j ? "start" : "middle"}" font-size="14">${fmt(b, f.d)}</text>`; });
  return `<svg viewBox="0 0 ${w} ${h}" width="${Math.round(w * 1.15)}" style="max-width:100%;height:auto" role="img" aria-label="Variación de los parámetros con el GSI" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="${TI}"><rect width="${w}" height="${h}" fill="#fff"/>${g}</svg>`;
}
