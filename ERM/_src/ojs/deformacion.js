// Análisis de la deformación en el plano (Tema 3).
// Gradiente de desplazamientos  H = [[∂u/∂x, ∂u/∂y], [∂v/∂x, ∂v/∂y]]
// [M] = I + H (3.4) = I + [D] + [G] (3.20)

export function descomponer(H) {
  const [[ux, uy], [vx, vy]] = H;
  const ex = ux, ey = vy;
  const gxy = vx + uy;                 // (3.11)
  const wxy = 0.5 * (vx - uy);         // (3.14)
  const D = [[ex, gxy / 2], [gxy / 2, ey]];
  const G = [[0, -wxy], [wxy, 0]];
  return { ex, ey, gxy, wxy, D, G, alfa: vx, beta: uy };
}

export const aplicar = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
export const sumaM = (A, B) => A.map((f, i) => f.map((x, j) => x + B[i][j]));
export const I2 = [[1, 0], [0, 1]];

// Campos de desplazamientos de ejemplo: devuelven [u, v] y el gradiente en (x, y)
export const CAMPOS = {
  "Tracción en x (con Poisson)": {
    u: (x, y, a) => [a * x, -0.3 * a * y], H: (x, y, a) => [[a, 0], [0, -0.3 * a]]
  },
  "Cortante puro": {
    u: (x, y, a) => [a * y / 2, a * x / 2], H: (x, y, a) => [[0, a / 2], [a / 2, 0]]
  },
  "Cortante simple": {
    u: (x, y, a) => [a * y, 0], H: (x, y, a) => [[0, a], [0, 0]]
  },
  "Giro de sólido rígido": {
    u: (x, y, a) => [-a * y, a * x], H: (x, y, a) => [[0, -a], [a, 0]]
  },
  "Flexión pura": {
    // u = −κ·x·y, v = κ·x²/2 (viga a lo largo de x)
    u: (x, y, a) => [-a * x * y, a * x * x / 2], H: (x, y, a) => [[-a * y, -a * x], [a * x, 0]]
  },
  "Dilatación uniforme": {
    u: (x, y, a) => [a * x, a * y], H: (x, y, a) => [[a, 0], [0, a]]
  }
};

// Ejercicio aleatorio: campo polinómico 2D con coeficientes ×10⁻⁴
const entero = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
export function ejercicioCampo(rng = Math.random) {
  let c;
  do { c = Array.from({ length: 6 }, () => entero(rng, -5, 5)); } while (c.filter((k) => k !== 0).length < 4);
  const [a, b, d, e, f, g] = c;          // u = (a x² + b x y + d y)·1e-4,  v = (e x + f y² + g x y)·1e-4
  const x0 = entero(rng, -3, 3), y0 = entero(rng, -3, 3);
  const ux = 2 * a * x0 + b * y0, uy = b * x0 + d;
  const vx = e + g * y0, vy = 2 * f * y0 + g * x0;
  const r = descomponer([[ux, uy], [vx, vy]]);   // en unidades de 1e-4
  return { coef: { a, b, d, e, f, g }, x0, y0, ux, uy, vx, vy, ...r };
}

// ---------------------------------------------------------------------------
// Tema 4: roseta de 0°-45°-90° y deformaciones principales en el plano
// (mismas fórmulas que las tensiones con τ → γ/2)
// ---------------------------------------------------------------------------
export function ejercicioRoseta(rng = Math.random) {
  const e0 = entero(rng, -6, 12) * 50, e45 = entero(rng, -6, 12) * 50, e90 = entero(rng, -6, 12) * 50;  // µε
  const ex = e0, ey = e90, gxy = 2 * e45 - e0 - e90;           // de (4.23) con θ = 0°, 45°, 90°
  const C = (ex + ey) / 2, R = Math.sqrt(((ex - ey) / 2) ** 2 + (gxy / 2) ** 2);
  const th1 = (0.5 * Math.atan2(gxy, ex - ey) * 180) / Math.PI;
  const e1 = C + R, e2 = C - R;
  const ev = e1 + e2;                                           // en el plano (ε3 = 0 si deformación plana)
  // comprobación: εn(45°) con (4.23) debe devolver la lectura
  const t = Math.PI / 4;
  const e45calc = ex * Math.cos(t) ** 2 + (gxy / 2) * Math.sin(2 * t) + ey * Math.sin(t) ** 2;
  return { e0, e45, e90, ex, ey, gxy, C, R, e1, e2, th1, gmax: 2 * R, ev, e45calc };
}
