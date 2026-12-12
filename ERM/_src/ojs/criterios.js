// Criterios de agotamiento (Tema 7). Todas las tensiones equivalentes son
// funciones homogéneas de grado 1 de las tensiones principales: el criterio
// se cumple (zona elástica) mientras σeq < σe.

const abs = Math.abs;

export const CRITERIOS = [
  {id: "rankine", nombre: "Rankine-Lamé", color: "#8e44ad"},
  {id: "stvenant", nombre: "Saint-Venant", color: "#d68910"},
  {id: "tresca", nombre: "Tresca-Guest", color: "#c0392b"},
  {id: "beltrami", nombre: "Beltrami-Haigh", color: "#2c7a4b"},
  {id: "vonmises", nombre: "Von Mises-Hencky", color: "#1f6fb2"}
];

// Tensión equivalente de cada criterio para las principales [s1, s2, s3]
export function equivalente(id, [a, b, c], nu = 0.3) {
  switch (id) {
    case "rankine": return Math.max(abs(a), abs(b), abs(c));
    case "stvenant": return Math.max(abs(a - nu * (b + c)), abs(b - nu * (a + c)), abs(c - nu * (a + b)));
    case "tresca": return Math.max(abs(a - b), abs(b - c), abs(c - a));
    case "beltrami": return Math.sqrt(Math.max(0, a * a + b * b + c * c - 2 * nu * (a * b + b * c + a * c)));
    case "vonmises": return Math.sqrt(0.5 * ((a - b) ** 2 + (b - c) ** 2 + (c - a) ** 2));
  }
}

// Contorno en el plano (σ1, σ2) con σ3 = 0: barrido radial r(φ) = σe / σeq(dirección)
export function contornoPlano(id, se, nu = 0.3, n = 361) {
  const x = [], y = [];
  for (let i = 0; i < n; i++) {
    const f = 2 * Math.PI * i / (n - 1);
    const d = [Math.cos(f), Math.sin(f), 0];
    const r = se / equivalente(id, d, nu);
    x.push(r * d[0]); y.push(r * d[1]);
  }
  return {x, y};
}

// Base del plano π (perpendicular a la diagonal principal), con σ1 hacia abajo-izquierda,
// σ2 abajo-derecha y σ3 hacia arriba, como en las figuras del tema.
const s6 = Math.sqrt(6), s2 = Math.sqrt(2);
export const EJES_PI = {
  s1: [-Math.sqrt(3) / 2, -0.5],
  s2: [Math.sqrt(3) / 2, -0.5],
  s3: [0, 1]
};
// Proyección de las principales sobre el plano π, en las coordenadas 2D de EJES_PI.
// Un eje principal unitario se proyecta con longitud √(2/3) (7.23).
export function aPi([a, b, c]) {
  const k = Math.sqrt(2 / 3);
  return [k * (a * EJES_PI.s1[0] + b * EJES_PI.s2[0] + c * EJES_PI.s3[0]),
          k * (a * EJES_PI.s1[1] + b * EJES_PI.s2[1] + c * EJES_PI.s3[1])];
}
// Punto del espacio de tensiones a partir de σoct y de un vector (u, v) del plano π
export function desdePi(p, u, v) {
  // vectores unitarios del plano π en ejes principales
  const eu = [-1 / s2, 1 / s2, 0];            // horizontal: de σ1 hacia σ2
  const ev = [-1 / s6, -1 / s6, 2 / s6];      // vertical: hacia σ3
  return [0, 1, 2].map((i) => p + u * eu[i] + v * ev[i]);
}

// Sección del criterio con el plano π de nivel σoct = p: r(θ) por bisección.
// Devuelve null si el estado hidrostático (r = 0) ya está agotado.
export function seccionPi(id, se, p, nu = 0.3, n = 241) {
  if (equivalente(id, [p, p, p], nu) >= se) return null;
  const x = [], y = [];
  for (let i = 0; i < n; i++) {
    const t = 2 * Math.PI * i / (n - 1), cu = Math.cos(t), sv = Math.sin(t);
    let lo = 0, hi = 10 * se;
    for (let k = 0; k < 60; k++) {
      const m = 0.5 * (lo + hi);
      if (equivalente(id, desdePi(p, m * cu, m * sv), nu) < se) lo = m; else hi = m;
    }
    x.push(lo * cu); y.push(lo * sv);
  }
  return {x, y};
}

// τ de rotura en cortadura pura según cada criterio (en unidades de σe)
export function cortaduraPura(id, nu = 0.3) {
  return 1 / equivalente(id, [1, 0, -1], nu);
}

function entero(rng, a, b, paso) {
  const n = Math.floor((b - a) / paso) + 1;
  return a + paso * Math.floor(rng() * n);
}

// Ejercicio: tensión plana, comprobar con Tresca y Von Mises
export function ejercicioCriterios(rng = Math.random) {
  const sx = entero(rng, -120, 200, 10), sy = entero(rng, -120, 200, 10);
  let txy; do { txy = entero(rng, -100, 100, 10); } while (txy === 0);
  const se = [235, 275, 355][Math.floor(rng() * 3)];
  const C = (sx + sy) / 2, R = Math.hypot((sx - sy) / 2, txy);
  const s1 = C + R, s2 = C - R;
  const pr = [s1, s2, 0];
  const tr = equivalente("tresca", pr), vm = equivalente("vonmises", pr);
  const vmXY = Math.sqrt(sx * sx + sy * sy - sx * sy + 3 * txy * txy);   // (7.54) en función de σx, σy, τxy
  return {sx, sy, txy, se, C, R, s1, s2, tr, vm, vmXY, nTr: se / tr, nVm: se / vm};
}
