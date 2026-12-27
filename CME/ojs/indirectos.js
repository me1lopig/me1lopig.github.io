// Motor de cálculo del tema 6: métodos indirectos de la rigidez y de la flexibilidad.
// Unidades: kN y m. Coordenadas elementales de flexión: momentos en los extremos, antihorarios, y giros respecto a la cuerda.
import { matvec, matmul, traspuesta, ceros, resolver, fmt } from "./matrices.js";
import { geometria, NUDOS5, BARRAS5 } from "./estructuras.js";

const sub = (K, f, c) => f.map((i) => c.map((j) => K[i][j])), suma = (...v) => v[0].map((_, i) => v.reduce((s, x) => s + x[i], 0));
export const inversa = (M) => traspuesta(M.map((_, j) => resolver(M, M.map((_, i) => +(i === j)))));
export const diagonal = (B) => { const n = B.reduce((s, b) => s + b.length, 0), M = ceros(n); let p = 0; for (const b of B) { b.forEach((f, i) => f.forEach((x, j) => (M[p + i][p + j] = x))); p += b.length; } return M; };
// ---------- Matrices elementales ----------
export const kGiros = (EI, L) => [[(4 * EI) / L, (2 * EI) / L], [(2 * EI) / L, (4 * EI) / L]];                 // (6.4)
export const aGiros = (EI, L) => [[L / (3 * EI), -L / (6 * EI)], [-L / (6 * EI), L / (3 * EI)]];
export const kVoladizo = (EI, L) => [[(12 * EI) / L ** 3, (-6 * EI) / L ** 2], [(-6 * EI) / L ** 2, (4 * EI) / L]];   // (6.5)
export const aVoladizo = (EI, L) => [[L ** 3 / (3 * EI), L ** 2 / (2 * EI)], [L ** 2 / (2 * EI), L / EI]];

// ---------- Pilar y viga sin alargamientos ----------
// Generales: u₂ (→), θ₂, v₃ (↑), θ₃. Elementales: pilar en 1 y en 2, viga en 2 y en 3
export const cinematica = (h, L) => [[1 / h, 0, 0, 0], [1 / h, 1, 0, 0], [0, 1, -1 / L, 0], [0, 0, -1 / L, 1]];      // (6.7)
export const estatica = (h, L) => [[h, -1, -L, -1], [0, 1, L, 1], [0, 0, -L, -1], [0, 0, 0, 1]];                     // (6.9)
// Acciones: F en las coordenadas generales, q en la viga (hacia abajo) y s, descenso del rodillo en 3
function datos({ h = 3, L = 4, EI = 12600, r = 1, H = 0, q = 0 }) {      // r: inercia de la viga respecto a la del pilar
  const EIv = EI * r, g = (q * L ** 3) / (24 * EIv);
  return { h, L, al: cinematica(h, L), b: estatica(h, L), KD: diagonal([kGiros(EI, h), kGiros(EIv, L)]), AD: diagonal([aGiros(EI, h), aGiros(EIv, L)]),
    dE: [0, 0, -g, g], PE: [0, 0, (q * L * L) / 12, (-q * L * L) / 12], F: [H, 0, (-q * L) / 2, 0] };      // F incluye las reacciones, cambiadas de signo, de la viga biapoyada
}
export function rigidezIndirecta(o = {}) {
  const d = datos(o), at = traspuesta(d.al), K = matmul(matmul(at, d.KD), d.al), Fe = suma(d.F, matvec(at, d.PE).map((x) => -x)), us = -(o.s ?? 0), l = [0, 1, 3];   // (6.13) y (6.16)
  const x = resolver(sub(K, l, l), l.map((i) => Fe[i] - K[i][2] * us)), u = [x[0], x[1], us, x[2]], de = matvec(d.al, u), P = suma(matvec(d.KD, de), d.PE);          // (6.14) y (6.15)
  return { ...d, K, Fe, u, de, P, R: matvec(K, u)[2] - Fe[2] };
}
export const HIPER = ["Reacción del rodillo", "Momento en la base", "Momento en la esquina"];
export function flexibilidadIndirecta(o = {}, modo = HIPER[0]) {
  const d = datos(o), bR = d.b.map((f) => f[2]), P0 = matvec(d.b, d.F), k = HIPER.indexOf(modo), s = o.s ?? 0;
  const R0 = k ? -P0[k - 1] / bR[k - 1] : 0, r = k ? 1 / bR[k - 1] : 1, p0 = P0.map((x, i) => x + R0 * bR[i]), bH = bR.map((x) => x * r);      // r: reacción del rodillo con X = 1
  const AbH = matvec(d.AD, bH), dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0), aHH = dot(bH, AbH), uH0 = dot(AbH, p0) + dot(bH, d.dE), X = -(uH0 + r * s) / aHH;     // (6.22)
  const P = p0.map((x, i) => x + X * bH[i]), de = suma(matvec(d.AD, P), d.dE);
  return { ...d, bH, P0: p0, aHH, uH0, X, P, de, R: R0 + r * X, u: matvec(traspuesta(d.b), de) };      // u = bᵀδ
}

// ---------- Pórtico de cinco nudos ----------
// Fila de α de cada barra: alargamiento y giros de los extremos respecto a la cuerda
export function cinematicaBarra(nudos, b) {
  const { L, a } = geometria(nudos, b), c = Math.cos(a), s = Math.sin(a);
  return { L, B: [[-c, -s, 0, c, s, 0], [-s / L, c / L, 1, s / L, -c / L, 0], [-s / L, c / L, 0, s / L, -c / L, 1]] };
}
export function cinco({ EA = 1.68e6, EI = 12600, F2 = 30, F3 = -60 } = {}) {
  const nudos = [...NUDOS5, NUDOS5[2]], al = (con) => { const M = ceros(15, 18), k = [], a = []; con.forEach(([i, j], e) => { const { L, B } = cinematicaBarra(nudos, { i, j }); [i, j].forEach((n, p) => B.forEach((f, r) => [0, 1, 2].forEach((c) => (M[3 * e + r][3 * (n - 1) + c] += f[3 * p + c])))); k.push([[EA / L]], kGiros(EI, L)); a.push([[L / EA]], aGiros(EI, L)); }); return { M, KD: diagonal(k), AD: diagonal(a) }; };
  // Rigidez: 9 movimientos libres
  const c = al(BARRAS5), l = [3, 4, 5, 6, 7, 8, 12, 13, 14], a9 = sub(c.M, [...Array(15).keys()], l), K = matmul(matmul(traspuesta(a9), c.KD), a9), F9 = l.map((i) => (i === 3 ? F2 : i === 7 ? F3 : 0)), u = resolver(K, F9), Pr = matvec(c.KD, matvec(a9, u));
  // Flexibilidad: apoyo 4 suprimido y barra b cortada junto al nudo 3 (nudo 6). La estructura base es un árbol: α cuadrada y b = α⁻ᵀ
  const t = al(BARRAS5.map(([i, j, n]) => (n === "b" ? [i, 6] : [i, j]))), m = [...Array(18).keys()].slice(3), a15 = sub(t.M, [...Array(15).keys()], m), b = inversa(traspuesta(a15));
  const col = (v) => matvec(b, m.map((i) => v[i] ?? 0)), b0 = traspuesta([col({ 3: 1 }), col({ 7: 1 })]), bH = traspuesta([9, 10, 11].map((i) => col({ [i]: 1 })).concat([15, 16, 17].map((i) => col({ [i]: 1, [i - 9]: -1 }))));
  const bt = traspuesta(bH), AHH = matmul(matmul(bt, t.AD), bH), AH0 = matmul(matmul(bt, t.AD), b0), X = resolver(AHH, matvec(AH0, [F2, F3]).map((x) => -x)), P = suma(matvec(b0, [F2, F3]), matvec(bH, X));
  return { K, u, Pr, b0, bH, AHH, X, P, u0: matvec(matmul(traspuesta(b0), t.AD), P) };
}

// ---------- Viga continua de n vanos iguales: dos elecciones de hiperestáticas (L = EI = 1) ----------
export function autovalores(M) {                                       // Jacobi, matriz simétrica
  const A = M.map((f) => [...f]), n = A.length;
  for (let v = 0; v < 60; v++) { let o = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { o += A[p][q] ** 2; if (Math.abs(A[p][q]) < 1e-300) continue; const z = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (z >= 0 ? 1 : -1) / (Math.abs(z) + Math.hypot(z, 1)), c = 1 / Math.hypot(t, 1), s = t * c;
    for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - s * y; A[k][q] = s * x + c * y; } for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - s * y; A[q][k] = s * x + c * y; } } if (o < 1e-26) break; }
  return A.map((f, i) => f[i]).sort((a, b) => a - b);
}
export function vigaContinua(n, modo, cifras = 0) {
  const m = n - 1, red = (x) => (cifras && x ? +x.toPrecision(cifras) : x), giros = modo === "Momentos en los apoyos", M = ceros(m), f = [];
  for (let i = 1; i <= m; i++) { for (let j = 1; j <= m; j++) { const x = Math.min(i, j), b = n - Math.max(i, j); M[i - 1][j - 1] = red(giros ? (i === j ? 2 / 3 : Math.abs(i - j) === 1 ? 1 / 6 : 0) : (b * x * (n * n - b * b - x * x)) / (6 * n)); } f.push(red(giros ? -1 / 12 : (i * (n ** 3 - 2 * n * i * i + i ** 3)) / 24)); }
  const X = resolver(M, f), R = X ? n / 2 - X.reduce((s, r, i) => s + (r * (n - i - 1)) / n, 0) : NaN, w = autovalores(M); return { M, X, M1: !X ? NaN : giros ? X[0] : R - 0.5, cond: w.at(-1) / w[0] };
}

// ---------- Ejercicios con datos aleatorios ----------
const entero = (rng, a, b, paso = 1) => a + paso * Math.floor(rng() * (Math.floor((b - a) / paso) + 1)), cerca = (a, b, t = 1e-8) => Math.abs(a - b) <= t * Math.max(1, Math.abs(a), Math.abs(b));
// A · Matriz estática del voladizo quebrado y momentos en los extremos
export function ejercicioEstatica(rng = Math.random) {
  const h = entero(rng, 2, 6), L = entero(rng, 2, 6), H = entero(rng, 10, 60, 5), V = entero(rng, 10, 60, 5), b = estatica(h, L), P = matvec(b, [H, 0, -V, 0]), F = matvec(traspuesta(cinematica(h, L)), P);
  return { h, L, H, V, b, P, ok: cerca(F[0], H) && cerca(F[1], 0) && cerca(F[2], -V) && cerca(F[3], 0) };
}
// B · Pilar y viga con rodillo por el método indirecto de la rigidez
export function ejercicioRigidez(rng = Math.random) {
  const h = entero(rng, 3, 6), L = entero(rng, 3, 8), EI = entero(rng, 10000, 40000, 5000), H = entero(rng, 10, 60, 5), r = rigidezIndirecta({ h, L, EI, H }), ks = 4 / h + 3 / L, kk = 12 / h ** 3 - 36 / h ** 4 / ks, u = H / EI / kk, t = (-6 / h ** 2 / ks) * u;
  return { h, L, EI, H, ks, kk, u, t, t3: -t / 2, P: r.P, R: r.R, ok: cerca(u, r.u[0]) && cerca(t, r.u[1]) && cerca(r.P[3], 0, 1e-6) && cerca(r.P[0] + r.P[1], H * h) && cerca(flexibilidadIndirecta({ h, L, EI, H }).R, r.R) };
}
// C · La misma estructura con carga en la viga y descenso del rodillo, por el de la flexibilidad
export function ejercicioFlexibilidad(rng = Math.random) {
  const h = entero(rng, 3, 6), L = entero(rng, 3, 8), EI = entero(rng, 10000, 40000, 5000), q = entero(rng, 10, 40, 5), s = entero(rng, 0, 10, 5) / 1000, a = (L * L * (h + L / 3)) / EI, d = (q * L ** 4) / (24 * EI), X = (q * L) / 2 - (d + s) / a, r = rigidezIndirecta({ h, L, EI, q, s });
  return { h, L, EI, q, s, a, d, X, M2: ((q * L) / 2) * L - X * L, ok: cerca(X, r.R) && cerca((q * L * L) / 2 - X * L, r.P[2]) };
}
export { matvec, matmul, traspuesta, fmt };
