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
