// Motor de placas delgadas (teoría de Kirchhoff). Sin dependencias.
//
// Convenio del Bloque II: z, la carga q y la flecha w son positivas hacia abajo; un
// momento es positivo si tracciona la cara inferior (z = +h/2). Los esfuerzos van por
// unidad de ancho. El motor no fija unidades: hay que darle un sistema coherente
// (en los interactivos, kN y m).

export const rigidez = (E, h, nu) => (E * h ** 3) / (12 * (1 - nu ** 2));

// ---------------------------------------------------------------------------
// Flechas como sumas de productos separables: w = Σij C[i][j]·Xi(x)·Yj(y)
// Cada función de una variable es f(n, s): su derivada de orden n en el punto s.
// ---------------------------------------------------------------------------
export const seno = (k) => (n, s) => k ** n * Math.sin(k * s + (n * Math.PI) / 2);
export const constante = (n) => (n === 0 ? 1 : 0);
export const potencia = (p, s0 = 0) => (n, s) => {
  if (n > p) return 0;
  let c = 1;
  for (let i = 0; i < n; i++) c *= p - i;
  return c * (s - s0) ** (p - n);
};

// ∂^(i+j) w / ∂x^i ∂y^j en un punto
export function derivada(fl, i, j, x, y) {
  const Y = fl.Y.map((g) => g(j, y));
  return fl.X.reduce((s, f, a) => s + f(i, x) * fl.C[a].reduce((t, c, b) => t + c * Y[b], 0), 0);
}

// La misma derivada en una malla: m[fila y][columna x]
export function mallaDerivada(fl, i, j, xs, ys) {
  const FX = fl.X.map((f) => xs.map((x) => f(i, x)));
  const FY = fl.Y.map((g) => ys.map((y) => g(j, y)));
  // CY[a][fila] = Σb C[a][b]·Yb(y)
  const CY = fl.X.map((_, a) => ys.map((_, r) => fl.C[a].reduce((t, c, b) => t + c * FY[b][r], 0)));
  return ys.map((_, r) => xs.map((_, k) => FX.reduce((s, col, a) => s + col[k] * CY[a][r], 0)));
}

// Cada magnitud es una combinación de derivadas de w: lista de [coeficiente, i, j]
export const MAGNITUDES = {
  w: () => [[1, 0, 0]],
  Mx: (D, nu) => [[-D, 2, 0], [-D * nu, 0, 2]],
  My: (D, nu) => [[-D, 0, 2], [-D * nu, 2, 0]],
  Mxy: (D, nu) => [[-D * (1 - nu), 1, 1]],
  Qx: (D) => [[-D, 3, 0], [-D, 1, 2]],
  Qy: (D) => [[-D, 0, 3], [-D, 2, 1]],
  q: (D) => [[D, 4, 0], [2 * D, 2, 2], [D, 0, 4]],
};

export const valor = (fl, mag, D, nu, x, y) =>
  MAGNITUDES[mag](D, nu).reduce((s, [c, i, j]) => s + c * derivada(fl, i, j, x, y), 0);

export function malla(fl, mag, D, nu, xs, ys) {
  const partes = MAGNITUDES[mag](D, nu).map(([c, i, j]) => [c, mallaDerivada(fl, i, j, xs, ys)]);
  return ys.map((_, r) => xs.map((_, k) => partes.reduce((s, [c, m]) => s + c * m[r][k], 0)));
}

export const extremos = (m) => {
  let min = Infinity, max = -Infinity;
  for (const fila of m) for (const v of fila) { if (v < min) min = v; if (v > max) max = v; }
  return { min, max, abs: Math.max(Math.abs(min), Math.abs(max)) };
};

export const reticula = (L, n) => Array.from({ length: n + 1 }, (_, i) => (L * i) / n);

// Superficies sencillas de amplitud w0 en una placa a×b
export const FLECHAS = {
  cilindro: (w0, a) => ({ X: [seno(Math.PI / a)], Y: [constante], C: [[w0]] }),
  dobleSeno: (w0, a, b) => ({ X: [seno(Math.PI / a)], Y: [seno(Math.PI / b)], C: [[w0]] }),
  // paraboloide con w0 en el centro y 0 en las esquinas: w0·[1 − (ξ² + η²)/2], ξ = 2x/a − 1
  paraboloide: (w0, a, b) => ({
    X: [constante, potencia(2, a / 2)], Y: [constante, potencia(2, b / 2)],
    C: [[w0, (-2 * w0) / b ** 2], [(-2 * w0) / a ** 2, 0]],
  }),
  silla: (w0, a, b) => ({
    X: [constante, potencia(2, a / 2)], Y: [constante, potencia(2, b / 2)],
    C: [[0, (-4 * w0) / b ** 2], [(4 * w0) / a ** 2, 0]],
  }),
  torsion: (w0, a, b) => ({ X: [potencia(1, a / 2)], Y: [potencia(1, b / 2)], C: [[(4 * w0) / (a * b)]] }),
};

// ---------------------------------------------------------------------------
// Placa rectangular apoyada en sus cuatro bordes: serie doble de Navier
// ---------------------------------------------------------------------------
// carga(m, n) devuelve la amplitud q_mn; N es el índice mayor de la serie
export function navier(a, b, D, carga, N = 39) {
  const idx = Array.from({ length: N }, (_, i) => i + 1);
  return {
    X: idx.map((m) => seno((m * Math.PI) / a)),
    Y: idx.map((n) => seno((n * Math.PI) / b)),
    C: idx.map((m) => idx.map((n) => {
      const q = carga(m, n);
      return q === 0 ? 0 : q / (D * Math.PI ** 4 * ((m / a) ** 2 + (n / b) ** 2) ** 2);
    })),
  };
}
export const CARGAS = {
  uniforme: (q0) => (m, n) => (m % 2 && n % 2 ? (16 * q0) / (Math.PI ** 2 * m * n) : 0),
  senoidal: (q0, m0 = 1, n0 = 1) => (m, n) => (m === m0 && n === n0 ? q0 : 0),
};

// Franja biapoyada de ancho unidad y luz a (flexión cilíndrica)
export const franja = (q, a, D) => ({ w: (5 * q * a ** 4) / (384 * D), M: (q * a ** 2) / 8 });

// ---------------------------------------------------------------------------
// Tensiones a partir de los esfuerzos por unidad de ancho
// ---------------------------------------------------------------------------
export const tensionFlexion = (M, h, z) => (12 * M * z) / h ** 3;             // σx, σy o τxy
export const tensionCortante = (Q, h, z) => ((1.5 * Q) / h) * (1 - (2 * z / h) ** 2);   // τxz o τyz
export const vonMises = (sx, sy, txy) => Math.sqrt(sx ** 2 + sy ** 2 - sx * sy + 3 * txy ** 2);

// ---------------------------------------------------------------------------
// Límites de la teoría
// ---------------------------------------------------------------------------
// Placa circular empotrada con carga uniforme y bordes inmóviles (ν = 0,3), por el método
// de la energía: w/h + 0,4835 (w/h)³ = wL/h, con wL la flecha de la teoría lineal.
export const K_MEMBRANA = 852881 / 1764000;
export function flechaConMembrana(wL, k = K_MEMBRANA) {
  let w = Math.min(wL, Math.cbrt(wL / k));
  for (let i = 0; i < 60; i++) w -= (w + k * w ** 3 - wL) / (1 + 3 * k * w ** 2);
  return w;
}
// Aumento relativo de la flecha en el centro por deformación de cortante en una placa
// cuadrada apoyada con carga uniforme (Mindlin, factor de cortante 5/6)
export function aumentoCortante(hSobreA, nu = 0.3, N = 199) {
  let w = 0, m2 = 0;
  for (let m = 1; m <= N; m += 2) for (let n = 1; n <= N; n += 2) {
    const s = ((m + n) / 2) % 2 ? 1 : -1, F = m * m + n * n;
    w += s / (m * n * F * F) / Math.PI ** 2; m2 += s / (m * n * F);
  }
  return (m2 / w) * (hSobreA ** 2 / (6 * (1 - nu) * (5 / 6)));
}
