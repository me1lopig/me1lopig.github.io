// El agua en el suelo (Tema 6). m, s, kPa, kN/m³; k en m/s.
import { GW } from "./suelos.js";
export const kConstante = (V, L, dh, A, t) => V * L / (dh * A * t);                               // (6.6)
export const kVariable = (a, L, A, t, h1, h2) => a * L / (A * t) * Math.log(h1 / h2);             // (6.7)
export const formaLefranc = (L, d) => 2 * Math.PI * L / Math.log(2 * L / d);                       // (6.9)
// Estratos [{d, k}]: permeabilidad equivalente horizontal y vertical
export function equivalente(c) { const d = c.reduce((s, x) => s + x.d, 0); return { d, kh: c.reduce((s, x) => s + x.k * x.d, 0) / d, kv: d / c.reduce((s, x) => s + x.d / x.k, 0) }; }   // (6.10), (6.11)
export const gradienteCritico = (gs) => (gs - GW) / GW;                                              // (6.18)

// ---- Funciones elípticas (k: módulo) ----
export function K(k) { let a = 1, b = Math.sqrt(1 - k * k); for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15 * a; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return Math.PI / (2 * a); }
function jacobi(u, k) {                              // sn, cn, dn reales por la media aritmético-geométrica
  const a = [1], c = [k]; let b = Math.sqrt(1 - k * k), n = 0;
  while (Math.abs(c[n]) > 1e-15 && n < 30) { a.push((a[n] + b) / 2); c.push((a[n] - b) / 2); b = Math.sqrt(a[n] * b); n++; }
  let f = 2 ** n * a[n] * u, g = f;
  for (; n > 0; n--) { g = f; f = (f + Math.asin(c[n] / a[n] * Math.sin(f))) / 2; }
  const s = Math.sin(f), d = Math.sqrt(1 - k * k * s * s); return [s, Math.cos(f), d];
}
// Números complejos [re, im]
const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], div = ([a, b], [c, d]) => { const q = c * c + d * d; return [(a * c + b * d) / q, (b * c - a * d) / q]; };
const raiz = ([a, b]) => { const r = Math.hypot(a, b), x = Math.sqrt((r + Math.abs(a)) / 2), y = x ? b / (2 * x) : 0; return a >= 0 ? [x, y] : [Math.abs(y), b >= 0 ? x : -x]; };
const ln = ([a, b]) => [Math.log(Math.hypot(a, b)), Math.atan2(b, a)], suma = (p, q) => [p[0] + q[0], p[1] + q[1]];

// Tablestaca de hinca s en un estrato de espesor T, con el terreno a la misma cota a los dos lados.
// Solución exacta: Z = tanh(πz/2T), W² = Z² + τ², W = τ·sn(u). Equipotenciales: Re u = cte; líneas de corriente: Im u = cte.
export function pantalla(s, T) {
  const m = Math.sin(Math.PI * s / (2 * T)), m1 = Math.cos(Math.PI * s / (2 * T)), tau = m / m1, Ka = K(m), Kb = K(m1);
  // punto del terreno (x, profundidad y) para u = a + ib
  const punto = (a, b) => {
    const [p, c, d] = jacobi(a, m), [p1, c1, d1] = jacobi(b, m1), q = c1 * c1 + (m * p * p1) ** 2;
    const W = [tau * p * d1 / q, tau * c * d * p1 * c1 / q], Z2 = mul(W, W); Z2[0] -= tau * tau;
    let Z = raiz(Z2); if (Z[1] < 0 || (Math.abs(Z[1]) < 1e-14 && Z[0] * a < 0)) Z = [-Z[0], -Z[1]];
    const L = ln(div([1 + Z[0], Z[1]], [1 - Z[0], -Z[1]])); return [L[0] * T / Math.PI, Math.abs(L[1]) * T / Math.PI];
  };
  // carga h/H en un punto (1: aguas arriba, x < 0; 0: aguas abajo), con la integral de Carlson R_F
  const carga = (x, y) => {
    const X = Math.PI * Math.abs(x) / (2 * T), Y = Math.PI * Math.min(y, T * (1 - 1e-12)) / (2 * T), q = Math.cosh(2 * X) + Math.cos(2 * Y), Z = [Math.sinh(2 * X) / q, Math.sin(2 * Y) / q];
    const t2 = mul(Z, Z).map((v) => v / (tau * tau)); t2[0] += 1; const t = raiz(t2); if (t[0] < 0) { t[0] *= -1; t[1] *= -1; }
    let A = [1 - t2[0], -t2[1]], B = [1 - m * m * t2[0], -m * m * t2[1]], C = [1, 0];
    for (let i = 0; i < 40; i++) { const a = raiz(A), b = raiz(B), c = raiz(C), l = suma(suma(mul(a, b), mul(b, c)), mul(c, a)); [A, B, C] = [A, B, C].map((v) => [(v[0] + l[0]) / 4, (v[1] + l[1]) / 4]); }
    const u = div(t, raiz(A)), r = Math.min(0.5, Math.max(0, 0.5 - Math.abs(u[0]) / (2 * Ka))); return x < 0 ? 1 - r : r;
  };
  return { m, Ka, Kb, f: Kb / (2 * Ka), salida: Math.PI / (4 * Ka * m * T), punto, carga };            // q = k·H·f (6.15); i_salida = H·salida (6.20)
}
// Líneas de la red: nd caídas y nf canales
export function red(s, T, nd, nf) {
  const p = pantalla(s, T), N = 70, Ka = p.Ka, Kb = p.Kb, eq = [], co = [], pl = (g) => Array.from({ length: N + 1 }, (_, i) => g(i / N)).filter((q) => q.every(Number.isFinite));
  for (let i = 1; i < nd; i++) { const a = Ka * (2 * i / nd - 1); eq.push(pl((v) => p.punto(a, Kb * Math.min(1 - 1e-9, Math.max(1e-9, v))))); }
  for (let j = 1; j < nf; j++) { const b = Kb * j / nf; co.push(pl((v) => p.punto(Ka * (2 * v - 1) * (1 - 1e-9), b))); }
  return { ...p, eq, co };
}
// Comprobación de Terzaghi: bloque de ancho s/2 junto a la pantalla. h media en su base, por Simpson
export function bloque(s, T, n = 20) { const p = pantalla(s, T); let a = 0; for (let i = 0; i <= n; i++) a += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * p.carga(i * s / 2 / n + 1e-9, s); return a / (3 * n); }

// Flujo vertical en una columna de altura L, con agua hw sobre ella. i > 0: ascendente
export function columna(L, gs, hw, i) { const s = GW * hw + gs * L, u = GW * (hw + L) + i * L * GW; return { s, u, se: s - u, ic: gradienteCritico(gs) }; }
// Presa homogénea (Schaffernak y Van Iterson): h nivel, d distancia del pie al arranque de la línea, al ángulo del talud
export function presa(h, d, al) { const r = al * Math.PI / 180, a = d / Math.cos(r) - Math.sqrt((d / Math.cos(r)) ** 2 - (h / Math.sin(r)) ** 2); return { a, f: a * Math.sin(r) * Math.tan(r) }; }   // (6.23), (6.24)

// Presa homogénea por su geometría: altura H, coronación b, taludes 1:m (aguas arriba) y 1:n (aguas abajo), agua h.
// Origen en el pie de aguas abajo, x hacia aguas arriba. La línea arranca a 0,3Δ de la orilla
export function presaSeccion({ H, b, m, n, h }) {
  const base = H * (m + n) + b, d = base - 0.7 * m * h, al = Math.atan(1 / n), p = presa(h, d, al * 180 / Math.PI), ya = p.a * Math.sin(al), xa = p.a * Math.cos(al);
  const y = (x) => x <= xa ? x / n : Math.sqrt(ya * ya + 2 * p.f * (x - xa));
  return { base, d, al: al * 180 / Math.PI, ...p, xa, ya, y, orilla: base - m * h };
}

const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
export function ejercicioPermeametro(rng = Math.random) {
  if (rng() < 0.5) { const D = entre(rng, 7.5, 10, 2.5), L = entre(rng, 10, 20, 1), dh = entre(rng, 10, 40, 5), t = entre(rng, 60, 300, 30), A = Math.PI * D * D / 4, k0 = entre(rng, 1, 9, 1) * 1e-2, V = Math.round(k0 * dh / L * A * t); return { tipo: "constante", D, L, dh, t, A, V, k: kConstante(V, L, dh, A, t) / 100 }; }
  const D = 10, L = entre(rng, 5, 12, 1), d = entre(rng, 0.4, 1, 0.2), h1 = entre(rng, 80, 120, 5), h2 = h1 - entre(rng, 20, 50, 5), t = entre(rng, 10, 120, 5), A = Math.PI * D * D / 4, a = Math.PI * d * d / 4;
  return { tipo: "variable", D, L, d, h1, h2, t, A, a, k: kVariable(a, L, A, t * 60, h1, h2) / 100 };
}
export function ejercicioEstratos(rng = Math.random) {
  const capas = [0, 1, 2].map(() => ({ d: entre(rng, 1, 5, 1), b: entre(rng, 1, 9, 1), e: -Math.floor(4 + rng() * 4) })).map((c) => ({ ...c, k: c.b * 10 ** c.e })), H = entre(rng, 1, 4, 0.5), r = equivalente(capas);
  return { capas, H, ...r, i: H / r.d, v: r.kv * H / r.d };
}
export function ejercicioFondo(rng = Math.random) {
  const D = entre(rng, 8, 14, 1), gs = entre(rng, 18, 20, 0.5), zw = entre(rng, 1, 3, 0.5), hw = D - zw, u = GW * hw, e = entre(rng, 3, D - 3, 0.5), t = D - e, FS = gs * t / u, emax = D - u / gs, ecte = D - u / (0.9 * gs);
  return { D, gs, zw, hw, u, e, t, FS, emax, ecte, estable: FS >= 1, cte: 0.9 * gs * t >= u };
}
export function ejercicioRed(rng = Math.random) {
  const Nf = entre(rng, 3, 5, 1), Nd = entre(rng, 8, 12, 1), H = entre(rng, 3, 8, 0.5), b = entre(rng, 1, 9, 1), e = -Math.floor(5 + rng() * 2), k = b * 10 ** e, l = entre(rng, 0.8, 2, 0.1), n = entre(rng, 3, Nd - 2, 1), z = entre(rng, 4, 9, 0.5), gs = entre(rng, 19, 21, 0.5), dh = H / Nd;
  const i = dh / l, ic = gradienteCritico(gs), h = H - n * dh; return { Nf, Nd, H, b, e, k, l, n, z, gs, dh, q: k * H * Nf / Nd, h, u: GW * (h + z), i, ic, FS: ic / i };
}
