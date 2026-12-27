// Motor de cálculo del tema 7: el programa de los apuntes, en JavaScript, y la calculadora.
// Unidades: kN, m, rad y °C. Las tablas son las del programa, con los nudos y las barras numerados desde 1.
import { matvec, matmul, traspuesta, ceros, rigida, giro3, bloques, fmt } from "./matrices.js";
import { indices, resolverSimetrico } from "./estructuras.js";
import { ALFA } from "./cargas.js";
import { liberar } from "./tecnicas.js";

const E3 = [0, 1, 2], fila = (t, k) => t.filter((f) => f[0] === k).reduce((s, f) => [s[0] + f[1], s[1] + f[2]], [0, 0]);
export const FALLOS = ["Ninguno", "Se usa K = LᵀK′L en lugar de LK′Lᵀ", "Las fuerzas equivalentes se suman con el signo contrario", "No se suma P′* al calcular los esfuerzos", "Un signo cambiado en K′", "4EI/L y 2EI/L intercambiados en K′", "E en MPa en lugar de kPa"];
export function calcula({ nudos, barras, apoyos, cargas = [], repartidas = [], termicas = [], asientos = [], muelles = [] }, fallo = 0) {
  const n = 3 * nudos.length, K = ceros(n), F = Array(n).fill(0), g3 = (k) => indices(k, 3), esc = fallo === 6 ? 1e-3 : 1;
  const B = barras.map(([i, j, EA0, EI0, rI, rJ], m) => {
    const EA = EA0 * esc, EI = EI0 * esc, X = nudos[i - 1], dx = nudos[j - 1][0] - X[0], dy = nudos[j - 1][1] - X[1], L = Math.hypot(dx, dy), c = dx / L, s = dy / L, q = fila(repartidas, m + 1), T = fila(termicas, m + 1);
    const px = c * q[0] + s * q[1], py = -s * q[0] + c * q[1], N = EA * ALFA * T[0], M = EI * ALFA * T[1]; let Kl = rigida(EA, EI, L), Pe = [-px * L / 2 + N, -py * L / 2, -py * L * L / 12 - M, -px * L / 2 - N, -py * L / 2, py * L * L / 12 + M];
    if (fallo === 4) Kl[1][2] *= -1; if (fallo === 5) { const a = Kl[2][2]; Kl[2][2] = Kl[5][5] = Kl[2][5]; Kl[2][5] = Kl[5][2] = a; }
    for (const r of [rI && 2, rJ && 5]) if (r) { if (Kl[r][r] > 0) ({ K: Kl, Pe } = liberar(Kl, Pe, [r])); else { Pe = Pe.map((x, k) => (k === r ? 0 : x)); Kl = Kl.map((f, a) => f.map((x, b) => (a === r || b === r ? 0 : x))); } }
    const G = bloques(giro3(Math.atan2(dy, dx))), g = [...g3(i), ...g3(j)], Kg = fallo === 1 ? matmul(matmul(traspuesta(G), Kl), G) : matmul(matmul(G, Kl), traspuesta(G)), Pg = matvec(G, Pe);
    g.forEach((a, p) => { F[a] -= (fallo === 2 ? -1 : 1) * Pg[p]; g.forEach((b, q2) => (K[a][b] += Kg[p][q2])); }); return { i, j, X, L, c, s, a: Math.atan2(dy, dx), EA, EI, px, py, T, Kl, Pe, G, g, rI, rJ };
  });
  for (const [k, ...f] of cargas) E3.forEach((r) => (F[g3(k)[r]] += f[r]));
  const u = Array(n).fill(0), fijo = Array(n).fill(false), Ks = K.map((f) => [...f]); for (const [k, ...f] of apoyos) E3.forEach((r) => (fijo[g3(k)[r]] = f[r] === 1)); for (const [k, ...d] of asientos) E3.forEach((r) => (u[g3(k)[r]] = d[r])); for (const [k, ...r] of muelles) E3.forEach((q) => (Ks[g3(k)[q]][g3(k)[q]] += r[q]));
  const todos = [...Array(n).keys()], mal = todos.find((i) => !fijo[i] && u[i]); if (mal !== undefined) return { error: `El nudo ${Math.floor(mal / 3) + 1} tiene un movimiento impuesto en una dirección que no está impedida.` };
  const suelto = todos.map((i) => !fijo[i] && Ks[i][i] === 0), car = todos.find((i) => suelto[i] && Math.abs(F[i]) > 1e-9); if (car !== undefined) return { error: `En el nudo ${Math.floor(car / 3) + 1} hay ${car % 3 === 2 ? "un momento" : "una fuerza"} y ninguna barra se opone a ese movimiento.` };
  const l = todos.filter((i) => !fijo[i] && !suelto[i]), s = todos.filter((i) => fijo[i]), b = l.map((i) => F[i] - s.reduce((t, j) => t + Ks[i][j] * u[j], 0)), Kll = l.map((i) => l.map((j) => Ks[i][j]));
  const r = fallo ? { u: gauss(Kll, b) } : l.length ? resolverSimetrico(Kll, b) : { u: [] }; if (r.nulos) return { error: "La estructura es un mecanismo: faltan apoyos o barras, o sobran rótulas." };
  l.forEach((i, k) => (u[i] = r.u[k])); const R = matvec(K, u).map((x, i) => x - F[i]); for (const e of B) { e.d = matvec(traspuesta(e.G), e.g.map((i) => u[i])); e.P = matvec(e.Kl, e.d).map((x, i) => x + (fallo === 3 ? 0 : e.Pe[i])); }
  return { nudos, u, R, F, K, B, l, fijo };
}
function gauss(M, b) { const n = b.length, a = M.map((f, i) => [...f, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i; [a[c], a[p]] = [a[p], a[c]]; for (let i = c + 1; i < n; i++) { const f = a[i][c] / a[c][c]; for (let j = c; j <= n; j++) a[i][j] -= f * a[c][j]; } } const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let t = a[i][n]; for (let j = i + 1; j < n; j++) t -= a[i][j] * x[j]; x[i] = t / a[i][i]; } return x; }
export function leyes(b, x) {
  const { P, L, px, py, EA, EI, T, d } = b, w = (z) => (EI ? ((-P[2] * z * z) / 2 + (P[1] * z ** 3) / 6 + (py * z ** 4) / 24) / EI : 0) - (ALFA * T[1] * z * z) / 2;
  return { x, N: -P[0] - px * x, V: P[1] + py * x, M: -P[2] + P[1] * x + (py * x * x) / 2, u: d[0] - (P[0] * x + (px * x * x) / 2) / EA + ALFA * T[0] * x, v: d[1] + ((d[4] - d[1] - w(L)) * x) / L + w(x) };
}
export const curva = (b, n = 40) => Array.from({ length: n + 1 }, (_, k) => leyes(b, (b.L * k) / n));
// Resultante de las cargas y las reacciones
export const comprueba = (r) => r.nudos.reduce((s, [x, y], k) => { const q = E3.map((i) => r.F[3 * k + i] + r.R[3 * k + i]); return [s[0] + q[0], s[1] + q[1], s[2] + q[2] + x * q[1] - y * q[0]]; }, [0, 0, 0]);

// ---------- Interactivo de los fallos ----------
const EA5 = 1.68e6, EI5 = 12600;
const POR5 = { nudos: [[0, 0], [0, 3], [4, 6], [4, 0], [4, 3]], barras: [[1, 2], [2, 3], [5, 2], [5, 3], [5, 4]].map((b) => [...b, EA5, EI5, 0, 0]), apoyos: [[1, 1, 1, 1], [4, 1, 1, 1]], cargas: [[2, 30, 0, 0]], repartidas: [[3, 0, -20]] };
const VIGA = { nudos: [[0, 0], [6, 0], [10, 0]], barras: [[1, 2, EA5, EI5, 0, 0], [2, 3, EA5, EI5, 0, 0]], apoyos: [[1, 1, 1, 1], [2, 0, 1, 0], [3, 0, 1, 0]], repartidas: [[1, 0, -20]] };
export function revisa(fallo) {
  const r = calcula(POR5, fallo), v = calcula(VIGA, fallo), kmax = Math.max(...r.K.flat().map(Math.abs)), sim = Math.max(...r.K.flatMap((f, i) => f.map((x, j) => Math.abs(x - r.K[j][i])))) < 1e-9 * kmax;
  const rig = [[1, 0, 0], [0, 1, 0], null].map((d) => r.nudos.flatMap(([x, y]) => d ?? [-y, x, 1])), sr = Math.max(...rig.flatMap((d) => matvec(r.K, d).map(Math.abs))) < 1e-9 * kmax;
  // Equilibrio con las cargas de los datos, no con las que usa el programa: 30 kN en el nudo 2 y 20 kN/m en la viga 5-2
  const R = r.R, eq = [30 + R[0] + R[9], -80 + R[1] + R[10], -30 * 3 - 80 * 2 + R[2] + R[11] + 4 * R[10]].every((x) => Math.abs(x) < 1e-6);
  const S = Array(15).fill(0); for (const b of r.B) matvec(b.G, b.P).forEach((x, i) => (S[b.g[i]] += x)); const nud = [2, 3, 5].every((k) => E3.every((i) => Math.abs(S[3 * (k - 1) + i] - (k === 2 && i === 0 ? 30 : 0)) < 1e-6));
  const M1 = v.R[2], um = 1000 * Math.max(...r.u.map((x, i) => (i % 3 < 2 ? Math.abs(x) : 0)));
  return { M1, um, u2: 1000 * r.u[3], pasa: [sim, sr, nud, eq, Math.abs(M1 - 74.1176) < 0.01, um < 10] };
}
export const PRUEBAS = ["K es simétrica", "Un movimiento de sólido rígido no produce fuerzas", "Los nudos libres están en equilibrio", "Las reacciones equilibran las cargas", "La viga del Tema 4 da M₁ = 74,12 kN·m", "Los movimientos son de unos milímetros"];

// ---------- Coste de resolver el sistema ----------
export function coste(v, p) { const n = 3 * (v + 1) * p, b = 3 * (Math.min(v + 1, p) + 1), nudos = (v + 1) * p, bar = (v + 1) * (p - 1) + v * p, nz = 9 * (nudos + 2 * bar), B = Math.min(b, n); return { n, b: B, nz, completa: n ** 3 / 3, banda: n * B * B, memC: n * n, memB: n * B, lleno: nz / (n * n) }; }

// ---------- Calculadora: de las tablas del panel a las del programa ----------
export function desdePanel(v) {
  const E = v.E * 1e6; return { nudos: v.nudos.map((f) => [f.x, f.y]), barras: v.barras.map((f) => [f.i, f.j, E * f.A * 1e-4, E * f.I * 1e-8, f.ri, f.rj]), apoyos: v.apoyos.map((f) => [f.n, f.u, f.v, f.t]), cargas: v.cargas.map((f) => [f.n, f.fx, f.fy, f.m]),
    repartidas: v.rep.map((f) => [f.b, f.qx, f.qy]), termicas: v.mas ? v.rep2.map((f) => [f.b, f.tm, f.tg]) : [], asientos: v.mas ? v.asi.map((f) => [f.n, f.dx / 1000, f.dy / 1000, 0]) : [], muelles: v.mas ? v.mue.map((f) => [f.n, f.kx, f.ky, f.kt]) : [] };
}
export function errorDatos(v) {
  const n = v.nudos.length, m = v.barras.length, ent = (t, k, max, que) => { const i = t.findIndex((f) => f[k] > max); return i < 0 ? null : `${que}, fila ${i + 1}: ${k === "b" ? `solo hay ${m} barras` : `solo hay ${n} nudos`}.`; };
  const e = ent(v.barras, "i", n, "Barras") ?? ent(v.barras, "j", n, "Barras") ?? ent(v.apoyos, "n", n, "Apoyos") ?? ent(v.cargas, "n", n, "Cargas en los nudos") ?? ent(v.rep, "b", m, "Cargas en las barras") ?? (v.mas ? ent(v.rep2, "b", m, "Temperatura") ?? ent(v.asi, "n", n, "Asientos") ?? ent(v.mue, "n", n, "Apoyos elásticos") : null); if (e) return e;
  for (const [i, f] of v.barras.entries()) { const p = v.nudos[f.i - 1], q = v.nudos[f.j - 1]; if (Math.hypot(p.x - q.x, p.y - q.y) < 1e-6) return `La barra ${i + 1} tiene longitud nula.`; if (f.I === 0 && !(f.ri && f.rj)) return `La barra ${i + 1} tiene inercia nula: pon una rótula en sus dos extremos.`; }
  const suelto = v.nudos.findIndex((_, k) => !v.barras.some((f) => f.i === k + 1 || f.j === k + 1)); if (suelto >= 0) return `Al nudo ${suelto + 1} no llega ninguna barra.`;
  return calcula(desdePanel(v)).error ?? null;
}
const b6 = (A, I, ...l) => l.map(([i, j]) => [i, j, A, I, 0, 0]), art = (A, ...l) => l.map(([i, j]) => [i, j, A, 0, 1, 1]);
export const EJEMPLOS = [
  ["Nave con tirante", { E: 210, nudos: [[0, 0], [0, 5], [6, 7], [12, 5], [12, 0]], barras: [...b6(62.6, 11770, [1, 2], [2, 3], [3, 4], [5, 4]), ...art(4.91, [2, 4])], apoyos: [[1, 1, 1, 0], [5, 1, 1, 0]], cargas: [], rep: [[1, 4, 0], [2, 0, -6], [3, 0, -6]], mas: false, rep2: [], asi: [], mue: [] }],
  ["Pórtico de cinco nudos (Tema 3)", { E: 210, nudos: [[0, 0], [0, 3], [4, 6], [4, 0], [4, 3]], barras: b6(80, 6000, [1, 2], [2, 3], [5, 2], [5, 3], [5, 4]), apoyos: [[1, 1, 1, 1], [4, 1, 1, 1]], cargas: [[2, 30, 0, 0], [3, 0, -60, 0]], rep: [], mas: false, rep2: [], asi: [], mue: [] }],
  ["Viga continua (Tema 4)", { E: 210, nudos: [[0, 0], [6, 0], [10, 0]], barras: b6(80, 6000, [1, 2], [2, 3]), apoyos: [[1, 1, 1, 1], [2, 0, 1, 0], [3, 0, 1, 0]], cargas: [], rep: [[1, 0, -20]], mas: false, rep2: [], asi: [], mue: [] }],
  ["Asiento, calor y muelle", { E: 210, nudos: [[0, 0], [0, 3], [4, 6], [4, 0], [4, 3]], barras: b6(80, 6000, [1, 2], [2, 3], [5, 2], [5, 3], [5, 4]), apoyos: [[1, 1, 1, 1], [4, 1, 1, 0]], cargas: [], rep: [[3, 0, -20]], mas: true, rep2: [[2, 30, 0]], asi: [[4, 0, -10]], mue: [[4, 0, 0, 10000]] }],
  ["Celosía", { E: 210, nudos: [[0, 0], [3, 0], [6, 0], [9, 0], [12, 0], [3, 2], [6, 2.5], [9, 2]], barras: art(20, [1, 2], [2, 3], [3, 4], [4, 5], [1, 6], [6, 7], [7, 8], [8, 5], [2, 6], [3, 6], [3, 7], [3, 8], [4, 8]), apoyos: [[1, 1, 1, 0], [5, 0, 1, 0]], cargas: [[2, 0, -30, 0], [3, 0, -30, 0], [4, 0, -30, 0]], rep: [], mas: false, rep2: [], asi: [], mue: [] }]
];

// ---------- Ejercicios con datos aleatorios ----------
const entero = (rng, a, b, paso = 1) => a + paso * Math.floor(rng() * (Math.floor((b - a) / paso) + 1)), elegir = (rng, l) => l[Math.floor(rng() * l.length)], cerca = (a, b, t = 1e-8) => Math.abs(a - b) <= t * Math.max(1, Math.abs(a), Math.abs(b));
// A · Filas de una barra y tamaño del sistema
export function ejercicioFilas(rng = Math.random) {
  const v = entero(rng, 1, 4), p = entero(rng, 2, 6), n = (v + 1) * (p + 1), i = entero(rng, 1, n - v - 1), j = rng() < 0.5 && i % (v + 1) ? i + 1 : i + v + 1, g = [...indices(i, 3), ...indices(j, 3)].map((x) => x + 1), a = entero(rng, 0, 2), b = entero(rng, 0, 2) + 3, emp = rng() < 0.5;
  return { v, p, n, i, j, g, a, b, emp, total: 3 * n, libres: 3 * n - (emp ? 3 : 2) * (v + 1), fila: g[a], col: g[b], ok: g[a] === 3 * i - 2 + a && g[b] === 3 * j - 2 + b - 3 };
}
// B · Unos resultados con una reacción mal, o ninguna
export function ejercicioRevisar(rng = Math.random) {
  const h = entero(rng, 3, 5), L = entero(rng, 4, 8), H = entero(rng, 10, 40, 5), q = entero(rng, 10, 30, 5), r = calcula({ nudos: [[0, 0], [0, h], [L, h], [L, 0]], barras: [[1, 2], [2, 3], [4, 3]].map((b) => [...b, EA5, EI5, 0, 0]), apoyos: [[1, 1, 1, 1], [4, 1, 1, 1]], cargas: [[2, H, 0, 0]], repartidas: [[2, 0, -q]] });
  const red = (x) => Math.round(x * 100) / 100, R = [0, 1, 2, 9, 10, 11].map((i) => red(r.R[i])), mal = elegir(rng, [null, 0, 1, 2, 3, 4, 5]); if (mal !== null) R[mal] = red(R[mal] + elegir(rng, [-1, 1]) * entero(rng, 3, 9));
  const S = [R[0] + R[3] + H, R[1] + R[4] - q * L, R[2] + R[5] + L * R[4] - H * h - (q * L * L) / 2], bien = [Math.abs(S[0]) < 0.05, Math.abs(S[1]) < 0.05, Math.abs(S[2]) < 0.1];
  const cual = !bien[0] ? "una fuerza horizontal" : !bien[1] ? "una fuerza vertical" : !bien[2] ? "un momento" : null; return { h, L, H, q, R, S, mal, cual, ok: (mal === null) === (cual === null) && (mal === null || cual === (mal % 3 === 0 ? "una fuerza horizontal" : mal % 3 === 1 ? "una fuerza vertical" : "un momento")) };
}
// C · Carga vertical sobre una barra inclinada: ejes locales y fuerzas equivalentes
export function ejercicioInclinada(rng = Math.random) {
  const [dx, dy, L] = elegir(rng, [[4, 3, 5], [3, 4, 5], [8, 6, 10], [6, 8, 10], [4, -3, 5], [8, -6, 10]]), q = entero(rng, 5, 30, 5), nieve = rng() < 0.5, c = dx / L, s = dy / L, qb = nieve ? q * c : q, px = -s * qb, py = -c * qb, M = (py * L * L) / 12, Fy = (-qb * L) / 2;
  const r = calcula({ nudos: [[0, 0], [dx, dy]], barras: [[1, 2, EA5, EI5, 0, 0]], apoyos: [[1, 1, 1, 1], [2, 1, 1, 1]], repartidas: [[1, 0, -qb]] });
  return { dx, dy, L, q, nieve, c, s, qb, px, py, M, Fy, ok: cerca(r.F[1], Fy) && cerca(r.F[2], M) && cerca(r.F[5], -M) && cerca(r.F[0], 0) };
}
export { matvec, fmt };
