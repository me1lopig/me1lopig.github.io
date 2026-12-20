// Consolidación y asientos (Tema 5). kPa, m, años salvo indicación.
// Asiento edométrico de una capa, con los tres casos según la preconsolidación
export function asientoCapa({ H, e0, Cc, Cs, s0, sp, ds }) {
  const sf = s0 + ds, p = Math.max(sp, s0), a = Math.min(sf, p), de1 = Cs * Math.log10(a / s0), de2 = sf > p ? Cc * Math.log10(sf / p) : 0;
  return { sf, de1, de2, de: de1 + de2, ef: e0 - de1 - de2, s: H * (de1 + de2) / (1 + e0), s1: H * de1 / (1 + e0), s2: H * de2 / (1 + e0), caso: p <= s0 * (1 + 1e-9) ? 1 : sf <= p ? 2 : 3 };   // (5.6) – (5.8)
}
// Solución de Terzaghi con sobrepresión inicial uniforme; Z = z/H desde la cara que drena
export function exceso(Z, T) { if (T <= 0) return 1; let s = 0; for (let m = 0; m < 200; m++) { const M = Math.PI * (2 * m + 1) / 2, e = Math.exp(-M * M * T); s += 2 / M * Math.sin(M * Z) * e; if (e < 1e-12) break; } return s; }   // (5.12)
export function gradoU(T) {
  if (T <= 0) return 0; if (T < 0.05) return Math.sqrt(4 * T / Math.PI);
  let s = 0; for (let m = 0; m < 100; m++) { const M = Math.PI * (2 * m + 1) / 2, e = Math.exp(-M * M * T); s += 2 / (M * M) * e; if (e < 1e-14) break; } return 1 - s;                          // (5.13)
}
export function factorT(U) { let a = 0, b = 10; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (gradoU(m) < U) a = m; else b = m; } return (a + b) / 2; }
export const factorTaprox = (U) => U <= 0.6 ? Math.PI / 4 * U * U : 1.781 - 0.933 * Math.log10(100 - 100 * U);   // (5.14)
// Drenes verticales: Barron con deformación vertical igual, sin zona alterada ni resistencia del dren
export const Fn = (n) => n * n / (n * n - 1) * Math.log(n) - (3 * n * n - 1) / (4 * n * n);                      // (5.18)
export const gradoRadial = (cr, t, D, d) => 1 - Math.exp(-8 * cr * t / (D * D) / Fn(D / d));                       // (5.17)
export const combinado = (Uv, Ur) => 1 - (1 - Uv) * (1 - Ur);                                                       // (5.19)
export const diametroDren = (a, b) => 2 * (a + b) / Math.PI;
export const influencia = (S, malla) => (malla === "cuadrada" ? 1.13 : 1.05) * S;

// ---- Asientos elásticos ----
export const formaEsquina = (n) => (Math.asinh(n) + n * Math.asinh(1 / n)) / Math.PI;                          // K de (5.21): s = K·q·B(1−ν²)/E, n = L/B ≥ 1
export function phi(m, n) {
  const t = Math.sqrt(1 + n * n + m * m);
  return { f1: (Math.log((t + n) / (t - n)) + n * Math.log((t + 1) / (t - 1))) / Math.PI, f2: m === 0 ? 0 : m / Math.PI * Math.atan(n / (m * t)) };
}
export function asientoZ(q, B, L, E, nu, z) { const { f1, f2 } = phi(z / B, L / B); return q * B / (2 * E) * ((1 - nu * nu) * f1 - (1 - nu - 2 * nu * nu) * f2); }   // (5.23), esquina
// Asiento en el centro de una zapata flexible sobre una capa de espesor H (Infinity: semiespacio)
export function asientoCentro(q, B, L, E, nu, H = Infinity) { const s = asientoZ(q, B / 2, L / 2, E, nu, 0); return 4 * (s - (Number.isFinite(H) ? asientoZ(q, B / 2, L / 2, E, nu, H) : 0)); }
export const asientoRigido = (q, B, L, E, nu) => q * Math.sqrt(B * L) * (1 - nu * nu) / (1.25 * E);               // (5.22)

const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
export function ejercicioAsiento(rng = Math.random) {
  const H = entre(rng, 2, 8, 0.5), e0 = entre(rng, 0.7, 1.4, 0.05), Cc = entre(rng, 0.2, 0.5, 0.01), Cs = Math.round(Cc / entre(rng, 5, 8, 1) * 1000) / 1000, s0 = entre(rng, 50, 120, 5), ocr = [1, 1.3, 1.8, 2.5][Math.floor(rng() * 4)], sp = Math.round(s0 * ocr), ds = entre(rng, 30, 100, 5);
  const d = { H, e0, Cc, Cs, s0, sp, ds }; return { ...d, ...asientoCapa(d) };
}
export function ejercicioTiempo(rng = Math.random) {
  const H = entre(rng, 4, 12, 1), doble = rng() < 0.5, cv = entre(rng, 0.5, 4, 0.5), s = entre(rng, 100, 500, 10), U = [0.5, 0.7, 0.8, 0.9][Math.floor(rng() * 4)], t = entre(rng, 1, 6, 1);
  const Hd = doble ? H / 2 : H, T = factorTaprox(U), T2 = cv * t / Hd ** 2, U2 = gradoU(T2);
  return { H, doble, cv, s, U, t, Hd, T, tU: T * Hd ** 2 / cv, T2, U2, st: U2 * s };
}
export function ejercicioElastico(rng = Math.random) {
  const B = entre(rng, 1.5, 4, 0.5), L = B * entre(rng, 1, 2, 0.5), q = entre(rng, 100, 250, 25), E = entre(rng, 10, 50, 5), nu = 0.3;
  const K = formaEsquina(L / B), c = K * q * B * (1 - nu * nu) / (E * 1000), r = asientoRigido(q, B, L, E * 1000, nu);
  return { B, L, n: L / B, q, E, nu, K, esq: 1000 * c, cen: 2000 * c, rig: 1000 * r, ok: 1000 * r <= 25 };
}
export function ejercicioDrenes(rng = Math.random) {
  const S = entre(rng, 1, 2, 0.1), malla = rng() < 0.5 ? "triangular" : "cuadrada", cv = entre(rng, 0.5, 2, 0.5), k = entre(rng, 2, 4, 1), cr = cv * k, t = entre(rng, 3, 9, 1), H = entre(rng, 8, 16, 2);
  const d = diametroDren(0.1, 0.004), D = influencia(S, malla), n = D / d, Tv = cv * t / 12 / (H / 2) ** 2, Uv = gradoU(Tv), Tr = cr * t / 12 / D ** 2, Ur = gradoRadial(cr, t / 12, D, d);
  return { S, malla, cv, cr, t, H, d, D, n, F: Fn(n), Tv, Uv, Tr, Ur, U: combinado(Uv, Ur) };
}
