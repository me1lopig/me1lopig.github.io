// Motor de cálculo de Cálculo Matricial de Estructuras, tema 1 (sin dependencias).
// Fuerzas en kN, longitudes y movimientos en mm, rigideces en kN/mm. Axil positivo en tracción.

// ---------- Álgebra ----------
export const matvec = (M, v) => M.map((f) => f.reduce((s, x, j) => s + x * v[j], 0));
export const matmul = (A, B) => A.map((f) => B[0].map((_, j) => f.reduce((s, x, k) => s + x * B[k][j], 0)));
// Eliminación de Gauss con pivote parcial. Devuelve null si la matriz es singular
export function resolver(M, b) {
  const n = M.length, a = M.map((f, i) => [...f, b[i]]), esc = Math.max(...M.flat().map(Math.abs));
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
    if (Math.abs(a[p][c]) < 1e-12 * esc) return null;
    [a[c], a[p]] = [a[p], a[c]];
    for (let i = c + 1; i < n; i++) { const f = a[i][c] / a[c][c]; for (let j = c; j <= n; j++) a[i][j] -= f * a[c][j]; }
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) x[i] = (a[i][n] - a[i].slice(i + 1, n).reduce((s, v, k) => s + v * x[i + 1 + k], 0)) / a[i][i];
  return x;
}

// ---------- Muelles o barras en serie, con el extremo izquierdo fijo ----------
export const rigidezAxil = (E, A, L) => (E * A) / L;                    // E en kN/mm² (GPa), A en mm², L en mm
// Matriz completa, con el nudo 0 incluido: es singular
export function rigidezCompleta(k) {
  const K = Array.from({ length: k.length + 1 }, () => Array(k.length + 1).fill(0));
  k.forEach((x, e) => { K[e][e] += x; K[e + 1][e + 1] += x; K[e][e + 1] -= x; K[e + 1][e] -= x; });
  return K;
}
export const rigidezSerie = (k) => rigidezCompleta(k).slice(1).map((f) => f.slice(1));
// A_ij: muelles que recorren a la vez las fuerzas de los nudos i y j
export const flexibilidadSerie = (k) => k.map((_, i) => k.map((_, j) => k.slice(0, Math.min(i, j) + 1).reduce((s, x) => s + 1 / x, 0)));
export function serie(k, F) {
  const u = resolver(rigidezSerie(k), F), N = k.map((x, e) => x * (u[e] - (e ? u[e - 1] : 0)));
  return { u, N, R: -N[0] };
}

// ---------- Barra de dos tramos entre dos apoyos fijos, con F en la unión ----------
export function biempotrada(k1, k2, F) {
  const u = F / (k1 + k2);                                             // (1.6), método de la rigidez
  const u0 = F / k1, f = 1 / k1 + 1 / k2, X = -u0 / f;                 // (1.8), método de la flexibilidad
  return { rig: { u, N1: k1 * u, N2: -k2 * u }, flex: { u0, f, X, N1: F + X, N2: X, u: (F + X) / k1 } };
}

// ---------- Recuento en un pórtico plano de v vanos y p plantas ----------
export function portico(v, p, empotrado = true, c = 0) {
  const n = (v + 1) * (p + 1), b = p * (v + 1) + p * v, r = (empotrado ? 3 : 2) * (v + 1);
  const giros = p * (v + 1) + (empotrado ? 0 : v + 1);
  return { n, b, r, c, GH: 3 * b + r - 3 * n - c, gdl: 3 * n - r, giros, inext: giros + p };
}

// ---------- Ejercicios con datos aleatorios ----------
const entero = (rng, a, b, paso = 1) => a + paso * Math.floor(rng() * (Math.floor((b - a) / paso) + 1));
const elegir = (rng, l) => l[Math.floor(rng() * l.length)];

// A · Grado de hiperestaticidad y grados de libertad
export function ejercicioPortico(rng = Math.random) {
  const v = entero(rng, 1, 4), p = entero(rng, 1, 4), empotrado = rng() < 0.5, c = entero(rng, 0, 2), r = portico(v, p, empotrado, c);
  // Comprobación por otro camino: cada recuadro cerrado aporta 3, y cada articulación quita 1
  return { v, p, empotrado, ...r, ok: r.GH === 3 * v * p - (empotrado ? 0 : v + 1) - c };
}
// B · Barra de dos tramos con el extremo libre
export function ejercicioSerie(rng = Math.random) {
  const mat = elegir(rng, [["acero", 210], ["aluminio", 70]]), E = mat[1], A2 = entero(rng, 600, 1500, 100), A1 = A2 + entero(rng, 200, 1000, 100);
  const L1 = entero(rng, 1000, 3000, 250), L2 = entero(rng, 1000, 3000, 250), F1 = entero(rng, -40, 60, 10) || 20, F2 = entero(rng, 20, 80, 10);
  const k = [rigidezAxil(E, A1, L1), rigidezAxil(E, A2, L2)], A = flexibilidadSerie(k), u = matvec(A, [F1, F2]), N = [F1 + F2, F2];
  const s = serie(k, [F1, F2]);                                        // comprobación con la matriz de rigidez
  return { mat: mat[0], E, A1, A2, L1, L2, F1, F2, k, A, u, N, ok: s.u.every((x, i) => Math.abs(x - u[i]) < 1e-9) && s.N.every((x, i) => Math.abs(x - N[i]) < 1e-9) };
}
// C · La misma barra con los dos extremos fijos, por los dos métodos
export function ejercicioBiempotrada(rng = Math.random) {
  const k1 = entero(rng, 40, 300, 10), k2 = entero(rng, 40, 300, 10), F = entero(rng, 20, 120, 10), r = biempotrada(k1, k2, F);
  return { k1, k2, F, ...r, ok: Math.abs(r.rig.N1 - r.flex.N1) < 1e-9 && Math.abs(r.rig.N2 - r.flex.N2) < 1e-9 };
}

// ---------- Formato con coma decimal ----------
export const fmt = (x, d = 2) => { const r = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x; return r.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−"); };
export const tx = (x, d = 2) => fmt(x, d).replace("−", "-").replace(/[.,]/g, (c) => (c === "." ? "\\," : "{,}"));   // para LaTeX
export const par = (x, d = 2) => (x < 0 ? `(${tx(x, d)})` : tx(x, d));
export const signo = (x, d = 2) => (x < 0 ? `- ${tx(-x, d)}` : `+ ${tx(x, d)}`);
