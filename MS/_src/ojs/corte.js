// Resistencia al corte (Tema 7). Tensiones en kPa, ángulos en grados; compresión positiva.
const rad = Math.PI / 180;
export const coulomb = (s, c, fi) => c + s * Math.tan(fi * rad);                                // (7.2)
export const sigma1Rotura = (s3, c, fi) => {                                                     // (7.8)
  const K = (1 + Math.sin(fi * rad)) / (1 - Math.sin(fi * rad));
  return s3 * K + 2 * c * Math.sqrt(K);
};
// Tensiones en un plano que forma un ángulo a con el plano principal mayor
export const enPlano = (s1, s3, a) => ({ s: (s1 + s3) / 2 + (s1 - s3) / 2 * Math.cos(2 * a * rad), t: (s1 - s3) / 2 * Math.sin(2 * a * rad) });
// Aprovechamiento: radio del círculo entre el radio del que toca la envolvente con el mismo centro
export const aprovechamiento = (s1, s3, c, fi) => (s1 - s3) / 2 / (c * Math.cos(fi * rad) + (s1 + s3) / 2 * Math.sin(fi * rad));

// Recta τ = c + σ·tanφ por mínimos cuadrados
export function ajusteCorte(pts) {
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  const m = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  const c = my - m * mx;
  const r2 = 1 - pts.reduce((a, p) => a + (p[1] - c - m * p[0]) ** 2, 0) / pts.reduce((a, p) => a + (p[1] - my) ** 2, 0);
  return { c, m, fi: Math.atan(m) / rad, r2 };
}
// Corte directo con datos propios. Si la recta da c < 0, se repite el ajuste obligando a pasar por el origen
export function corteDirecto(pts) {
  const r = ajusteCorte(pts); if (r.c >= 0) return { ...r, forzada: false };
  const m = pts.reduce((a, p) => a + p[0] * p[1], 0) / pts.reduce((a, p) => a + p[0] ** 2, 0), my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return { c: 0, m, fi: Math.atan(m) / rad, r2: 1 - pts.reduce((a, p) => a + (p[1] - m * p[0]) ** 2, 0) / pts.reduce((a, p) => a + (p[1] - my) ** 2, 0), cLibre: r.c, forzada: true };
}
// Ensayo UU en suelo saturado (B = 1), con c′ = 0. s0: tensión efectiva inicial de la muestra; celulas: presiones σ3.
// Todas las probetas rompen con las mismas tensiones efectivas: la presión de célula solo cambia u
export function ensayoUU(s0, fi, A, celulas) {
  const t = triaxialCU(s0, 0, fi, A);
  return { cu: t.cu, s3e: t.s3e, s1e: t.s1e, probetas: celulas.map((s3) => ({ s3, s1: s3 + t.q, u: s3 - t.s3e })) };
}
// c y φ a partir de dos círculos en rotura: senφ = (R2 − R1)/(C2 − C1)
export function dosCirculos([s3a, s1a], [s3b, s1b]) {
  const Ca = (s1a + s3a) / 2, Ra = (s1a - s3a) / 2, Cb = (s1b + s3b) / 2, Rb = (s1b - s3b) / 2;
  const sen = (Rb - Ra) / (Cb - Ca);
  return { Ca, Ra, Cb, Rb, sen, fi: Math.asin(sen) / rad, c: (Ra - Ca * sen) / Math.sqrt(1 - sen * sen) };
}
// Triaxial CU: s3 de célula, parámetro A en rotura. Δu = A·(σ1 − σ3), rotura en efectivas
export function triaxialCU(s3, c, fi, A) {
  const K = (1 + Math.sin(fi * rad)) / (1 - Math.sin(fi * rad));
  const q = (s3 * (K - 1) + 2 * c * Math.sqrt(K)) / (1 + A * (K - 1)), u = A * q;
  return { q, u, s1: s3 + q, s3e: s3 - u, s1e: s3 + q - u, cu: q / 2 };
}

const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
export function ejercicioCorte(rng = Math.random) {
  const c = entre(rng, 0, 25, 1), fi = entre(rng, 22, 38, 1), L = 60, A = L * L;            // caja de 60 mm
  const pts = [100, 200, 300].map((s) => {
    const t = coulomb(s, c, fi) * (1 + 0.03 * (rng() - 0.5));
    return { s, N: Math.round(s * A / 1000), T: Math.round(t * A / 1000) };                  // fuerzas en N
  }).map((p) => ({ ...p, sig: p.N * 1000 / A, tau: p.T * 1000 / A }));
  const r = ajusteCorte(pts.map((p) => [p.sig, p.tau]));
  if (r.c < 0) { r.c = 0; r.ajustada = true; }
  const sz = entre(rng, 80, 250, 10);
  return { L, A, pts, ...r, sz, tz: r.c + sz * r.m };
}
export function ejercicioTriaxial(rng = Math.random) {
  const c = entre(rng, 5, 25, 1), fi = entre(rng, 20, 33, 1), s3a = entre(rng, 50, 100, 10), s3b = s3a + entre(rng, 100, 200, 10);
  const qa = Math.round(sigma1Rotura(s3a, c, fi) - s3a), qb = Math.round(sigma1Rotura(s3b, c, fi) - s3b);
  const r = dosCirculos([s3a, s3a + qa], [s3b, s3b + qb]);
  const s3 = s3b + entre(rng, 50, 150, 10), s1 = sigma1Rotura(s3, r.c, r.fi);
  return { s3a, qa, s1a: s3a + qa, s3b, qb, s1b: s3b + qb, ...r, s3, s1, ok: Math.abs(aprovechamiento(s1, s3, r.c, r.fi) - 1) < 1e-9 };
}
// Triaxial CU de una arcilla normalmente consolidada (c = 0), con datos enteros medidos en rotura
export function ejercicioCU(rng = Math.random) {
  const s3 = entre(rng, 100, 400, 20), t = triaxialCU(s3, 0, entre(rng, 20, 32, 1), entre(rng, 0.6, 1, 0.05));
  const q = Math.round(t.q), u = Math.round(t.u), s1 = s3 + q, s3e = s3 - u, s1e = s1 - u, sen = q / (s1e + s3e);
  return { s3, q, u, s1, s3e, s1e, sen, fi: Math.asin(sen) / rad, cu: q / 2, A: u / q };
}
