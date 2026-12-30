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
  // cortantes de Kirchhoff (cortante más variación del torsor) en bordes x = cte e y = cte
  Vx: (D, nu) => [[-D, 3, 0], [-D * (2 - nu), 1, 2]],
  Vy: (D, nu) => [[-D, 0, 3], [-D * (2 - nu), 2, 1]],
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
  // crece linealmente con x: de 0 en x = 0 a q0 en x = a
  hidrostatica: (q0) => (m, n) => (n % 2 ? ((m % 2 ? 8 : -8) * q0) / (Math.PI ** 2 * m * n) : 0),
  // carga total P repartida en un rectángulo u×v centrado en (x0, y0)
  parche: (P, a, b, x0, y0, u, v) => (m, n) => {
    const s = Math.sin, A = (m * Math.PI) / a, B = (n * Math.PI) / b;
    return ((16 * P) / (Math.PI ** 2 * m * n * u * v)) * s(A * x0) * s(B * y0) * s((A * u) / 2) * s((B * v) / 2);
  },
  puntual: (P, a, b, x0, y0) => (m, n) => ((4 * P) / (a * b)) * Math.sin((m * Math.PI * x0) / a) * Math.sin((n * Math.PI * y0) / b),
  // Nadai: triángulo rectángulo isósceles de catetos a (x + y ≤ a) dentro del cuadrado, con la
  // carga simétrica y de signo contrario al otro lado de la hipotenusa
  trianguloPuntual: (P, a, x0, y0) => (m, n) => {
    const s = (k, t) => Math.sin((k * Math.PI * t) / a);
    return ((4 * P) / a ** 2) * (s(m, x0) * s(n, y0) - s(m, a - y0) * s(n, a - x0));
  },
  trianguloUniforme: (q0) => (m, n) => ((m + n) % 2 === 0 ? 0 : ((16 * q0) / Math.PI ** 2) * (m % 2 ? n / (m * (n * n - m * m)) : m / (n * (m * m - n * n)))),
};

// Franja biapoyada de ancho unidad y luz a (flexión cilíndrica)
export const franja = (q, a, D) => ({ w: (5 * q * a ** 4) / (384 * D), M: (q * a ** 2) / 8 });

// ---------------------------------------------------------------------------
// Momentos en otra dirección: círculo de Mohr
// ---------------------------------------------------------------------------
// n forma un ángulo alfa (rad) con el eje x, medido de x hacia y; t = n girado 90°
export function momentosGirados({ Mx, My, Mxy }, alfa) {
  const c = (Mx + My) / 2, d = (Mx - My) / 2, C = Math.cos(2 * alfa), S = Math.sin(2 * alfa);
  return { Mn: c + d * C + Mxy * S, Mt: c - d * C - Mxy * S, Mnt: -d * S + Mxy * C };
}
export function momentosPrincipales({ Mx, My, Mxy }) {
  const c = (Mx + My) / 2, R = Math.hypot((Mx - My) / 2, Mxy);
  // dirección de M1; si el círculo es un punto, cualquiera es principal
  return { M1: c + R, M2: c - R, centro: c, radio: R, alfa: R < 1e-12 ? 0 : Math.atan2(2 * Mxy, Mx - My) / 2 };
}

// ---------------------------------------------------------------------------
// Placa con los bordes x = 0 y x = a apoyados y los bordes y = 0 e y = b cualesquiera,
// con carga uniforme q (serie simple de Lévy; se desarrolla en el Tema 3).
// Cada borde es { tipo, k }: apoyado, empotrado, libre, elastico (k en kN/m por m),
// giro (k en kN·m/rad por m) o viga (k = EI en kN·m²; sin rigidez a torsión)
// ---------------------------------------------------------------------------
export function resolver(A, b) {
  const n = b.length, M = A.map((f, i) => [...f, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    for (let r = i + 1; r < n; r++) { const g = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= g * M[i][c]; }
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) x[i] = (M[i][n] - M[i].slice(i + 1, n).reduce((t, v, j) => t + v * x[i + 1 + j], 0)) / M[i][i];
  return x;
}

export function levy(a, b, D, nu, q, borde0, bordeB, terminos = 25) {
  const X = [], Y = [];
  for (let i = 0; i < terminos; i++) {
    const m = 2 * i + 1, L = (m * Math.PI) / a, wp = (4 * q) / (m * Math.PI * D * L ** 4);
    // base con exponenciales decrecientes desde cada borde; derivadas divididas por L^n
    const base = (n, y) => {
      const e0 = Math.exp(-L * y), e1 = Math.exp(-L * (b - y)), s = (-1) ** n;
      return [s * e0, s * (L * y - n) * e0, e1, (L * (b - y) - n) * e1, n === 0 ? 1 : 0];
    };
    // condición Σ cn·Y^(n)/L^n = 0 en un borde → fila del sistema
    const fila = (y, coef) => coef.reduce((t, [c, n]) => base(n, y).map((v, j) => t[j] + c * v), [0, 0, 0, 0, 0]);
    const cond = ({ tipo, k = 0 }, y, s) => {            // s = +1 en y = b, −1 en y = 0
      const M = [[1, 2], [-nu, 0]], V = [[1, 3], [-(2 - nu), 1]];   // −My/(D L²) y −Vy/(D L³)
      switch (tipo) {
        case "apoyado": return [fila(y, [[1, 0]]), fila(y, M)];
        case "empotrado": return [fila(y, [[1, 0]]), fila(y, [[1, 1]])];
        case "libre": return [fila(y, M), fila(y, V)];
        // s·Vy = −k·w; en la viga de borde k = EI·L⁴
        case "elastico": case "viga": {
          const g = (tipo === "viga" ? k * L ** 4 : k) / (D * L ** 3), e = 1 / (1 + g);
          return [fila(y, M), fila(y, [...V.map(([c, n]) => [s * c * e, n]), [-g * e, 0]])];
        }
        // My = s·k·∂w/∂y
        case "giro": { const g = k / (D * L), e = 1 / (1 + g); return [fila(y, [[1, 0]]), fila(y, [...M.map(([c, n]) => [c * e, n]), [s * g * e, 1]])]; }
        default: throw new Error("borde desconocido: " + tipo);
      }
    };
    const F = [...cond(borde0, 0, -1), ...cond(bordeB, b, 1)];
    const c = resolver(F.map((f) => f.slice(0, 4)), F.map((f) => -f[4]));
    X.push(seno(L));
    Y.push((n, y) => { const v = base(n, y); return wp * L ** n * (c[0] * v[0] + c[1] * v[1] + c[2] * v[2] + c[3] * v[3] + v[4]); });
  }
  return { X, Y, C: X.map((_, i) => X.map((_, j) => (i === j ? 1 : 0))) };
}

// Placa apoyada en su contorno con carga uniforme: reacciones repartidas (positivas hacia
// arriba) en los bordes y = cte y x = cte, y fuerza R hacia abajo en cada esquina
export function reaccionesApoyada(a, b, nu, q = 1, terminos = 60) {
  const ap = { tipo: "apoyado" };
  const f1 = levy(a, b, 1, nu, q, ap, ap, terminos), f2 = levy(b, a, 1, nu, q, ap, ap, terminos);
  return {
    bordeY: (x) => -valor(f1, "Vy", 1, nu, x, b), bordeX: (y) => -valor(f2, "Vy", 1, nu, y, a),
    cortanteY: (x) => -valor(f1, "Qy", 1, nu, x, b), cortanteX: (y) => -valor(f2, "Qy", 1, nu, y, a),
    R: 2 * Math.abs(valor(f1, "Mxy", 1, nu, 0, 0)),
  };
}

// Flexión pura: w con los momentos constantes, plano tangente nulo en (x0, y0)
export function flexionPura({ Mx, My, Mxy = 0 }, D, nu, x0 = 0, y0 = 0) {
  const k = D * (1 - nu ** 2);
  return {
    X: [constante, potencia(1, x0), potencia(2, x0)], Y: [constante, potencia(1, y0), potencia(2, y0)],
    C: [[0, 0, -(My - nu * Mx) / (2 * k)], [0, -Mxy / (D * (1 - nu)), 0], [-(Mx - nu * My) / (2 * k), 0, 0]],
  };
}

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

// ---------------------------------------------------------------------------
// Series de Fourier de senos en una dimensión (Tema 3)
// ---------------------------------------------------------------------------
export const PERFILES = {
  uniforme: { f: () => 1, b: (m) => (m % 2 ? 4 / (m * Math.PI) : 0) },
  triangular: { f: (t) => t, b: (m) => ((m % 2 ? 2 : -2) / (m * Math.PI)) },
  // carga 1 entre t = 0,3 y t = 0,5
  parche: { f: (t) => (t >= 0.3 && t <= 0.5 ? 1 : 0), b: (m) => (2 / (m * Math.PI)) * (Math.cos(0.3 * m * Math.PI) - Math.cos(0.5 * m * Math.PI)) },
  // parábola: su serie converge mucho antes porque es nula en los extremos
  parabola: { f: (t) => 4 * t * (1 - t), b: (m) => (m % 2 ? 32 / (m * Math.PI) ** 3 : 0) },
};
export const sumaSenos = (b, N, t) => { let s = 0; for (let m = 1; m <= N; m++) s += b(m) * Math.sin(m * Math.PI * t); return s; };
