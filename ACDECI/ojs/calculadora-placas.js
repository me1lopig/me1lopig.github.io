// Motor de las calculadoras del prontuario de placas. Usa los motores de cada tema. kN y m. Sin dependencias.
import { rigidez } from "./placas.js";
import { diferencias } from "./placas-ampliacion.js";
import { mecanismos, pesimo, momentoUltimo } from "./lineas-rotura.js";

export const MATERIALES = { "Hormigón": { E: 30, nu: 0.2 }, "Acero": { E: 210, nu: 0.3 }, "Aluminio": { E: 70, nu: 0.33 }, "Vidrio": { E: 70, nu: 0.22 } };

// Máximos y mínimos de una malla con su posición
export function extremosMalla(M, a, b) {
  const ny = M.length - 1, nx = M[0].length - 1; let max = { v: -Infinity }, min = { v: Infinity };
  M.forEach((f, j) => f.forEach((v, i) => { const p = { v, x: (a * i) / nx, y: (b * j) / ny }; if (v > max.v + 1e-12 * Math.abs(v)) max = p; if (v < min.v - 1e-12 * Math.abs(v)) min = p; }));
  return { max, min };
}

const mallaDe = (a, b, n) => (a <= b ? [n, Math.max(4, 2 * Math.round((n * b) / a / 2))] : [Math.max(4, 2 * Math.round((n * a) / b / 2)), n]);

// Placa rectangular. E en GPa, h en m, q en kN/m², P (kN) centrada en un cuadrado de lado c, k en kN/m³
export function placaRectangular({ a, b, h, E, nu, q = 0, P = 0, c = 0.2, k = 0, bordes }) {
  const D = rigidez(E * 1e6, h, nu), n = Math.max(a / b, b / a) > 3 ? 16 : 28, cargas = P ? [{ x: a / 2, y: b / 2, P, u: Math.min(c, a), v: Math.min(c, b) }] : [];
  const calc = (m) => { const [nx, ny] = mallaDe(a, b, m); return diferencias({ a, b, nx, ny, D, nu, k, q, cargas, bordes, despegue: k > 0 }); };
  const g = calc(n), g2 = g && calc(n / 2); if (!g) return null;
  const w = extremosMalla(g.w, a, b), Mx = extremosMalla(g.Mx, a, b), My = extremosMalla(g.My, a, b), w2 = extremosMalla(g2.w, a, b);
  // tensiones en las caras: principal máxima en valor absoluto y Von Mises
  let s1 = 0, vm = 0; const f = 6 / h ** 2 / 1000;
  g.Mx.forEach((fila, j) => fila.forEach((mx, i) => { const my = g.My[j][i], t = g.Mxy[j][i], m = (mx + my) / 2, r = Math.hypot((mx - my) / 2, t); s1 = Math.max(s1, f * Math.max(Math.abs(m + r), Math.abs(m - r))); vm = Math.max(vm, f * Math.sqrt(mx * mx + my * my - mx * my + 3 * t * t)); }));
  // fuerza de anclaje en las esquinas con los dos bordes apoyados: 2|Mxy|. El torsor tiene ahí un máximo, y se extrapola con una parábola
  const ny = g.w.length - 1, nx = g.w[0].length - 1, tor = (i, j) => (-D * (1 - nu) * (g.w[j + 1][i + 1] - g.w[j + 1][i] - g.w[j][i + 1] + g.w[j][i])) / ((a / nx) * (b / ny));
  const R = [["x0", "y0", 0, 0, 1, 1], ["xa", "y0", nx - 1, 0, -1, 1], ["x0", "yb", 0, ny - 1, 1, -1], ["xa", "yb", nx - 1, ny - 1, -1, -1]].map(([u, v, i, j, p, r]) => (bordes[u] === "apoyado" && bordes[v] === "apoyado" ? 2 * Math.abs(1.125 * tor(i, j) - 0.125 * tor(i + p, j + r)) : null));
  // en esas esquinas solo hay torsor, R/2, que puede dar la mayor tensión de Von Mises
  for (const v of R) if (v !== null) { s1 = Math.max(s1, (f * v) / 2); vm = Math.max(vm, (f * Math.sqrt(3) * v) / 2); }
  const total = g.cargaTotal, mayor = Math.max(Math.abs(w.max.v), Math.abs(w.min.v)), m2 = Math.max(Math.abs(w2.max.v), Math.abs(w2.min.v));
  return { D, g, w, Mx, My, s1, vm, R, total, terreno: g.reaccionTerreno, wmax: mayor, wh: mayor / h, esbeltez: h / Math.min(a, b), error: Math.abs(mayor - m2) / 3 / mayor, nx, ny };
}

// Coeficientes con carga uniforme: w = α q a⁴/D, M = β q a². Extrapolación de Richardson con dos mallas
export function coeficientes(bordes, r, nu, n = 24) {
  const v = [n / 2, n].map((m) => {
    const [nx, ny] = mallaDe(1, r, r < 1 ? 2 * Math.round((m * r) / 2) || 2 : m), g = diferencias({ a: 1, b: r, nx: r < 1 ? m : nx, ny: r < 1 ? Math.max(4, 2 * Math.round((m * r) / 2)) : ny, D: 1, nu, q: 1, bordes });
    const X = extremosMalla(g.Mx, 1, r), Y = extremosMalla(g.My, 1, r); return [extremosMalla(g.w, 1, r).max.v, X.max.v, Y.max.v, X.min.v, Y.min.v];
  });
  return v[1].map((x, i) => (Math.abs(x) < 1e-9 ? 0 : x + (x - v[0][i]) / 3));
}

// Losa de hormigón: de la armadura (cm²/m) a la carga de rotura. d en m; fck y fyk en MPa; i = armadura superior / inferior en los bordes
export function losaRotura({ a, b, Asx, Asy, Asn, d, fck, fyk, bordes }) {
  const fcd = fck / 1.5, fyd = fyk / 1.15, X = momentoUltimo(Asx, d, fyd, fcd), Y = momentoUltimo(Asy, d, fyd, fcd), N = momentoUltimo(Asn, d, fyd, fcd), e = (t) => (t === "empotrado" ? N.m : 0);
  const L = mecanismos({ a, b, mx: X.m, my: Y.m, neg: { x0: e(bordes.x0), xa: e(bordes.xa), y0: e(bordes.y0), yb: e(bordes.yb) }, libre: bordes.yb === "libre" }), k = pesimo(L);
  return { X, Y, N, q: k.qs, qd: k.qs / 1.1, k, xd: Math.max(X.xd, Y.xd, Object.values(bordes).includes("empotrado") ? N.xd : 0) };
}
