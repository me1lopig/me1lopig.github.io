// Teoremas energéticos (Tema 6). Unidades coherentes: kN, m, kN·m²; tensiones en MPa.

// Flecha en x de una viga biapoyada de luz L por una carga unidad en a (fórmulas clásicas,
// escritas por separado para x ≤ a y x ≥ a: la simetría f(x,a) = f(a,x) NO se impone).
export function flechaBiapoyada(x, a, L, EI) {
  const b = L - a;
  if (x <= a) return (b * x * (L * L - b * b - x * x)) / (6 * EI * L);
  return (a * (L - x) * (2 * L * x - x * x - a * a)) / (6 * EI * L);
}

// Energía específica de deformación (6.22), y su parte de volumen y de forma (6.29)-(6.31)
export function energiaEspecifica(s, E, nu) {
  const G = E / (2 * (1 + nu));
  const U0 = (s.sx ** 2 + s.sy ** 2 + s.sz ** 2 - 2 * nu * (s.sx * s.sy + s.sy * s.sz + s.sx * s.sz)) / (2 * E)
    + (s.txy ** 2 + s.txz ** 2 + s.tyz ** 2) / (2 * G);
  const Uvol = ((1 - 2 * nu) / (6 * E)) * (s.sx + s.sy + s.sz) ** 2;
  const Ufor = ((1 + nu) / (6 * E)) * ((s.sx - s.sy) ** 2 + (s.sy - s.sz) ** 2 + (s.sz - s.sx) ** 2)
    + (s.txy ** 2 + s.txz ** 2 + s.tyz ** 2) / (2 * G);
  return { U0, Uvol, Ufor };
}

// Voladizo de luz L con carga P y momento M en el extremo libre (Castigliano)
//   M(x) = −(P·x + M) con x medido desde el extremo libre
export function voladizo(P, M, L, EI) {
  const U = (P * P * L ** 3 / 3 + P * M * L * L + M * M * L) / (2 * EI);
  const delta = (P * L ** 3) / (3 * EI) + (M * L * L) / (2 * EI);    // ∂U/∂P
  const theta = (P * L * L) / (2 * EI) + (M * L) / EI;               // ∂U/∂M
  return { U, delta, theta };
}

// Viga empotrada-apoyada con carga uniforme q: energía en función de la reacción X del apoyo
//   M(x) = X·x − q·x²/2 (x desde el apoyo)
export function energiaApoyada(X, q, L, EI) {
  return (X * X * L ** 3 / 3 - X * q * L ** 4 / 4 + q * q * L ** 5 / 20) / (2 * EI);
}
export const reaccionMenabrea = (q, L) => (3 * q * L) / 8;

const entero = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
export function ejercicioVoladizo(rng = Math.random) {
  const L = entero(rng, 2, 6), P = entero(rng, 1, 10) * 5, M = entero(rng, -6, 6) * 5;
  const EI = entero(rng, 2, 9) * 5000;                      // kN·m²
  const r = voladizo(P, M, L, EI);
  // comprobación por diferencias finitas de ∂U/∂P y ∂U/∂M
  const h = 1e-3;
  const dP = (voladizo(P + h, M, L, EI).U - voladizo(P - h, M, L, EI).U) / (2 * h);
  const dM = (voladizo(P, M + h, L, EI).U - voladizo(P, M - h, L, EI).U) / (2 * h);
  return { L, P, M, EI, ...r, dP, dM };
}
