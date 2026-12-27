// Motor de cálculo del tema 5: apoyos inclinados y elásticos, condensación, libertades, subestructuras y ligaduras.
// Unidades: kN y m.
import { rigida, matvec, matmul, traspuesta, ceros, resolver, fmt } from "./matrices.js";
import { ensamblar, elemento, resolverSimetrico, NUDOS5, BARRAS5, indices } from "./estructuras.js";
import { empotramiento } from "./cargas.js";

const sub = (K, f, c) => f.map((i) => c.map((j) => K[i][j]));
// Condensación estática: elimina los movimientos c y conserva los p
export function condensar(K, F, p, c) {
  const Kcc = sub(K, c, c), Kcp = sub(K, c, p), Fc = c.map((i) => F[i]);
  const X = traspuesta(p.map((_, j) => resolver(Kcc, Kcp.map((f) => f[j])))), y = resolver(Kcc, Fc);          // Kcc⁻¹·Kcp y Kcc⁻¹·Fc
  const Kpc = sub(K, p, c), Kp = sub(K, p, p).map((f, i) => f.map((x, j) => x - Kpc[i].reduce((s, k, q) => s + k * X[q][j], 0)));   // (5.9)
  const Fp = p.map((i, r) => F[i] - Kpc[r].reduce((s, k, q) => s + k * y[q], 0));                              // (5.10)
  return { K: Kp, F: Fp, recuperar: (up) => y.map((v, q) => v - X[q].reduce((s, x, j) => s + x * up[j], 0)) };  // (5.8)
}
// Libera movimientos (índices locales 0…5) de una barra: Kl y P* condensados, con ceros en lo liberado
export function liberar(Kl, Pe, lib) {
  if (!lib.length) return { K: Kl, Pe, completa: (d) => d };
  const p = [0, 1, 2, 3, 4, 5].filter((i) => !lib.includes(i)), r = condensar(Kl, Pe.map((x) => -x), p, lib), K = ceros(6), P = Array(6).fill(0);
  p.forEach((i, a) => { P[i] = -r.F[a]; p.forEach((j, b) => (K[i][j] = r.K[a][b])); });                        // (5.11)
  return { K, Pe: P, completa: (d) => { const uc = r.recuperar(p.map((i) => d[i])), v = [...d]; lib.forEach((i, k) => (v[i] = uc[k])); return v; } };
}
// Estructura plana general. barras: { i, j, EA, EI, lib, acc }; apoyos: { n: [1, 1, 1] } en los ejes del apoyo;
// giro: { n: ángulo del apoyo en rad }; muelles: { n: [kx, ky, kθ] }, también en los ejes del apoyo
export function calcularT({ nudos, barras, apoyos = {}, cargas = {}, giro = {}, muelles = {} }) {
  const n = 3 * nudos.length, K = ceros(n), F = Array(n).fill(0), E = barras.map((b) => {
    const e = elemento(nudos, { ...b, tipo: rigida }), Pe0 = empotramiento({ ...b, tipo: rigida, L: e.L }), l = liberar(e.Kl, Pe0, b.lib ?? []);
    const Kg = matmul(matmul(e.Lb, l.K), traspuesta(e.Lb)), Pg = matvec(e.Lb, l.Pe); e.gdl.forEach((f, r) => { F[f] -= Pg[r]; e.gdl.forEach((c, s) => (K[f][c] += Kg[r][s])); }); return { ...e, ...b, l }; });
  for (const [k, f] of Object.entries(cargas)) f.forEach((x, i) => (F[3 * (k - 1) + i] += x));
  const G = ceros(n); for (let i = 0; i < n; i++) G[i][i] = 1;                                                  // u = G·uⁿ (5.1)
  for (const [k, a] of Object.entries(giro)) { const i = 3 * (k - 1), c = Math.cos(a), s = Math.sin(a); G[i][i] = c; G[i][i + 1] = -s; G[i + 1][i] = s; G[i + 1][i + 1] = c; }
  const Gt = traspuesta(G), Ks = matmul(matmul(Gt, K), G), Fn = matvec(Gt, F), Kn = Ks.map((f) => [...f]);      // (5.3)
  for (const [k, m] of Object.entries(muelles)) m.forEach((x, i) => (Kn[3 * (k - 1) + i][3 * (k - 1) + i] += x));   // (5.5)
  const fijo = Array(n).fill(false); for (const [k, f] of Object.entries(apoyos)) f.forEach((x, i) => x && (fijo[3 * (k - 1) + i] = true));
  const l = [...Array(n).keys()].filter((i) => !fijo[i]), r = resolverSimetrico(sub(Kn, l, l), l.map((i) => Fn[i])); if (r.nulos) return { nulos: r.nulos, nulas: l.filter((i) => Kn[i].every((x) => Math.abs(x) < 1e-9)) };
  const un = Array(n).fill(0); l.forEach((i, k) => (un[i] = r.u[k]));
  const Rn = matvec(Ks, un).map((x, i) => (fijo[i] || muelles[Math.floor(i / 3) + 1]?.[i % 3] ? x - Fn[i] : 0)), u = matvec(G, un), R = matvec(G, Rn);
  const B = E.map((e) => { const d = matvec(traspuesta(e.Lb), e.gdl.map((i) => u[i])), dl = e.l.completa(d), Pl = matvec(e.l.K, d).map((x, i) => x + e.l.Pe[i]);
    return { ...e, acc: e.acc ?? [], dl, Pl, P: matvec(e.Lb, Pl), N: Pl[3], V: Pl[1], MI: -Pl[2], MJ: Pl[5] }; });
  return { nulos: 0, K, F, u, un, R, Rn, B };
}
// Ligaduras u = b + T·uII: sistema reducido y vuelta a u
export function ligar(K, F, T, b = Array(F.length).fill(0)) {
  const Tt = traspuesta(T), Kr = matmul(matmul(Tt, K), T), Kb = matvec(K, b), Fr = matvec(Tt, F.map((x, i) => x - Kb[i]));   // (5.15)
  const x = resolver(Kr, Fr), u = matvec(T, x).map((v, i) => v + b[i]), Ku = matvec(K, u); return { K: Kr, F: Fr, x, u, Q: Ku.map((v, i) => v - F[i]) };   // Q: fuerzas de ligadura
}

// ---------- Casos ----------
const EA0 = 1.68e6, EI0 = 12600;
export const pilarViga = ({ a = 30, H = 0, q = 20 } = {}) => ({                       // pilar 1-2 de 3 m y viga 2-3 de 5 m con rodillo inclinado en 3
  nudos: [[0, 0], [0, 3], [5, 3]], barras: [{ i: 1, j: 2, EA: EA0, EI: EI0 }, { i: 2, j: 3, EA: EA0, EI: EI0, acc: q ? [{ t: "q", qy: -q }] : [] }],
  apoyos: { 1: [1, 1, 1], 3: [0, 1, 0] }, giro: { 3: (a * Math.PI) / 180 }, cargas: H ? { 2: [H, 0, 0] } : {} });
export const portal = ({ k = Infinity, H = 30, h = 4, L = 6 } = {}) => ({               // pórtico simple con muelles de giro en las bases
  nudos: [[0, 0], [0, h], [L, h], [L, 0]], barras: [[1, 2], [2, 3], [3, 4]].map(([i, j]) => ({ i, j, EA: EA0, EI: EI0 })),
  apoyos: k === Infinity ? { 1: [1, 1, 1], 4: [1, 1, 1] } : { 1: [1, 1, 0], 4: [1, 1, 0] }, muelles: k === Infinity ? {} : { 1: [0, 0, k], 4: [0, 0, k] }, cargas: { 2: [H, 0, 0] } });
// Pórtico de cinco nudos con rótulas. rot: ["b2", "c5"…], barra y nudo
export const ROTULAS = ["a1", "b2", "b3", "c5", "c2", "d5", "d3", "e5", "e4"];
export function portico5r({ rot = [], cargas = { 2: [30, 0, 0], 3: [0, -60, 0] }, muelles = {}, qc = 0 } = {}) {
  const barras = BARRAS5.map(([i, j, n]) => ({ i, j, EA: EA0, EI: EI0, acc: n === "c" && qc ? [{ t: "q", qy: qc }] : [], lib: [[i, 2], [j, 5]].filter(([k]) => rot.includes(n + k)).map((x) => x[1]) }));
  return { nudos: NUDOS5, barras, apoyos: { 1: [1, 1, 1], 4: muelles[4] ? [1, 1, 0] : [1, 1, 1] }, cargas, muelles };
}
// Pórtico de cinco nudos en dos subestructuras: S1 (barras b y d, con el nudo 3 interior) y S2 (a, c y e)
export function subestructuras() {
  const e = portico5r(), K1 = ensamblar(e.nudos, [e.barras[1], e.barras[3]]).K, K2 = ensamblar(e.nudos, [e.barras[0], e.barras[2], e.barras[4]]).K, F = Array(15).fill(0); F[3] = 30; F[7] = -60;
  const com = [...indices(2, 3), ...indices(5, 3)], int = indices(3, 3), s1 = condensar(K1, F.map((x, i) => (int.includes(i) ? x : 0)), com, int), Kt = s1.K.map((f, i) => f.map((x, j) => x + K2[com[i]][com[j]]));
  const Ft = com.map((i, r) => (int.includes(i) ? 0 : F[i]) + s1.F[r]), uc = resolver(Kt, Ft); return { Ks: s1.K, Fs: s1.F, Kt, Ft, uc, u3: s1.recuperar(uc) };
}
// Pilares unidos por un forjado rígido en su plano. pilares: [{ h, EI, art }]
export function forjado(pilares, F) {
  const k = pilares.map((p) => ((p.art ? 3 : 12) * p.EI) / p.h ** 3), K = ceros(k.length), Fv = k.map((_, i) => (i ? 0 : F)); k.forEach((x, i) => (K[i][i] = x)); const r = ligar(K, Fv, k.map(() => [1]));
  return { k, kt: r.K[0][0], u: r.x[0], V: k.map((x) => x * r.x[0]), M: pilares.map((p, i) => (k[i] * r.x[0] * p.h) / (p.art ? 1 : 2)) };
}

// ---------- Ejercicios con datos aleatorios ----------
const entero = (rng, a, b, paso = 1) => a + paso * Math.floor(rng() * (Math.floor((b - a) / paso) + 1));
const elegir = (rng, l) => l[Math.floor(rng() * l.length)];
// A · Ménsula de dos barras con el nudo 3 sobre un plano inclinado (cp, sp)
export function mensulaInclinada({ a, h, L, A1, A2, P, cp, sp }) {
  const c = a / L, s = -h / L, k1 = (21000 * A1) / L, k2 = (21000 * A2) / a, K = [[k2 + k1 * c * c, k1 * c * s], [k1 * c * s, k1 * s * s]], n = [cp, sp], t = [-sp, cp];
  const Kn = matvec(K, n), kn = Kn[0] * n[0] + Kn[1] * n[1], Fn = -P * sp, un = Fn / kn, u = [cp * un, sp * un], Ku = matvec(K, u), R = t[0] * Ku[0] + t[1] * (Ku[1] + P), tg = n[0] * Ku[0] + n[1] * (Ku[1] + P);
  return { c, s, k1, k2, K, kn, Fn, un, u, R, N1: k1 * (c * u[0] + s * u[1]), N2: k2 * u[0], tg };
}
export function ejercicioInclinado(rng = Math.random) {
  const [a, h, L] = elegir(rng, [[4, 3, 5], [3, 4, 5], [8, 6, 10]]), d = { a, h, L, A1: entero(rng, 10, 30, 5), A2: entero(rng, 10, 30, 5), P: entero(rng, 20, 90, 10), ...elegir(rng, [{ cp: 0.8, sp: 0.6 }, { cp: 0.6, sp: 0.8 }]) }, r = mensulaInclinada(d);
  if (Math.abs(r.N1) < 0.05) return ejercicioInclinado(rng);   // barra 1 perpendicular al plano: caso poco útil
  // Equilibrio del nudo 3: axiles, carga y reacción
  return { ...d, ...r, ok: Math.abs(-r.N1 * r.c - r.N2 - r.R * d.sp) < 1e-9 && Math.abs(-r.N1 * r.s - d.P + r.R * d.cp) < 1e-9 && Math.abs(r.tg) < 1e-9 };
}
// B · Voladizo con un muelle en el extremo, condensando el giro
export function ejercicioMuelle(rng = Math.random) {
  const L = entero(rng, 2, 6), EI = entero(rng, 5000, 30000, 1000), P = entero(rng, 10, 80, 10), kb = (3 * EI) / L ** 3, k = Math.max(100, Math.round((kb * elegir(rng, [0.25, 0.5, 1, 2, 4])) / 100) * 100), v = -P / (kb + k), t = (1.5 * v) / L; if (v < -0.04) return ejercicioMuelle(rng); const Rm = -k * v, M = (P - Rm) * L;
  const r = calcularT({ nudos: [[0, 0], [L, 0]], barras: [{ i: 1, j: 2, EA: 1e6, EI }], apoyos: { 1: [1, 1, 1] }, muelles: { 2: [0, k, 0] }, cargas: { 2: [0, -P, 0] } });
  return { L, EI, P, k, kb, v, t, Rm, M, ok: Math.abs(r.u[4] - v) < 1e-10 && Math.abs(r.u[5] - t) < 1e-10 && Math.abs(r.R[2] - M) < 1e-6 };
}
// C · Reparto de una fuerza horizontal entre tres pilares unidos por un forjado rígido
export function ejercicioForjado(rng = Math.random) {
  const EI = entero(rng, 10000, 40000, 5000), p = [0, 1, 2].map(() => ({ h: entero(rng, 3, 6), EI, art: rng() < 0.4 })), F = entero(rng, 40, 200, 20), r = forjado(p, F); if (p.every((x) => x.h === p[0].h && x.art === p[0].art)) return ejercicioForjado(rng);
  return { EI, p, F, ...r, ok: Math.abs(r.V.reduce((a, b) => a + b, 0) - F) < 1e-9 };
}
export { matvec, matmul, resolver, fmt };
