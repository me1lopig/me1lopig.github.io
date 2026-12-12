// Leyes de Hooke generalizadas y ecuaciones de Lamé (Tema 5). Tensiones en MPa, E en MPa.

export const MATERIALES = {
  "Acero": { E: 210000, nu: 0.30 },
  "Aluminio": { E: 70000, nu: 0.33 },
  "Hormigón": { E: 30000, nu: 0.20 },
  "Vidrio": { E: 70000, nu: 0.22 },
  "Madera (orientativo)": { E: 11000, nu: 0.30 },
  "Caucho (casi incompresible)": { E: 5, nu: 0.49 }
};

export function constantes(E, nu) {
  const G = E / (2 * (1 + nu));                          // (5.10)
  const lambda = (nu * E) / ((1 + nu) * (1 - 2 * nu));    // (5.12)
  const K = E / (3 * (1 - 2 * nu));                       // módulo volumétrico (complemento)
  return { E, nu, G, lambda, K };
}

// Hooke (5.3): tensiones → deformaciones (adimensionales)
export function hooke(s, E, nu) {
  const G = E / (2 * (1 + nu));
  return {
    ex: (s.sx - nu * (s.sy + s.sz)) / E,
    ey: (s.sy - nu * (s.sx + s.sz)) / E,
    ez: (s.sz - nu * (s.sx + s.sy)) / E,
    gxy: s.txy / G, gxz: s.txz / G, gyz: s.tyz / G
  };
}

// Lamé (5.13): deformaciones → tensiones
export function lame(d, E, nu) {
  const { G, lambda } = constantes(E, nu);
  const ev = d.ex + d.ey + d.ez;
  return {
    sx: lambda * ev + 2 * G * d.ex, sy: lambda * ev + 2 * G * d.ey, sz: lambda * ev + 2 * G * d.ez,
    txy: G * d.gxy, txz: G * d.gxz, tyz: G * d.gyz
  };
}

// Tensión plana (5.29) y deformación plana (5.18), (5.21)
export function tensionPlana(sx, sy, txy, E, nu) {
  const G = E / (2 * (1 + nu));
  return { ex: (sx - nu * sy) / E, ey: (sy - nu * sx) / E, ez: (-nu * (sx + sy)) / E, gxy: txy / G, sz: 0 };
}
export function deformacionPlana(sx, sy, txy, E, nu) {
  const G = E / (2 * (1 + nu));
  return { ex: (sx * (1 - nu) - nu * sy) / (2 * G), ey: (sy * (1 - nu) - nu * sx) / (2 * G), ez: 0, gxy: txy / G, sz: nu * (sx + sy) };
}

// Ejercicio aleatorio
const entero = (rng, min, max, paso = 1) => min + paso * Math.floor(rng() * (Math.floor((max - min) / paso) + 1));
export function ejercicioHooke(rng = Math.random) {
  const nombres = ["Acero", "Aluminio", "Hormigón"];
  const mat = nombres[Math.floor(rng() * nombres.length)];
  const { E, nu } = MATERIALES[mat];
  const esc = mat === "Hormigón" ? 1 : 10;
  const s = {
    sx: entero(rng, -12, 15) * esc, sy: entero(rng, -12, 15) * esc, sz: entero(rng, -12, 15) * esc,
    txy: entero(rng, -8, 8) * esc, txz: 0, tyz: 0
  };
  const d = hooke(s, E, nu);
  const ev = d.ex + d.ey + d.ez;
  const vuelta = lame(d, E, nu);
  const err = Math.max(...["sx", "sy", "sz", "txy"].map((k) => Math.abs(vuelta[k] - s[k])));
  return { mat, E, nu, s, d, ev, ...constantes(E, nu), err };
}
