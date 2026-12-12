// Utilidades numéricas de los interactivos (sin dependencias).

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const norm = (a) => Math.sqrt(dot(a, a));
export const scale = (a, k) => a.map((x) => x * k);
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const matvec = (M, v) => M.map((r) => dot(r, v));
export const transpose = (M) => M[0].map((_, j) => M.map((r) => r[j]));
export const matmul = (A, B) =>
  A.map((r) => transpose(B).map((c) => dot(r, c)));

export function tensor({ sx, sy, sz, txy, txz, tyz }) {
  return [
    [sx, txy, txz],
    [txy, sy, tyz],
    [txz, tyz, sz],
  ];
}

export function invariantes(T) {
  const I1 = T[0][0] + T[1][1] + T[2][2];
  const I2 =
    T[0][0] * T[1][1] + T[0][0] * T[2][2] + T[1][1] * T[2][2] -
    T[0][1] ** 2 - T[0][2] ** 2 - T[1][2] ** 2;
  const I3 =
    T[0][0] * (T[1][1] * T[2][2] - T[1][2] * T[2][1]) -
    T[0][1] * (T[1][0] * T[2][2] - T[1][2] * T[2][0]) +
    T[0][2] * (T[1][0] * T[2][1] - T[1][1] * T[2][0]);
  return { I1, I2, I3 };
}

// Autovalores y autovectores de una matriz simétrica 3×3 (método de Jacobi).
// Devuelve valores ordenados σ1 ≥ σ2 ≥ σ3 y los vectores unitarios asociados.
export function eigSym(A) {
  const a = A.map((r) => r.slice());
  const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let barrido = 0; barrido < 60; barrido++) {
    const off = a[0][1] ** 2 + a[0][2] ** 2 + a[1][2] ** 2;
    if (off < 1e-24) break;
    for (let p = 0; p < 2; p++) {
      for (let q = p + 1; q < 3; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < 3; k++) {
          const akp = a[k][p], akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < 3; k++) {
          const apk = a[p][k], aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < 3; k++) {
          const vkp = V[k][p], vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const pares = [0, 1, 2].map((i) => ({
    valor: a[i][i],
    vector: [V[0][i], V[1][i], V[2][i]],
  }));
  pares.sort((x, y) => y.valor - x.valor);
  // Signo canónico: primera componente no nula positiva (solo estética)
  for (const p of pares) {
    const k = p.vector.findIndex((x) => Math.abs(x) > 1e-9);
    if (k >= 0 && p.vector[k] < 0) p.vector = p.vector.map((x) => -x);
  }
  return pares;
}

// Normal unitaria a partir de dos ángulos (grados): azimut φ en el plano XZ
// medido desde X y elevación ψ hacia Y (eje Y vertical, como en los apuntes).
export function normalDesdeAngulos(phi, psi) {
  const f = (phi * Math.PI) / 180, p = (psi * Math.PI) / 180;
  return [Math.cos(p) * Math.cos(f), Math.sin(p), Math.cos(p) * Math.sin(f)];
}

export function intrinsecas(T, n) {
  const s = matvec(T, n);
  const sn = dot(s, n);
  const tn = Math.sqrt(Math.max(dot(s, s) - sn * sn, 0));
  const tvec = sub(s, scale(n, sn));
  const t = tn > 1e-12 ? scale(tvec, 1 / tn) : [0, 0, 0];
  return { s, sn, tn, t };
}

// Matriz de giro alrededor de Z (vectores de la nueva base por filas)
export function giroZ(thetaGrados) {
  const t = (thetaGrados * Math.PI) / 180;
  return [
    [Math.cos(t), Math.sin(t), 0],
    [-Math.sin(t), Math.cos(t), 0],
    [0, 0, 1],
  ];
}

export const fmt = (x, d = 2) => {
  const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x;
  return v.toFixed(d).replace("-", "−");
};

// Igual que fmt pero con el guion ASCII, que es lo que espera TeX
export const fmtT = (x, d = 2) => {
  const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x;
  return v.toFixed(d);
};

// ---------------------------------------------------------------------------
// Ejercicios con datos aleatorios
// ---------------------------------------------------------------------------

const entero = (rng, min, max, paso = 1) =>
  min + paso * Math.floor(rng() * (Math.floor((max - min) / paso) + 1));
const elegir = (rng, lista) => lista[Math.floor(rng() * lista.length)];

// Normales unitarias con cosenos racionales: (a, b, c)/d
export const NORMALES = [
  [1, 2, 2, 3], [2, 1, 2, 3], [2, 2, 1, 3], [2, -1, 2, 3], [1, -2, 2, 3],
  [2, 2, -1, 3], [2, 3, 6, 7], [3, 2, 6, 7], [6, 2, 3, 7], [2, -3, 6, 7], [6, 3, -2, 7]
];

// Ejercicio A: lema de Cauchy y componentes intrínsecas.
// El numerador de σ es entero porque [T] tiene enteros y n = (a,b,c)/d.
export function ejercicioCauchy(rng = Math.random) {
  const sx = entero(rng, -60, 100, 10), sy = entero(rng, -60, 100, 10), sz = entero(rng, -60, 100, 10);
  const txy = entero(rng, -40, 40, 5), txz = entero(rng, -40, 40, 5), tyz = entero(rng, -40, 40, 5);
  const T = tensor({ sx, sy, sz, txy, txz, tyz });
  const [a, b, c, d] = elegir(rng, NORMALES);
  const N = matvec(T, [a, b, c]);                // σ = N/d
  const s = N.map((x) => x / d);
  const n = [a / d, b / d, c / d];
  const numSn = dot(N, [a, b, c]);               // σθ = numSn/d²
  const sn = numSn / (d * d);
  const mod2 = dot(s, s);
  const tn = Math.sqrt(Math.max(mod2 - sn * sn, 0));
  const tnCruz = norm(cross(s, n));
  return { T, a, b, c, d, N, s, n, numSn, sn, mod2, tn, tnCruz };
}

// Ejercicio B: tensiones principales con el eje z principal (τxz = τyz = 0).
export function ejercicioPrincipales(rng = Math.random) {
  let sx, sy, txy, sz;
  do {
    sx = entero(rng, -80, 120, 10); sy = entero(rng, -80, 120, 10);
    txy = entero(rng, -50, 50, 5); sz = entero(rng, -60, 60, 10);
  } while (txy === 0);
  const T = tensor({ sx, sy, sz, txy, txz: 0, tyz: 0 });
  const inv = invariantes(T);
  const cen = (sx + sy) / 2;
  const r = Math.sqrt(((sx - sy) / 2) ** 2 + txy ** 2);
  const lA = cen + r, lB = cen - r;               // raíces del bloque del plano XY
  const tp = 0.5 * Math.atan2(2 * txy, sx - sy);  // dirección de lA respecto a X
  const pares = [
    { valor: lA, vector: [Math.cos(tp), Math.sin(tp), 0], origen: "A" },
    { valor: lB, vector: [-Math.sin(tp), Math.cos(tp), 0], origen: "B" },
    { valor: sz, vector: [0, 0, 1], origen: "z" }
  ].sort((p, q) => q.valor - p.valor);
  return { sx, sy, sz, txy, T, inv, cen, r, lA, lB, tpGrados: (tp * 180) / Math.PI, pares };
}

// Ejercicio C: giro de ejes alrededor de Z con (1.51).
export function ejercicioGiro(rng = Math.random) {
  const sx = entero(rng, -80, 120, 10), sy = entero(rng, -80, 120, 10);
  const txy = entero(rng, -50, 50, 5);
  const th = elegir(rng, [15, 30, 45, 60, -30, -45, 120]);
  const t = (th * Math.PI) / 180;
  const cen = (sx + sy) / 2, dif = (sx - sy) / 2;
  const sxp = cen + dif * Math.cos(2 * t) + txy * Math.sin(2 * t);
  const syp = cen - dif * Math.cos(2 * t) - txy * Math.sin(2 * t);
  const txyp = -dif * Math.sin(2 * t) + txy * Math.cos(2 * t);
  return { sx, sy, txy, th, cen, dif, sxp, syp, txyp };
}

// Número para TeX: entero si lo es, si no con 2 decimales; entre paréntesis si es negativo.
export const num = (x, d = 2) => {
  const v = Math.abs(x) < 0.5 * 10 ** -d ? 0 : x;
  return Number.isInteger(Math.round(v * 1e9) / 1e9) ? String(Math.round(v)) : v.toFixed(d);
};
export const par = (x, d = 2) => (x < 0 && Math.abs(x) >= 0.5 * 10 ** -d ? `(${num(x, d)})` : num(x, d));
// Término con su signo para TeX: «+ 5» o «- 5»
export const signo = (x, d = 2) => (x < 0 && Math.abs(x) >= 0.5 * 10 ** -d ? `- ${num(-x, d)}` : `+ ${num(x, d)}`);
// Ángulo en grados para TeX, entre paréntesis si es negativo: «(-60°)»
export const ang = (x, d = 2) => (x < 0 ? `(${num(x, d)}^\\circ)` : `${num(x, d)}^\\circ`);
