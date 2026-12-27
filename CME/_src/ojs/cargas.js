// Motor de cálculo del tema 4: cargas en las barras, movimientos de los apoyos y temperatura.
// Unidades: kN, m y °C. acc: acciones de una barra, en sus ejes locales
//   { t: "q", qx, qy }      carga repartida uniforme (kN/m)
//   { t: "P", Px, Py, x }   carga puntual a la distancia x del extremo I (kN)
//   { t: "T", Tm, Tg }      temperatura media (°C) y gradiente (Ts − Ti)/h (°C/m), con la cara superior en +y′
import { rigida, articuladaRigida, rigidaArticulada, giro3, bloques, aGlobales, traspuesta, ceros, matvec, fmt } from "./matrices.js";
import { geometria, indices, ensamblar, resolverSimetrico, TIPOS_APOYO, NUDOS5, BARRAS5 } from "./estructuras.js";

export const ALFA = 1.2e-5;                                                                      // acero, 1/°C
// Fuerzas de empotramiento P′* de una barra, en ejes locales
export function empotramiento({ EA, EI, L, tipo = rigida, acc = [] }) {
  const P = Array(6).fill(0), s = (v) => v.forEach((x, i) => (P[i] += x));
  for (const a of acc) {
    if (a.t === "q") { const { qx = 0, qy = 0 } = a; s([-qx * L / 2, -qy * L / 2, -qy * L * L / 12, -qx * L / 2, -qy * L / 2, qy * L * L / 12]); }                        // (4.1)
    if (a.t === "P") { const { Px = 0, Py = 0, x } = a, b = L - x; s([-Px * b / L, -Py * b * b * (3 * x + b) / L ** 3, -Py * x * b * b / L ** 2, -Px * x / L, -Py * x * x * (x + 3 * b) / L ** 3, Py * x * x * b / L ** 2]); }   // (4.2)
    if (a.t === "T") { const { Tm = 0, Tg = 0 } = a; s([EA * ALFA * Tm, 0, -EI * ALFA * Tg, -EA * ALFA * Tm, 0, EI * ALFA * Tg]); }                                     // (4.8)
  }
  const r = tipo === articuladaRigida ? 2 : tipo === rigidaArticulada ? 5 : -1; if (r < 0) return P;
  const K = rigida(EA, EI, L); return P.map((x, i) => (i === r ? 0 : x - (K[i][r] / K[r][r]) * P[r]));                                                                  // (4.3)
}
// asientos: { nudo: [Δx, Δy, θ] } en movimientos impedidos (m, rad)
export function calcularCargas({ nudos, barras, apoyos = {}, cargas = {}, asientos = {} }) {
  const n = 3 * nudos.length, { K, E } = ensamblar(nudos, barras), F = Array(n).fill(0), fijo = Array(n).fill(false), u = Array(n).fill(0);
  for (const [k, f] of Object.entries(cargas)) f.forEach((x, i) => (F[3 * (k - 1) + i] += x));
  for (const [k, f] of Object.entries(apoyos)) f.forEach((x, i) => { if (x) { fijo[3 * (k - 1) + i] = true; u[3 * (k - 1) + i] = asientos[k]?.[i] ?? 0; } });
  const Pe = E.map((e, k) => empotramiento({ ...barras[k], L: e.L })), Feq = Array(n).fill(0);
  E.forEach((e, k) => matvec(e.Lb, Pe[k]).forEach((x, i) => (Feq[e.gdl[i]] -= x)));                        // (4.10)
  const T = F.map((x, i) => x + Feq[i]), l = [...Array(n).keys()].filter((i) => !fijo[i]), Ks = matvec(K, u);
  const r = resolverSimetrico(l.map((i) => l.map((j) => K[i][j])), l.map((i) => T[i] - Ks[i])); if (r.nulos) return { nulos: r.nulos };   // (4.5)
  l.forEach((i, k) => (u[i] = r.u[k])); const Ku = matvec(K, u), R = Ku.map((x, i) => (fijo[i] ? x - T[i] : 0));                           // (4.12)
  const B = E.map((e, k) => { const b = barras[k], dl = matvec(traspuesta(e.Lb), e.gdl.map((i) => u[i])), Pl = matvec(e.Kl, dl).map((x, i) => x + Pe[k][i]);              // (4.13)
    return { ...e, ...b, tipo: b.tipo ?? rigida, dl, Pe: Pe[k], Pl, P: matvec(e.Lb, Pl), N: Pl[3], V: Pl[1], MI: -Pl[2], MJ: Pl[5] }; });
  return { nulos: 0, K, F, Feq, u, R, B, l };
}
// Esfuerzos y movimientos a lo largo de la barra, con M″ = q y EI·v″ = M − EI·α·Tg (4.14)
export function leyes(b, n = 60) {
  const { L, EA, EI, acc = [], Pl, dl } = b, cortes = acc.filter((a) => a.t === "P").map((a) => a.x), x = [...new Set([...Array.from({ length: n + 1 }, (_, i) => (L * i) / n), ...cortes])].sort((p, q) => p - q);
  const q = acc.filter((a) => a.t === "q").reduce((s, a) => [s[0] + (a.qx ?? 0), s[1] + (a.qy ?? 0)], [0, 0]), T = acc.filter((a) => a.t === "T").reduce((s, a) => [s[0] + (a.Tm ?? 0), s[1] + (a.Tg ?? 0)], [0, 0]), Q = acc.filter((a) => a.t === "P");
  const N = (s, d = 1) => -Pl[0] - q[0] * s - Q.reduce((t, a) => t + (s > a.x || (d && s === a.x) ? a.Px ?? 0 : 0), 0), V = (s, d = 1) => Pl[1] + q[1] * s + Q.reduce((t, a) => t + (s > a.x || (d && s === a.x) ? a.Py ?? 0 : 0), 0);
  const M = (s) => -Pl[2] + Pl[1] * s + (q[1] * s * s) / 2 + Q.reduce((t, a) => t + (s > a.x ? (a.Py ?? 0) * (s - a.x) : 0), 0);
  // Integrales exactas por tramos (Simpson: M es, como mucho, parabólica)
  const c = (s) => M(s) / EI - ALFA * T[1], e = (s) => N(s, 0) / EA + ALFA * T[0], g = [0], w = [0], u = [dl[0]];
  for (let i = 1; i < x.length; i++) { const h = x[i] - x[i - 1], m = (x[i] + x[i - 1]) / 2, [a, k, z] = [c(x[i - 1]), c(m), c(x[i])]; g.push(g[i - 1] + (h * (a + 4 * k + z)) / 6); w.push(w[i - 1] + h * g[i - 1] + (h * h * (a + 2 * k)) / 6); u.push(u[i - 1] + h * e(m)); }
  const f = (dl[4] - dl[1] - w.at(-1)) / L; return x.map((s, i) => ({ x: s, N: N(s), V: V(s), Vi: V(s, 0), Ni: N(s, 0), M: M(s), u: u[i], v: dl[1] + f * s + w[i] }));
}
// Flector máximo (en valor absoluto) dentro de la barra
export const extremo = (l, k = "M") => l.reduce((m, p) => (Math.abs(p[k]) > Math.abs(m[k]) ? p : m));

// ---------- Casos de los interactivos y del ejemplo ----------
// Viga de dos vanos del ejemplo corto: empotrada en 1, rodillo en 2 y articulada en 3. q hacia abajo en el primer vano
export const viga2 = ({ L1 = 6, L2 = 4, q = 20, q2 = 0, EI = 12600, s = 0 } = {}) => ({
  nudos: [[0, 0], [L1, 0], [L1 + L2, 0]], barras: [{ i: 1, j: 2, EA: 1.68e6, EI, acc: [{ t: "q", qy: -q }] }, { i: 2, j: 3, EA: 1.68e6, EI, tipo: rigidaArticulada, acc: [{ t: "q", qy: -q2 }] }],
  apoyos: { 1: [1, 1, 1], 2: [0, 1, 0], 3: [1, 1, 1] }, asientos: { 2: [0, -s, 0] } });
// Pórtico de cinco nudos. qc: carga vertical en la viga c, hacia abajo; H: fuerza en 2; dx, dy: movimiento del apoyo 4 (mm, dy hacia abajo);
// Tb: calentamiento uniforme de la barra b; dT: temperatura de arriba menos la de abajo en la viga c; h: su canto
export function portico5q({ A = 80, I = 6000, h = 0.2, qc = 0, H = 0, dx = 0, dy = 0, Tb = 0, dT = 0, ap4 = "Empotrado" } = {}) {
  const barras = BARRAS5.map(([i, j]) => ({ i, j, EA: 21000 * A, EI: 2.1 * I, acc: [] }));
  if (Tb) barras[1].acc.push({ t: "T", Tm: Tb }); if (qc) barras[2].acc.push({ t: "q", qy: qc });          // la barra c va de 5 a 2: su eje y′ apunta hacia abajo
  if (dT) barras[2].acc.push({ t: "T", Tg: -dT / h });
  return { nudos: NUDOS5, barras, apoyos: { 1: [1, 1, 1], 4: TIPOS_APOYO[ap4] }, cargas: H ? { 2: [H, 0, 0] } : {}, asientos: { 4: [dx / 1000, -dy / 1000, 0] } };
}

// ---------- Ejercicios con datos aleatorios ----------
const entero = (rng, a, b, paso = 1) => a + paso * Math.floor(rng() * (Math.floor((b - a) / paso) + 1));
const elegir = (rng, l) => l[Math.floor(rng() * l.length)];
// A · Viga de dos vanos con carga repartida en el primero
export function ejercicioRepartida(rng = Math.random) {
  const L1 = entero(rng, 4, 8), L2 = entero(rng, 3, 7), q = entero(rng, 10, 40, 5), EI = entero(rng, 10000, 40000, 5000), M0 = (q * L1 * L1) / 12, k = (4 * EI) / L1 + (3 * EI) / L2, t = M0 / k;
  const P1 = M0 + ((2 * EI) / L1) * t, P2 = -M0 + ((4 * EI) / L1) * t, P3 = ((3 * EI) / L2) * t, r = calcularCargas(viga2({ L1, L2, q, EI }));
  return { L1, L2, q, EI, M0, k, t, P1, P2, P3, ok: Math.abs(P2 + P3) < 1e-9 && Math.abs(r.u[5] - t) < 1e-10 && Math.abs(r.B[0].Pl[2] - P1) < 1e-6 && Math.abs(r.B[0].Pl[5] - P2) < 1e-6 };
}
// B · Asiento del apoyo intermedio de la misma viga, sin cargas
export function ejercicioAsiento(rng = Math.random) {
  const L1 = entero(rng, 4, 8), L2 = elegir(rng, [3, 4, 5, 6, 7].filter((x) => x !== L1)), s = entero(rng, 5, 25, 5), EI = entero(rng, 10000, 40000, 5000), a = ((6 * EI) / L1 ** 2) * (s / 1000), b = ((3 * EI) / L2 ** 2) * (s / 1000), k = (4 * EI) / L1 + (3 * EI) / L2, t = (b - a) / k;
  // Con v2 = −s: la barra 1-2 da M2 = +6EI/L1²·s y la 2-3, M2 = −3EI/L2²·s
  const P1 = a + ((2 * EI) / L1) * t, P2 = a + ((4 * EI) / L1) * t, P3 = -b + ((3 * EI) / L2) * t, r = calcularCargas(viga2({ L1, L2, q: 0, EI, s: s / 1000 }));
  return { L1, L2, s, EI, a, b, k, t, P1, P2, P3, ok: Math.abs(P2 + P3) < 1e-9 && Math.abs(r.u[5] - t) < 1e-10 && Math.abs(r.B[0].Pl[2] - P1) < 1e-6 && Math.abs(r.B[1].Pl[2] - P3) < 1e-6 };
}
// C · Barra biempotrada con temperaturas distintas en sus dos caras. h en cm, A en cm², I en cm⁴
export const PERFILES = [["IPE 200", 20, 28.5, 1943], ["IPE 300", 30, 53.8, 8356], ["IPE 400", 40, 84.5, 23130]];
export function termica({ h, A, I, Ts, Ti, L = 1, tipo = rigida, libre = false }) {
  const Tm = (Ts + Ti) / 2, Tg = (Ts - Ti) / (h / 100), EA = 21000 * A, EI = 2.1 * I, P = libre ? Array(6).fill(0) : empotramiento({ EA, EI, L, tipo, acc: [{ t: "T", Tm, Tg }] });
  const N = P[3] + 0, MI = -P[2] + 0, MJ = P[5] + 0, sig = (M, y) => (N / (A * 1e-4) - (M * y) / (I * 1e-8)) / 1000, y = h / 200;    // MPa; M positivo tracciona abajo
  return { Tm, Tg, EA, EI, P, N, MI, MJ, ss: sig(MI, y), si: sig(MI, -y), dL: ALFA * Tm * L, k: ALFA * Tg };
}
export function ejercicioTermica(rng = Math.random) {
  const [n, h, A, I] = elegir(rng, PERFILES), Ti = entero(rng, 0, 20, 5), Ts = Ti + entero(rng, 10, 40, 5), r = termica({ h, A, I, Ts, Ti });
  return { n, h, A, I, Ts, Ti, ...r, ok: Math.abs(r.ss + 210000 * ALFA * Ts) < 1e-6 && Math.abs(r.si + 210000 * ALFA * Ti) < 1e-6 };
}
export { rigida, articuladaRigida, rigidaArticulada, matvec, fmt };
