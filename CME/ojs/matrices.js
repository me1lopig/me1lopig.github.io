// Motor de cálculo de Cálculo Matricial de Estructuras, tema 2: matrices elementales y cambio de ejes.
// Unidades coherentes. En el tema: kN y m. EA en kN; EI y GJ en kN·m².
import { matvec, matmul, resolver, fmt } from "./barras.js";

export const ceros = (n, m = n) => Array.from({ length: n }, () => Array(m).fill(0));
export const traspuesta = (M) => M[0].map((_, j) => M.map((f) => f[j]));
export const rad = (g) => (g * Math.PI) / 180;

// ---------- Matrices en ejes locales ----------
export function biarticulada(EA, L, gdl = 2) {                         // (2.3); gdl = 3 en el espacio
  const K = ceros(2 * gdl), k = EA / L; K[0][0] = K[gdl][gdl] = k; K[0][gdl] = K[gdl][0] = -k; return K;
}
// Barra de un pórtico plano. fi: parámetro de cortante 12EI/(G·Ac·L²)
export function rigida(EA, EI, L, fi = 0) {                            // (2.9) y (2.16)
  const n = EA / L, a = (12 * EI) / (L ** 3 * (1 + fi)), b = (6 * EI) / (L * L * (1 + fi)), c = ((4 + fi) * EI) / (L * (1 + fi)), d = ((2 - fi) * EI) / (L * (1 + fi));
  return [[n, 0, 0, -n, 0, 0], [0, a, b, 0, -a, b], [0, b, c, 0, -b, d], [-n, 0, 0, n, 0, 0], [0, -a, -b, 0, a, -b], [0, b, d, 0, -b, c]];
}
export function articuladaRigida(EA, EI, L) {                          // (2.11): articulación en I
  const n = EA / L, a = (3 * EI) / L ** 3, b = (3 * EI) / L ** 2, c = (3 * EI) / L;
  return [[n, 0, 0, -n, 0, 0], [0, a, 0, 0, -a, b], [0, 0, 0, 0, 0, 0], [-n, 0, 0, n, 0, 0], [0, -a, 0, 0, a, -b], [0, b, 0, 0, -b, c]];
}
export function rigidaArticulada(EA, EI, L) {                          // (2.12): articulación en J
  const n = EA / L, a = (3 * EI) / L ** 3, b = (3 * EI) / L ** 2, c = (3 * EI) / L;
  return [[n, 0, 0, -n, 0, 0], [0, a, b, 0, -a, 0], [0, b, c, 0, -b, 0], [-n, 0, 0, n, 0, 0], [0, -a, -b, 0, a, 0], [0, 0, 0, 0, 0, 0]];
}
// Emparrillado, en el orden mx, my, Pz
export function emparrillado(GJ, EI, L) {                              // (2.13)
  const t = GJ / L, a = (12 * EI) / L ** 3, b = (6 * EI) / L ** 2, c = (4 * EI) / L, d = (2 * EI) / L;
  return [[t, 0, 0, -t, 0, 0], [0, c, -b, 0, d, b], [0, -b, a, 0, -b, -a], [-t, 0, 0, t, 0, 0], [0, d, -b, 0, c, b], [0, b, -a, 0, b, a]];
}
// Barra espacial, en el orden Px, Py, Pz, mx, my, mz
export function espacial(EA, GJ, EIy, EIz, L) {                        // (2.14)
  const K = ceros(12), pon = (i, j, v) => { K[i][j] = v; K[j][i] = v; };
  for (const [i, k] of [[0, EA / L], [3, GJ / L]]) { K[i][i] = K[i + 6][i + 6] = k; pon(i, i + 6, -k); }
  for (const [v, g, EI, s] of [[1, 5, EIz, 1], [2, 4, EIy, -1]]) {
    const a = (12 * EI) / L ** 3, b = (s * 6 * EI) / L ** 2, c = (4 * EI) / L, d = (2 * EI) / L;
    K[v][v] = K[v + 6][v + 6] = a; pon(v, v + 6, -a); K[g][g] = K[g + 6][g + 6] = c; pon(g, g + 6, d);
    pon(v, g, b); pon(v, g + 6, b); pon(v + 6, g, -b); pon(v + 6, g + 6, -b);
  }
  return K;
}
export const phiRectangular = (hL, nu = 0.2) => 12 * (1 / 12) * hL * hL * 2 * (1 + nu) * 1.2;   // 12EI/(G·Ac·L²), Ac = A/1,2

// ---------- Cambio de ejes: δ = L δ′, P = L P′, K = L K′ Lᵀ ----------
export const giro2 = (a) => [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]];
export const giro3 = (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
export function bloques(LD, n = 2) { const m = LD.length, M = ceros(m * n); for (let b = 0; b < n; b++) LD.forEach((f, i) => f.forEach((x, j) => (M[b * m + i][b * m + j] = x))); return M; }
export const aGlobales = (K, Lb) => matmul(matmul(Lb, K), traspuesta(Lb));
// Cosenos directores de una barra espacial; por columnas, los ejes locales. Eje y′ en el plano vertical de la barra (Y global vertical)
export function giroEspacial(d) {
  const L = Math.hypot(...d), x = d.map((c) => c / L), h = Math.hypot(x[0], x[2]);
  const z = h < 1e-9 ? [0, 0, 1] : [-x[2] / h, 0, x[0] / h], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return [0, 1, 2].map((i) => [x[i], y[i], z[i]]);
}

// ---------- Barra plana entre dos puntos ----------
export const TIPOS = { "Rígida en los dos extremos": rigida, "Articulada en I": articuladaRigida, "Articulada en J": rigidaArticulada };
export function barraPlana({ EA, EI, L, a, tipo = rigida }, delta) {
  const Kl = tipo(EA, EI, L), Lb = bloques(giro3(a)), K = aGlobales(Kl, Lb), dl = matvec(traspuesta(Lb), delta), Pl = matvec(Kl, dl), P = matvec(Lb, Pl);
  return { Kl, Lb, K, dl, Pl, P, N: Pl[3], V: Pl[1], MI: -Pl[2], MJ: Pl[5] };   // esfuerzos: tracción +, flector + si tracciona abajo
}
// Deformada transversal en ejes locales, con s = x/L. Si un extremo está articulado, su giro sale de anular el momento
export function giros(dl, L, tipo) {
  const c = (dl[4] - dl[1]) / L; let [ti, tj] = [dl[2], dl[5]];
  if (tipo === articuladaRigida) ti = 1.5 * c - tj / 2;
  if (tipo === rigidaArticulada) tj = 1.5 * c - ti / 2;
  return [ti, tj];
}
export const flecha = (dl, L, tipo, s) => { const [ti, tj] = giros(dl, L, tipo); return dl[1] * (1 - 3 * s * s + 2 * s ** 3) + ti * L * (s - 2 * s * s + s ** 3) + dl[4] * (3 * s * s - 2 * s ** 3) + tj * L * (s ** 3 - s * s); };

// ---------- Ejercicios con datos aleatorios ----------
const entero = (rng, a, b, paso = 1) => a + paso * Math.floor(rng() * (Math.floor((b - a) / paso) + 1));
const elegir = (rng, l) => l[Math.floor(rng() * l.length)];
const PIT = [[4, 3, 5], [3, 4, 5], [-4, 3, 5], [-3, 4, 5], [4, -3, 5], [3, -4, 5]];   // (Δx, Δy, L) con cosenos exactos

// A · Matriz global de una barra biarticulada y su axil
export function ejercicioCelosia(rng = Math.random) {
  const [dx, dy, L] = elegir(rng, PIT), A = entero(rng, 10, 40, 5), EA = 21000 * A, xi = entero(rng, 0, 5), yi = entero(rng, 3, 6);   // A en cm²
  const u = entero(rng, -3, 3) || 2, v = entero(rng, -3, 3) || -1, c = dx / L, s = dy / L, k = EA / L, dL = c * u + s * v, N = (k * dL) / 1000;   // mm, kN
  const K = aGlobales(biarticulada(EA, L), bloques(giro2(Math.atan2(dy, dx)))), F = matvec(K, [0, 0, u / 1000, v / 1000]);
  return { dx, dy, L, A, EA, xi, yi, xj: xi + dx, yj: yi + dy, u, v, c, s, k, dL, N, F, ok: Math.abs(F[2] - N * c) < 1e-8 && Math.abs(F[3] - N * s) < 1e-8 };
}
// B · Pilar vertical de un pórtico con su cabeza desplazada y girada
export function ejercicioPilar(rng = Math.random) {
  const L = entero(rng, 3, 6), EI = entero(rng, 5000, 30000, 1000), u = entero(rng, 2, 12), t = entero(rng, -3, 3) || 1;   // mm, mrad
  const p = [12 * EI / L ** 3, 6 * EI / L ** 2, 4 * EI / L, 2 * EI / L], [a, b, c, d] = p, um = u / 1000, tm = t / 1000;
  const FJ = a * um + b * tm, MJ = b * um + c * tm, MI = b * um + d * tm;
  const r = barraPlana({ EA: 1e6, EI, L, a: Math.PI / 2 }, [0, 0, 0, um, 0, tm]);
  return { L, EI, u, t, p, FJ, MJ, MI, ok: Math.abs(r.P[3] - FJ) < 1e-8 && Math.abs(r.P[5] - MJ) < 1e-8 && Math.abs(r.P[2] - MI) < 1e-8 && Math.abs(FJ * L - MI - MJ) < 1e-8 };
}
// C · Giro impuesto en una viga: extremo opuesto empotrado o articulado
export function ejercicioGiro(rng = Math.random) {
  const L = entero(rng, 3, 8), EI = entero(rng, 6000, 40000, 2000), M = entero(rng, 20, 120, 10), t1 = (M * L) / (4 * EI), t2 = (M * L) / (3 * EI);
  const e = matvec(rigida(1, EI, L), [0, 0, 0, 0, 0, t1]), a = matvec(articuladaRigida(1, EI, L), [0, 0, 0, 0, 0, t2]);
  return { L, EI, M, t1, t2, MI: e[2], V1: e[1], V2: a[1], ok: Math.abs(e[5] - M) < 1e-9 && Math.abs(a[5] - M) < 1e-9 && Math.abs(a[2]) < 1e-12 };
}
export { matvec, matmul, resolver, fmt };
