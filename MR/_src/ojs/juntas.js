// Motor de cálculo del tema 4: resistencia al corte de las discontinuidades. Tensiones en MPa, ángulos en grados.
import { regresion } from "./rotura.js";
import { esclerometro } from "./rocas.js";
const G = Math.PI / 180, tan = (a) => Math.tan(a * G), atan = (v) => Math.atan(v) / G;
export const TOPE = 70;                                                                   // ángulo máximo de pico admitido por Barton

// ---------- Corte directo: d = [{ sn, tp, tr }] ----------
export function ajusteCorte(d) {
  const r = regresion(d.map((q) => q.sn), d.map((q) => q.tp));                            // (4.1)
  const xy = d.reduce((a, q) => a + q.sn * q.tr, 0), xx = d.reduce((a, q) => a + q.sn ** 2, 0);
  return { c: r.a, fp: atan(r.b), r2: r.r2, fr: atan(xy / xx), valido: r.b > 0 && r.a >= -1e-9 };   // (4.2): recta por el origen
}
// ---------- Patton: dientes de sierra ----------
export function patton({ fb, i, c, fr }) {
  const a = tan(fb + i), b = tan(fr), sT = a > b ? c / (a - b) : Infinity;                // (4.5)
  return { sT, tau: (s) => Math.min(s * a, c + s * b), sube: (s) => s < sT };             // (4.3) y (4.4)
}
// ---------- Barton ----------
export function barton({ jrc, jcs, fr }) {
  const libre = (s) => fr + jrc * Math.log10(jcs / s);
  const ang = (s) => s >= jcs ? fr : Math.min(TOPE, libre(s));                            // (4.6)
  const tau = (s) => s <= 0 ? 0 : s * tan(ang(s));
  const sMin = jrc > 0 ? jcs * 10 ** (-(TOPE - fr) / jrc) : 0;                            // por debajo manda el tope de 70°
  const tangente = (s) => {                                                              // (4.7) y (4.8)
    const t = tan(ang(s)), d = s >= jcs || s <= sMin ? t : t - (jrc / Math.LN10) * G * (1 + t * t), fi = atan(d);
    return { fi, c: tau(s) - s * d };
  };
  return { ang, tau, sMin, tangente, dil: (s) => (ang(s) - fr) / 2 };
}
export const residual = (fb, r, R) => fb - 20 + (20 * r) / R;                             // (4.9)
export const jcs = (r, gamma) => esclerometro(r, gamma);                                  // (4.10), igual que (1.10)
export const snMesa = (gamma, h, alfa) => (gamma / 1000) * h * Math.cos(alfa * G);         // γ en kN/m³, h en m, medido perpendicular a la junta
export const jrcMesa = (alfa, fr, JCS, sn) => (alfa - fr) / Math.log10(JCS / sn);         // (4.11)
export const escala = ({ jrc, jcs: J }, Ln, L0 = 0.1) => ({ jrc: jrc * (Ln / L0) ** (-0.02 * jrc), jcs: J * (Ln / L0) ** (-0.03 * jrc) });   // (4.12)

// ---------- Losa de espesor t sobre un plano de buzamiento b ----------
export function losa({ gamma, t, b, u = 0 }, junta) { const s = (gamma / 1000) * t * Math.cos(b * G), tau = (gamma / 1000) * t * Math.sin(b * G); return { s, tau, FS: s > u ? junta.tau(s - u) / tau : 0 }; }
export function uCritica(d, junta) { let a = 0, b = losa(d, junta).s; if (losa(d, junta).FS < 1) return 0; for (let k = 0; k < 80; k++) { const m = (a + b) / 2; if (losa({ ...d, u: m }, junta).FS > 1) a = m; else b = m; } return a; }

// ---------- Perfil sintético de 10 cm con un JRC dado (Tse y Cruden, 1979: JRC = 32,2 + 32,47·log Z2) ----------
export const z2 = (jrc) => 10 ** ((jrc - 32.2) / 32.47);
export function perfil(jrc, semilla = 7) {
  let s = semilla; const rng = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, on = Array.from({ length: 40 }, (_, k) => ({ k: k + 1, a: (k + 1) ** -1.35 * (0.6 + 0.8 * rng()), f: 2 * Math.PI * rng() }));
  const y = Array.from({ length: 201 }, (_, j) => on.reduce((v, o) => v + o.a * Math.sin((2 * Math.PI * o.k * j) / 200 + o.f), 0));
  let q = 0; for (let j = 1; j < 201; j++) q += ((y[j] - y[j - 1]) / 0.5) ** 2;
  const e = z2(jrc) / Math.sqrt(q / 200), m = y.reduce((a, b) => a + b, 0) / 201; return y.map((v, j) => [j * 0.5, (v - m) * e]);   // mm
}

// ---------- Ejercicios con datos aleatorios ----------
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
export function ejercicioPatton(rng = Math.random) {
  let r; do { const d = { fb: entre(rng, 26, 34, 1), i: entre(rng, 8, 20, 1), c: entre(rng, 0.4, 2, 0.1), fr: 0 }; d.fr = d.fb - entre(rng, 0, 3, 1); const m = patton(d), sn = entre(rng, 0.2, 6, 0.1); r = { ...d, sn, sT: m.sT, tau: m.tau(sn), sube: m.sube(sn), ok: m.sT < 8 && Math.abs(sn / m.sT - 1) > 0.15 }; } while (!r.ok); return r;
}
export function ejercicioBarton(rng = Math.random) {
  let r; do { const d = { jrc: entre(rng, 4, 16, 1), jcs: entre(rng, 30, 150, 5), fr: entre(rng, 24, 33, 1) }, sn = entre(rng, 0.1, 2, 0.1), Ln = entre(rng, 0.5, 3, 0.5), n = escala(d, Ln), a = barton(d), b = barton({ ...n, fr: d.fr }); r = { ...d, sn, Ln, n, a0: a.ang(sn), an: b.ang(sn), t0: a.tau(sn), tn: b.tau(sn), ok: a.ang(sn) < 69 }; } while (!r.ok); return r;
}
export function ejercicioCampo(rng = Math.random) {
  let r; do { const R = entre(rng, 40, 56, 1), q = R - entre(rng, 4, 14, 1), gamma = entre(rng, 25, 27, 0.5), fb = entre(rng, 28, 35, 1), alfa = entre(rng, 48, 72, 1), h = entre(rng, 0.05, 0.2, 0.05), fr = residual(fb, q, R), J = jcs(q, gamma), sn = snMesa(gamma, h, alfa), jrc = jrcMesa(alfa, fr, J, sn); r = { R, r: q, gamma, fb, alfa, h, fr, jcs: J, sn, jrc, ok: jrc > 2 && jrc < 14 }; } while (!r.ok); return r;
}
