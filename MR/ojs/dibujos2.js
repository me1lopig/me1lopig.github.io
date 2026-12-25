// Red estereográfica (hemisferio inferior) para los interactivos del tema 2.
import { TI, AZ, RO } from "./dibujos.js";
import { proyecta, ciclografica, polo } from "./discontinuidades.js";
// planos: [{db, b, c, n, relleno, flecha}], polos: [{db, b, c, n, r}], rectas: [{t, p, c, n}]
export function red({ planos = [], polos = [], rectas = [], area = true, titulo = "Proyección estereográfica" }) {
  const w = 440, h = 400, cx = w / 2, cy = 202, R = 165, P = ([x, y]) => [cx + R * x, cy - R * y];
  const HALO = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
  let g = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#fbfdff" stroke="${TI}" stroke-width="1.6"/>`;
  for (const q of [30, 60]) g += `<circle cx="${cx}" cy="${cy}" r="${R * Math.hypot(...proyecta({ t: 0, p: q }, area))}" fill="none" stroke="#dbe4ec"/>`;
  g += `<path d="M${cx - R},${cy} H${cx + R} M${cx},${cy - R} V${cy + R}" stroke="#dbe4ec"/>`;
  for (let a = 0; a < 360; a += 10) { const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180), l = a % 30 ? 5 : 9; g += `<path d="M${cx + R * s},${cy - R * c} L${cx + (R + l) * s},${cy - (R + l) * c}" stroke="${TI}"/>`; }
  for (const [a, n] of [[0, "N"], [90, "E"], [180, "S"], [270, "W"]]) g += `<text x="${cx + (R + 21) * Math.sin(a * Math.PI / 180)}" y="${cy - (R + 21) * Math.cos(a * Math.PI / 180) + 6}" text-anchor="middle" font-weight="700" font-size="17">${n}</text>`;
  const rot = (x, y, n, c, dx = 10, dy = -8) => { const izq = x > cx + 60; return `<text x="${x + (izq ? -dx : dx)}" y="${y + dy}" text-anchor="${izq ? "end" : "start"}" fill="${c}" font-weight="700" ${HALO}>${n}</text>`; };
  for (const p of planos) { const v = ciclografica(p, area).map(P); g += `<polyline points="${v.map((q) => q.map((z) => z.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="${p.c}" stroke-width="3"/>`;
    if (p.flecha) { const [x, y] = P(proyecta({ t: p.db, p: p.b }, area)); g += `<path d="M${cx},${cy} L${x},${y}" stroke="${p.c}" stroke-width="1.6" stroke-dasharray="5 4"/><path d="M${x - 5},${y - 5} h10 v10 h-10 z" fill="${p.c}"/>`; } }
  let rotulos = "";
  for (const p of polos) { const [x, y] = P(proyecta(polo(p), area)); g += `<circle cx="${x}" cy="${y}" r="${p.r ?? 6}" fill="${p.c}" ${p.r ? 'opacity=".55"' : 'stroke="#fff" stroke-width="1.5"'}/>`; if (p.n) rotulos += rot(x, y, p.n, p.c); }
  for (const p of planos) if (p.n) { const [x, y] = P(ciclografica(p, area)[14]); rotulos += rot(x, y, p.n, p.c, 9, 5); }
  for (const l of rectas) { const [x, y] = P(proyecta(l, area)); g += `<path d="M${x},${y - 8} L${x + 8},${y} L${x},${y + 8} L${x - 8},${y} z" fill="${l.c}" stroke="#fff" stroke-width="1.5"/>`; if (l.n) rotulos += rot(x, y, l.n, l.c, 12, -9); }
  return `<svg viewBox="0 0 ${w} ${h}" width="${Math.round(w * 1.08)}" style="max-width:100%;height:auto" role="img" aria-label="${titulo}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="15" fill="${TI}"><rect width="${w}" height="${h}" fill="#fff"/>${g}${rotulos}</svg>`;
}
// Corte de un macizo con tres familias: trazas en una cara vertical orientada según «rumbo», de L por H metros
export function cara({ familias, cinta, L = 6, H = 4, titulo }) {
  const w = 440, h = 300, x0 = 10, y0 = 10, e = (w - 20) / L, hh = H * e; let g = "", id = "k" + Math.random().toString(36).slice(2, 7);
  g += `<clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${w - 20}" height="${hh}"/></clipPath><rect x="${x0}" y="${y0}" width="${w - 20}" height="${hh}" fill="#ecdcbc"/><g clip-path="url(#${id})">`;
  for (const f of familias) { // f.a: ángulo de la traza con la horizontal, f.d: separación medida en horizontal (m)
    const n = Math.ceil((L + H / Math.max(0.2, Math.abs(Math.tan(f.a)))) / f.d) + 1;
    for (let i = -n; i <= n; i++) { const xb = x0 + (w - 20) / 2 + (i + 0.5) * f.d * e, k = 1000; g += `<path d="M${xb - k * Math.cos(f.a)},${y0 + hh / 2 - k * Math.sin(f.a)} L${xb + k * Math.cos(f.a)},${y0 + hh / 2 + k * Math.sin(f.a)}" stroke="${f.c}" stroke-width="${f.g ?? 2.2}"/>`; } }
  g += `</g><rect x="${x0}" y="${y0}" width="${w - 20}" height="${hh}" fill="none" stroke="${TI}" stroke-width="1.6"/>`;
  if (cinta) g += `<path d="M${x0},${y0 + hh / 2} H${w - 10}" stroke="${RO}" stroke-width="4"/>`;
  return `<svg viewBox="0 0 ${w} ${Math.round(hh + 20)}" width="${Math.round(w * 1.08)}" style="max-width:100%;height:auto" role="img" aria-label="${titulo}">${g}</svg>`;
}
