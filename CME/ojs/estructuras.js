// Motor de cálculo del tema 3: método directo de la rigidez para estructuras planas.
// Unidades: kN y m. nudos: [[x, y]…]; barras: [{ i, j, EA, EI, tipo }…], con los nudos numerados desde 1.
import { biarticulada, rigida, giro2, giro3, bloques, aGlobales, traspuesta, ceros, flecha, matvec, matmul, fmt } from "./matrices.js";

export const geometria = (nudos, b) => { const [p, q] = [nudos[b.i - 1], nudos[b.j - 1]], dx = q[0] - p[0], dy = q[1] - p[1]; return { L: Math.hypot(dx, dy), a: Math.atan2(dy, dx) }; };
export const indices = (n, g) => Array.from({ length: g }, (_, k) => g * (n - 1) + k);                    // (3.7): filas del nudo n

export function elemento(nudos, b, g = 3) {
  const { L, a } = geometria(nudos, b), Kl = g === 2 ? biarticulada(b.EA, L) : (b.tipo ?? rigida)(b.EA, b.EI, L), Lb = bloques(g === 2 ? giro2(a) : giro3(a));
  return { L, a, Kl, Lb, K: aGlobales(Kl, Lb), gdl: [...indices(b.i, g), ...indices(b.j, g)] };
}
export function ensamblar(nudos, barras, g = 3) {                                                          // (3.6)
  const K = ceros(g * nudos.length), E = barras.map((b) => elemento(nudos, b, g));
  for (const e of E) e.gdl.forEach((f, r) => e.gdl.forEach((c, s) => (K[f][c] += e.K[r][s])));
  return { K, E };
}
// Resuelve K u = F con K simétrica, por LDLᵀ con pivote diagonal sobre la matriz escalada. nulos: pivotes nulos (mecanismos)
export function resolverSimetrico(K, F) {
  const n = F.length, d = K.map((f, i) => (f[i] > 0 ? 1 / Math.sqrt(f[i]) : 1)), A = K.map((f, i) => f.map((x, j) => x * d[i] * d[j])), b = F.map((x, i) => x * d[i]), o = [...Array(n).keys()];
  for (let k = 0; k < n; k++) {
    let m = k; for (let i = k + 1; i < n; i++) if (A[o[i]][o[i]] > A[o[m]][o[m]]) m = i; [o[k], o[m]] = [o[m], o[k]];
    const p = A[o[k]][o[k]]; if (p < 1e-9) return { nulos: n - k };
    for (let i = k + 1; i < n; i++) { const r = A[o[i]][o[k]] / p; if (r) { for (let j = k; j < n; j++) A[o[i]][o[j]] -= r * A[o[k]][o[j]]; b[o[i]] -= r * b[o[k]]; } }
  }
  const u = Array(n).fill(0); for (let k = n - 1; k >= 0; k--) { let s = b[o[k]]; for (let j = k + 1; j < n; j++) s -= A[o[k]][o[j]] * u[o[j]]; u[o[k]] = s / A[o[k]][o[k]]; }
  return { nulos: 0, u: u.map((x, i) => x * d[i]) };
}
// apoyos: { nudo: [1, 1, 1] } con 1 en cada movimiento impedido; cargas: { nudo: [Fx, Fy, M] }
export function calcular({ nudos, barras, apoyos = {}, cargas = {}, g = 3 }) {
  const n = g * nudos.length, { K, E } = ensamblar(nudos, barras, g), F = Array(n).fill(0), fijo = Array(n).fill(false);
  for (const [k, f] of Object.entries(cargas)) f.forEach((x, i) => (F[g * (k - 1) + i] += x));
  for (const [k, f] of Object.entries(apoyos)) f.forEach((x, i) => x && (fijo[g * (k - 1) + i] = true));
  const l = [...Array(n).keys()].filter((i) => !fijo[i]), s = [...Array(n).keys()].filter((i) => fijo[i]);
  const r = resolverSimetrico(l.map((i) => l.map((j) => K[i][j])), l.map((i) => F[i])); if (r.nulos) return { nulos: r.nulos, K, l, s };
  const u = Array(n).fill(0); l.forEach((i, k) => (u[i] = r.u[k]));                                         // (3.10)
  const Ku = matvec(K, u), R = Ku.map((x, i) => (fijo[i] ? x - F[i] : 0));                                  // (3.11)
  const B = E.map((e, k) => { const dl = matvec(traspuesta(e.Lb), e.gdl.map((i) => u[i])), Pl = matvec(e.Kl, dl), b = barras[k];
    return { ...e, i: b.i, j: b.j, tipo: b.tipo ?? rigida, dl, Pl, P: matvec(e.Lb, Pl), N: Pl[g], V: g === 3 ? Pl[1] : 0, MI: g === 3 ? -Pl[2] : 0, MJ: g === 3 ? Pl[5] : 0 }; });
  return { nulos: 0, K, F, u, R, l, s, B, g };
}
export const TIPOS_APOYO = { Empotrado: [1, 1, 1], Articulado: [1, 1, 0], Rodillo: [0, 1, 0], Libre: [0, 0, 0] };

// Pórtico de cinco nudos. A en cm², I en cm⁴, E = 210 GPa. Sentido de las barras: el de las diapositivas
export const NUDOS5 = [[0, 0], [0, 3], [4, 6], [4, 0], [4, 3]], BARRAS5 = [[1, 2, "a"], [2, 3, "b"], [5, 2, "c"], [5, 3, "d"], [5, 4, "e"]];
export const portico5 = ({ A = 80, I = 6000, ap1 = "Empotrado", ap4 = "Empotrado", cargas = { 2: [30, 0, 0], 3: [0, -60, 0] } } = {}) =>
  ({ nudos: NUDOS5, barras: BARRAS5.map(([i, j]) => ({ i, j, EA: 21000 * A, EI: 2.1 * I })), apoyos: { 1: TIPOS_APOYO[ap1], 4: TIPOS_APOYO[ap4] }, cargas });

// ---------- Numeración y ancho de banda ----------
export const diferencia = (barras) => Math.max(...barras.map(([i, j]) => Math.abs(i - j)));
export const semiancho = (barras, g = 3) => g * (diferencia(barras) + 1);                                  // (3.13)
// Pórtico de v vanos y p plantas, con los nudos de la base. modo: "Por plantas" | "Por pilares" | "Salteada"
export function numerar(v, p, modo) {
  const c = v + 1, f = p + 1, n = c * f, orden = [];
  for (let k = 0; k < n; k++) orden.push(modo === "Por pilares" ? [Math.floor(k / f), k % f] : [k % c, Math.floor(k / c)]);
  if (modo === "Salteada") { const imp = orden.filter((_, k) => k % 2 === 0), par = orden.filter((_, k) => k % 2); orden.splice(0, n, ...imp, ...par); }
  const num = Object.fromEntries(orden.map(([i, j], k) => [`${i},${j}`, k + 1])), barras = [];
  for (let j = 0; j < f; j++) for (let i = 0; i < c; i++) { if (j) barras.push([num[`${i},${j - 1}`], num[`${i},${j}`]]); if (i && j) barras.push([num[`${i - 1},${j}`], num[`${i},${j}`]]); }
  return { n, num, barras };
}

// ---------- Ejercicios con datos aleatorios ----------
const entero = (rng, a, b, paso = 1) => a + paso * Math.floor(rng() * (Math.floor((b - a) / paso) + 1));
const elegir = (rng, l) => l[Math.floor(rng() * l.length)];
// A · Ménsula de dos barras biarticuladas: la 1-3 inclinada y la 2-3 horizontal
export function ejercicioMensula(rng = Math.random) {
  const [a, h, L] = elegir(rng, [[4, 3, 5], [3, 4, 5], [8, 6, 10], [6, 8, 10]]), A1 = entero(rng, 10, 30, 5), A2 = entero(rng, 10, 30, 5), P = entero(rng, 20, 90, 10), c = a / L, s = -h / L;
  const k1 = (21000 * A1) / L, k2 = (21000 * A2) / a, K = [[k2 + k1 * c * c, k1 * c * s], [k1 * c * s, k1 * s * s]], det = K[0][0] * K[1][1] - K[0][1] ** 2, u = [(K[0][1] * P) / det, (-K[0][0] * P) / det];
  const N1 = k1 * (c * u[0] + s * u[1]), N2 = k2 * u[0], r = calcular({ g: 2, nudos: [[0, h], [0, 0], [a, 0]], barras: [{ i: 1, j: 3, EA: 21000 * A1 }, { i: 2, j: 3, EA: 21000 * A2 }], apoyos: { 1: [1, 1], 2: [1, 1] }, cargas: { 3: [0, -P] } });
  return { a, h, L, A1, A2, P, c, s, k1, k2, K, u, N1, N2, ok: Math.abs(N1 - (P * L) / h) < 1e-6 && Math.abs(N2 + (P * a) / h) < 1e-6 && Math.abs(r.u[4] - u[0]) < 1e-12 && Math.abs(r.u[5] - u[1]) < 1e-12 };
}
// B · Viga continua de dos vanos: empotrada en 1, apoyada en 2 y en 3, con un momento en 2
export function ejercicioViga(rng = Math.random) {
  const L1 = entero(rng, 3, 8), L2 = entero(rng, 3, 8), EI = entero(rng, 10000, 40000, 5000), M = entero(rng, 20, 120, 10);
  const K = [[4 * EI / L1 + 4 * EI / L2, 2 * EI / L2], [2 * EI / L2, 4 * EI / L2]], t2 = M / (4 * EI / L1 + 3 * EI / L2), t3 = -t2 / 2, M12 = (2 * EI / L1) * t2, M21 = 2 * M12, M23 = (4 * EI / L2) * t2 + (2 * EI / L2) * t3;
  const r = calcular({ nudos: [[0, 0], [L1, 0], [L1 + L2, 0]], barras: [{ i: 1, j: 2, EA: 1e6, EI }, { i: 2, j: 3, EA: 1e6, EI }], apoyos: { 1: [1, 1, 1], 2: [0, 1, 0], 3: [0, 1, 0] }, cargas: { 2: [0, 0, M] } });
  return { L1, L2, EI, M, K, t2, t3, M12, M21, M23, ok: Math.abs(M21 + M23 - M) < 1e-9 && Math.abs(r.u[5] - t2) < 1e-12 && Math.abs(r.u[8] - t3) < 1e-12 && Math.abs(r.R[2] - M12) < 1e-8 };
}
// C · Numeración desordenada de un pórtico de un vano y dos plantas
export function ejercicioBanda(rng = Math.random) {
  let p; do { p = [1, 2, 3, 4, 5, 6]; for (let i = 5; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } } while (diferencia(ESCALERA.map(([i, j]) => [p[i - 1], p[j - 1]])) < 3);
  const barras = ESCALERA.map(([i, j]) => [p[i - 1], p[j - 1]]), d = diferencia(barras), peor = barras.find(([i, j]) => Math.abs(i - j) === d);
  return { p, barras, d, peor, b: semiancho(barras), nulos: 36 - 6 - 2 * barras.length, ok: diferencia(ESCALERA) === 2 };
}
export const ESCALERA = [[1, 3], [2, 4], [3, 5], [4, 6], [3, 4], [5, 6]];   // 1-2 base, 3-4 primera planta, 5-6 segunda
export { flecha, matvec, matmul, fmt };
