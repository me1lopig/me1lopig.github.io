// Motor de cálculo del tema 7: resistencia y deformabilidad del macizo rocoso. Tensiones en MPa, módulos en GPa.
import { equivalente } from "./rotura.js";
const G = Math.PI / 180;

export function constantes({ mi, gsi, D = 0 }) {                                          // (7.2), (7.3) y (7.4)
  return { mb: mi * Math.exp((gsi - 100) / (28 - 14 * D)), s: Math.exp((gsi - 100) / (9 - 3 * D)), a: 0.5 + (Math.exp(-gsi / 15) - Math.exp(-20 / 3)) / 6 };
}
export function macizo({ sci, mi, gsi, D = 0 }) {
  const { mb, s, a } = constantes({ mi, gsi, D }), base = (s3) => Math.max(0, (mb * s3) / sci + s);
  const s1 = (s3) => s3 + sci * base(s3) ** a;                                            // (7.1)
  const dif = (s3) => 1 + a * mb * base(s3) ** (a - 1);                                   // dσ1/dσ3
  return { sci, mb, s, a, s1, dif, sc: sci * s ** a, st: (s * sci) / mb,                  // (7.5) y (7.6)
    cm: (sci * (mb + 4 * s - a * (mb - 8 * s)) * (mb / 4 + s) ** (a - 1)) / (2 * (1 + a) * (2 + a)) };   // (7.7)
}
export const s3max = (obra, cm, p) => cm * (obra === "túnel" ? 0.47 * (cm / p) ** -0.94 : 0.72 * (cm / p) ** -0.91);   // (7.8) y (7.9), p = γH en MPa
export function coulombEq(m, s3m) { const e = equivalente(m.sci, m.mb, s3m, m.a, m.s), k = Math.sin(e.fi * G), N = (1 + k) / (1 - k); return { ...e, s3m, sc: 2 * e.c * Math.sqrt(N), s1: (s3) => 2 * e.c * Math.sqrt(N) + N * s3 }; }   // (7.10) y (7.11)

// ---------- Módulo de deformación ----------
export const eHD = (Ei, gsi, D = 0) => Ei * (0.02 + (1 - D / 2) / (1 + Math.exp((60 + 15 * D - gsi) / 11)));   // (7.12), Hoek y Diederichs (2006)
export const eSimple = (gsi, D = 0) => (100 * (1 - D / 2)) / (1 + Math.exp((75 + 25 * D - gsi) / 11));         // (7.13)
export const e2002 = (sci, gsi, D = 0) => (1 - D / 2) * Math.sqrt(Math.min(1, sci / 100)) * 10 ** ((gsi - 10) / 40);   // (7.14)

// ---------- Ejercicios con datos aleatorios ----------
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1)), elige = (rng, l) => l[Math.floor(rng() * l.length)];
export function ejercicioMacizo(rng = Math.random) {
  const d = { sci: entre(rng, 30, 180, 10), mi: entre(rng, 7, 32, 1), gsi: entre(rng, 25, 75, 5), D: elige(rng, [0, 0, 0.5]) }, s3 = elige(rng, [0.5, 1, 2, 3]), m = macizo(d); return { ...d, ...m, s3, r: m.s1(s3) };
}
export function ejercicioEquivalente(rng = Math.random) {
  const d = { sci: entre(rng, 30, 150, 10), mi: entre(rng, 7, 30, 1), gsi: entre(rng, 30, 70, 5), D: 0 }, obra = elige(rng, ["túnel", "talud"]), H = obra === "túnel" ? entre(rng, 80, 400, 20) : entre(rng, 20, 80, 10), gamma = entre(rng, 25, 27, 1), m = macizo(d), p = (gamma * H) / 1000, s = s3max(obra, m.cm, p);
  const e = coulombEq(m, s), n = s / d.sci, q = (m.s + m.mb * n) ** (m.a - 1); return { ...d, m, obra, H, gamma, p, s3m: s, n, q, ...e };
}
export function ejercicioModulo(rng = Math.random) {
  const sci = entre(rng, 40, 180, 10), MR = entre(rng, 250, 600, 50), gsi = entre(rng, 25, 80, 5), D = elige(rng, [0, 0, 0.5, 0.7]), Ei = (MR * sci) / 1000; return { sci, MR, gsi, D, Ei, E: eHD(Ei, gsi, D) };
}
