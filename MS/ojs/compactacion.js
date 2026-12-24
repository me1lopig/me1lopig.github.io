// Compactación y CBR (Tema 3). Pesos específicos en kN/m³, humedad y saturación en tanto por uno salvo w en % en las curvas.
import { GW } from "./suelos.js";
export const gdSaturacion = (w, G, Sr = 1, gw = GW) => G * gw / (1 + w * G / Sr);            // (3.3)
export const saturacion = (w, gd, G, gw = GW) => w * G / (G * gw / gd - 1);
// Energía por unidad de volumen, J/cm³: maza (kg), caída (m), golpes por capa, capas, volumen (cm³)
export const energia = (m, h, golpes, capas, V) => m * 9.81 * h * golpes * capas / V;        // (3.1)

// Parábola por mínimos cuadrados [[x, y], ...]. Devuelve el vértice y la función.
export function parabola(pts) {
  const n = pts.length, x0 = pts.reduce((s, p) => s + p[0], 0) / n, S = [0, 0, 0, 0, 0], T = [0, 0, 0];
  for (const [x, y] of pts) { const u = x - x0; for (let k = 0; k < 5; k++) S[k] += u ** k; for (let k = 0; k < 3; k++) T[k] += y * u ** k; }
  const M = [[S[0], S[1], S[2], T[0]], [S[1], S[2], S[3], T[1]], [S[2], S[3], S[4], T[2]]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k < 4; k++) M[j][k] -= f * M[i][k]; }
  const [a, b, c] = M.map((f, i) => f[3] / f[i]), u = -b / (2 * c);
  return { x: x0 + u, y: a + b * u + c * u * u, f: (x) => a + b * (x - x0) + c * (x - x0) ** 2, concava: c < 0 };
}
// Ensayo Proctor con datos propios [{w (%), gd}]: óptimo, saturación de cada punto y fiabilidad del ajuste
export function analizaProctor(filas, G) {
  const pts = filas.map((f) => [f.w, f.gd]).sort((a, b) => a[0] - b[0]);
  if (new Set(pts.map((p) => p[0])).size < 3) return { pts, error: "Hacen falta tres humedades distintas." };
  const p = parabola(pts), Srs = pts.map(([w, gd]) => saturacion(w / 100, gd, G)), imposibles = Srs.filter((s) => s > 1 || s < 0).length;
  if (!p.concava) return { pts, Srs, imposibles, error: "Los puntos no forman un máximo: la curva no baja a los dos lados. Revisa los datos o ensaya más humedades." };
  return { pts, Srs, imposibles, w: p.x, gd: p.y, f: p.f, Sr: saturacion(p.x / 100, p.y, G), dentro: p.x > pts[0][0] && p.x < pts.at(-1)[0] };
}
// Suelos de ejemplo: pares [w %, γd] de los ensayos normal (PN) y modificado (PM)
export const SUELOS_PROCTOR = {
  "Arena limosa": { G: 2.67, PN: [[7, 18.2], [9, 18.9], [11, 19.2], [13, 18.8], [15, 17.9]], PM: [[5, 19.5], [7, 20.4], [8.5, 20.6], [10, 20.3], [12, 19.2]] },
  "Arcilla de baja plasticidad": { G: 2.70, PN: [[12, 16.4], [14.5, 17.2], [17, 17.5], [19, 17.2], [21.5, 16.4]], PM: [[8, 18.0], [10, 18.9], [12.5, 19.3], [15, 18.3], [17, 17.5]] },
  "Arcilla de alta plasticidad": { G: 2.74, PN: [[20, 14.2], [23, 14.8], [26, 15.0], [29, 14.7], [32, 14.0]], PM: [[13, 16.2], [16, 17.1], [18.5, 17.4], [21, 16.6], [24, 15.6]] }
};
export const PATRON = { f25: 13.2, f5: 20.0 };                                                   // fuerzas patrón, kN
export const cbr = (F25, F5) => { const a = 100 * F25 / PATRON.f25, b = 100 * F5 / PATRON.f5; return { a, b, CBR: Math.max(a, b) }; };   // (3.5)
export const interpola = (pts, x) => { const i = Math.max(1, pts.findIndex((p) => p[0] >= x) < 0 ? pts.length - 1 : pts.findIndex((p) => p[0] >= x)), [a, b] = [pts[i - 1], pts[i]]; return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0]); };
export const moduloPlaca = (D, dp, ds) => 0.75 * D * dp / ds;                                     // (3.8) MPa, mm

const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
const red = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
export function ejercicioProctor(rng = Math.random) {
  const G = 2.70, wo = entre(rng, 10, 18, 0.5), V = 1000;
  const gm = red(gdSaturacion(wo / 100, G, entre(rng, 0.78, 0.84, 0.01)), 2), k = 0.075 + 0.025 * rng();
  const filas = [-3, -1.5, 0, 1.5, 3].map((d) => { const w = red(wo + d, 1), gd = gm - k * d * d; return { w, M: Math.round(gd / GW * (1 + w / 100) * V) }; })
    .map((f) => ({ ...f, g: f.M / V * GW, gd: f.M / V * GW / (1 + f.w / 100) }));
  const p = parabola(filas.map((f) => [f.w, f.gd]));
  return { G, V, filas, wopt: p.x, gdmax: p.y, Sr: saturacion(p.x / 100, p.y, G), f: p.f };
}
export function ejercicioArena(rng = Math.random) {
  for (;;) { const d = sorteoArena(rng); if (Math.abs(d.gc - d.exige) >= 0.1) return d; }      // sin casos en los que el redondeo contradiga el resultado
}
function sorteoArena(rng) {
  const wopt = entre(rng, 8, 14, 0.5), gdmax = red(gdSaturacion(wopt / 100, 2.70, 0.82), 1), da = entre(rng, 1.40, 1.50, 0.01), exige = entre(rng, 0, 1, 1) ? 95 : 100;
  const V = entre(rng, 1800, 2400, 10), gc = entre(rng, 0.93, 1.02, 0.005), w = red(wopt + entre(rng, -2, 0.7, 0.1), 1);
  const Ma = Math.round(V * da), Md = Math.round(gc * gdmax / GW * V), M = Math.round(Md * (1 + w / 100));
  const vol = Ma / da, gd = Md / vol * GW;
  return { gdmax, wopt, da, exige, Ma, M, Md, vol, w: (M - Md) / Md, gd, gc: 100 * gd / gdmax, ok: 100 * gd / gdmax >= exige };
}
export function ejercicioCBR(rng = Math.random) {
  const base = entre(rng, 4, 25, 1), F25 = red(PATRON.f25 * base / 100, 2), F5 = red(PATRON.f5 * base * (0.85 + 0.3 * rng()) / 100, 2), h0 = 127, dh = red(0.2 + 3.6 * rng(), 2);
  const r = cbr(F25, F5); return { F25, F5, h0, dh, hin: 100 * dh / h0, ...r, zona: r.CBR >= 5 ? "coronación, núcleo y cimiento" : r.CBR >= 3 ? "núcleo y cimiento" : "ninguna zona, salvo estudio especial" };
}
