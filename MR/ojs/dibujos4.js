// Perfil de rugosidad a escala, para el tema 4.
import { AZ, TI } from "./dibujos.js";
import { perfil } from "./juntas.js";
export function svgPerfil(jrc) {
  const w = 440, h = 96, x0 = 20, e = 4, y0 = 40, pts = perfil(jrc).map(([x, y]) => [x0 + x * e, y0 - y * e]);
  const linea = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return `<svg viewBox="0 0 ${w} ${h}" width="${Math.round(w * 1.15)}" style="max-width:100%;height:auto" role="img" aria-label="Perfil de rugosidad de 10 centímetros" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" fill="${TI}"><rect width="${w}" height="${h}" fill="#fff"/>
  <polygon points="${x0},68 ${linea} ${x0 + 100 * e},68" fill="#ecd3a6"/><polyline points="${linea}" fill="none" stroke="${AZ}" stroke-width="2.4"/>
  <path d="M${x0},74 V82 M${x0},78 H${x0 + 100 * e} M${x0 + 100 * e},74 V82" stroke="${TI}" fill="none"/><text x="${w / 2}" y="94" text-anchor="middle">10 cm, misma escala vertical</text></svg>`;
}
