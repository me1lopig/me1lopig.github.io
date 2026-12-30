// Motor de placas circulares y coronas (teoría de Kirchhoff). Mismo convenio que placas.js:
// z, carga y flecha positivas hacia abajo; momento positivo si tracciona la cara inferior.
// a es el radio exterior y b el interior (b = 0: placa maciza).
import { resolver } from "./placas.js";

// ---------------------------------------------------------------------------
// Flexión axisimétrica: w = q r⁴/(64D) + A + B ln(r/a) + C (r/a)² + E (r/a)² ln(r/a)
// ---------------------------------------------------------------------------
// ext: "apoyado", "empotrado" o "libre". int: "libre", "apoyado", "empotrado" o "rigido"
// (unido a un núcleo que baja sin girar, como un pilar).
// q: carga uniforme. P: carga total en el centro o, en una corona, repartida en el borde
// interior (libre o rígido). M: momento flector aplicado en el borde exterior apoyado o libre.
export function axisimetrica({ a, b = 0, D, nu, q = 0, P = 0, M = 0, ext = "apoyado", int = "libre" }) {
  const pi = Math.PI;
  // filas [A, B, C, E, término de carga] de w, w', Mr y Qr en un radio
  const W = (r) => { const s = r / a, l = Math.log(s || 1); return [1, s ? l : 0, s * s, s * s * l, (q * r ** 4) / (64 * D)]; };
  const W1 = (r) => { const s = r / a, l = Math.log(s || 1); return [0, s ? 1 / r : 0, (2 * s) / a, (s * (2 * l + 1)) / a, (q * r ** 3) / (16 * D)]; };
  const W2 = (r) => { const s = r / a, l = Math.log(s || 1); return [0, s ? -1 / r ** 2 : 0, 2 / a ** 2, (2 * l + 3) / a ** 2, (3 * q * r * r) / (16 * D)]; };
  const comb = (f, g, c, d) => f.map((v, i) => c * v + d * g[i]);
  const w1r = (r) => (r > 0 ? W1(r).map((v) => v / r) : [0, 0, 2 / a ** 2, 0, 0]);       // w'/r (en el centro, sin el logaritmo)
  const MR = (r) => comb(W2(r), w1r(r), -D, -D * nu), MT = (r) => comb(w1r(r), W2(r), -D, -D * nu);
  const Q = (r) => [0, 0, 0, r > 0 ? (-4 * D) / (a * a * r) : 0, (-q * r) / 2];
  const F = [], T = [], imponer = (fila, valor) => { F.push(fila.slice(0, 4)); T.push(valor - fila[4]); };
  if (ext === "apoyado") { imponer(W(a), 0); imponer(MR(a), M); }
  else if (ext === "empotrado") { imponer(W(a), 0); imponer(W1(a), 0); }
  else { imponer(MR(a), M); imponer(Q(a), 0); }
  if (b === 0) { imponer([0, 1, 0, 0, 0], 0); imponer([0, 0, 0, 1, 0], (P * a * a) / (8 * pi * D)); }
  else if (int === "libre") { imponer(MR(b), 0); imponer(Q(b), -P / (2 * pi * b)); }
  else if (int === "apoyado") { imponer(W(b), 0); imponer(MR(b), 0); }
  else if (int === "empotrado") { imponer(W(b), 0); imponer(W1(b), 0); }
  else { imponer(W1(b), 0); imponer(Q(b), -P / (2 * pi * b)); }
  const n = F.map((f) => Math.max(...f.map(Math.abs)));                     // filas de tamaño parecido
  const c = [...resolver(F.map((f, i) => f.map((v) => v / n[i])), T.map((v, i) => v / n[i])), 1];
  const ev = (f) => (r) => f(r).reduce((s, v, i) => s + v * c[i], 0);
  return { a, b, D, nu, ctes: c.slice(0, 4), w: ev(W), giro: ev(W1), Mr: ev(MR), Mt: ev(MT), Qr: ev(Q) };
}

// ---------------------------------------------------------------------------
// Carga antimétrica q = q1 (r/a) cos θ en placa maciza (viento, vuelco, gradiente hidrostático)
// ---------------------------------------------------------------------------
export function cargaLineal({ a, D, nu, q1, borde = "empotrado" }) {
  // R(r) = k (r⁵ + c3 a² r³ + c1 a⁴ r), w = R cos θ
  const k = q1 / (192 * a * D), c1 = borde === "empotrado" ? 1 : (7 + nu) / (3 + nu), c3 = -(1 + c1);
  const R = [(r) => k * (r ** 5 + c3 * a * a * r ** 3 + c1 * a ** 4 * r), (r) => k * (5 * r ** 4 + 3 * c3 * a * a * r * r + c1 * a ** 4), (r) => k * (20 * r ** 3 + 6 * c3 * a * a * r)];
  // (R'/r − R/r²) y su versión del torsor, simplificadas para que no fallen en r = 0
  const g = (r) => k * (4 * r ** 3 + 2 * c3 * a * a * r);
  return {
    w: (r, t) => R[0](r) * Math.cos(t), giro: (r, t) => R[1](r) * Math.cos(t),
    Mr: (r, t) => -D * (R[2](r) + nu * g(r)) * Math.cos(t), Mt: (r, t) => -D * (g(r) + nu * R[2](r)) * Math.cos(t),
    Mrt: (r, t) => D * (1 - nu) * g(r) * Math.sin(t),
  };
}

// ---------------------------------------------------------------------------
// Carga puntual P en r = xi, θ = 0, placa maciza empotrada (solución de Michell)
// ---------------------------------------------------------------------------
export function puntualExcentrica({ a, D, P, xi }) {
  const k = xi / a, c = (P * a * a) / (16 * Math.PI * D);
  return {
    w: (r, t) => { const x = r / a, d = x * x + k * k - 2 * x * k * Math.cos(t), e = 1 + x * x * k * k - 2 * x * k * Math.cos(t); return c * ((1 - x * x) * (1 - k * k) + (d > 1e-14 ? d * Math.log(d / e) : 0)); },
    MrBorde: (t) => (-P / (4 * Math.PI)) * ((1 - k * k) ** 2 / (1 + k * k - 2 * k * Math.cos(t))),
  };
}
