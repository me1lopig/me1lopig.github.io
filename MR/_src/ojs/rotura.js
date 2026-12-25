// Motor de cálculo del tema 3: criterios de rotura de la matriz rocosa (sin dependencias).
// Tensiones en MPa, compresión positiva; ángulos en grados. La resistencia a tracción se da en valor absoluto.
const G = Math.PI / 180;

// ---------- Mohr-Coulomb ----------
export const nphi = (fi) => (1 + Math.sin(fi * G)) / (1 - Math.sin(fi * G));
export function coulomb(c, fi) {
  const N = nphi(fi), sc = 2 * c * Math.sqrt(N);                                          // (3.4)
  return { c, fi, N, sc, st: (2 * c) / Math.sqrt(N), theta: 45 + fi / 2,                   // (3.5), (3.3)
           tau: (sn) => c + sn * Math.tan(fi * G), s1: (s3) => sc + N * s3 };             // (3.1), (3.2)
}
// Tensiones en un plano cuya normal forma un ángulo beta con σ1
export const enPlano = (s1, s3, beta) => ({ sn: (s1 + s3) / 2 + ((s1 - s3) / 2) * Math.cos(2 * beta * G), tau: ((s1 - s3) / 2) * Math.sin(2 * beta * G) });
// Forma con θ que aparece en las diapositivas (pág. 50)
export function s1Theta(c, fi, s3, th) { const t = Math.tan(fi * G), s = Math.sin(2 * th * G), k = Math.cos(2 * th * G); return (2 * c + s3 * (s + t * (1 - k))) / (s - t * (1 + k)); }

// ---------- Hoek-Brown para matriz ----------
export function hoek(sci, mi) {
  const s1 = (s3) => s3 + sci * Math.sqrt(Math.max(0, (mi * s3) / sci + 1));               // (3.6)
  const st = (sci / 2) * (Math.sqrt(mi * mi + 4) - mi);                                    // (3.8)
  const dif = (s3) => 1 + (mi * sci) / (2 * (s1(s3) - s3));                                // dσ1/dσ3
  // Punto de la envolvente de Mohr en contacto con el círculo de σ3
  const envolvente = (s3) => { const d = dif(s3), D = s1(s3) - s3, sn = s3 + D / (d + 1); return { sn, tau: (sn - s3) * Math.sqrt(d) }; };   // (3.9)
  const tangente = (s3) => { const d = dif(s3), fi = Math.asin((d - 1) / (d + 1)) / G, p = envolvente(s3); return { fi, c: p.tau - p.sn * Math.tan(fi * G) }; };
  return { sci, mi, s1, st, dif, envolvente, tangente, stCorte: sci / (0.81 * mi + 7) };   // corte de tracción de 2018 (3.10)
}
export const MOGI = 3.4;                                                                  // σ1 = 3,4 σ3
export const s3Mogi = (mi, sci) => { const k = MOGI - 1; return (sci * (mi + Math.sqrt(mi * mi + 4 * k * k))) / (2 * k * k); };

// c y φ equivalentes de Hoek-Brown entre la tracción y σ3max (Hoek y otros, 2002, con s = 1 y a = 0,5)
export function equivalente(sci, mi, s3max, a = 0.5, s = 1) {
  const n = s3max / sci, q = (s + mi * n) ** (a - 1), k = 6 * a * mi * q, p = (1 + a) * (2 + a);
  const fi = Math.asin(k / (2 * p + k)) / G;                                              // (3.12)
  return { fi, c: (sci * ((1 + 2 * a) * s + (1 - a) * mi * n) * q) / (p * Math.sqrt(1 + k / p)) };
}

// ---------- Ajuste de ensayos: datos = [{ s3, s1 }] ----------
export function regresion(x, y) {
  const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  const b = sxy / sxx; return { a: my - b * mx, b, r2: syy ? (sxy * sxy) / (sxx * syy) : 1 };
}
export function ajusteCoulomb(d) {
  const r = regresion(d.map((q) => q.s3), d.map((q) => q.s1));
  return { ...r, valido: r.a > 0 && r.b > 1, fi: Math.asin((r.b - 1) / (r.b + 1)) / G, c: r.a / (2 * Math.sqrt(r.b)) };
}
export function ajusteHoek(d) {                                                          // (3.11)
  const r = regresion(d.map((q) => q.s3), d.map((q) => (q.s1 - q.s3) ** 2)), sci = Math.sqrt(r.a);
  return { ...r, valido: r.a > 0 && r.b > 0, sci, mi: r.b / sci };
}

// ---------- Anisotropía: un plano débil (Jaeger, 1960) ----------
export function s1Debil(cj, fj, s3, beta) {                                              // (3.13)
  if (beta <= fj || beta >= 90) return Infinity;
  return s3 + (2 * (cj + s3 * Math.tan(fj * G))) / ((1 - Math.tan(fj * G) / Math.tan(beta * G)) * Math.sin(2 * beta * G));
}
export function anisotropa({ c, fi, cj, fj }, s3, beta) { const m = coulomb(c, fi).s1(s3), p = s1Debil(cj, fj, s3, beta); return { matriz: m, plano: p, s1: Math.min(m, p), porPlano: p < m }; }

// ---------- Ejercicios con datos aleatorios ----------
const entre = (rng, a, b, paso) => a + paso * Math.floor(rng() * (Math.round((b - a) / paso) + 1));
export function ejercicioEstado(rng = Math.random) {
  const c = entre(rng, 10, 35, 1), fi = entre(rng, 35, 55, 1), s3 = entre(rng, 2, 20, 1), m = coulomb(c, fi), rot = m.s1(s3), s1 = Math.round((rot * entre(rng, 0.55, 1.25, 0.1)) / 5) * 5;
  const p = enPlano(rot, s3, m.theta);
  return { ...m, s3, s1, rot, rompe: s1 >= rot, FS: rot / s1, ok: Math.abs(p.tau - m.tau(p.sn)) < 1e-9 * p.tau && Math.abs(s1Theta(c, fi, s3, m.theta) - rot) < 1e-9 * rot };
}
export function ejercicioDos(rng = Math.random) {
  let r; do { const h = hoek(entre(rng, 60, 180, 5), entre(rng, 10, 30, 1)), a = entre(rng, 5, 10, 1), b = entre(rng, 20, 30, 2), d = [{ s3: a, s1: Math.round(h.s1(a)) }, { s3: b, s1: Math.round(h.s1(b)) }];
    const k = ajusteCoulomb(d); r = { d, ...k, sc: k.a, real: h.s1(0), ok: k.valido && k.a > h.s1(0) }; } while (!r.ok); return r;
}
export function ejercicioHoek(rng = Math.random) {
  const sci = entre(rng, 40, 200, 5), mi = entre(rng, 7, 33, 1), s3 = Math.round(sci * entre(rng, 0.05, 0.4, 0.05)), h = hoek(sci, mi), t = h.tangente(s3);
  const m = coulomb(t.c, t.fi);
  return { sci, mi, s3, s1: h.s1(s3), st: h.st, stCorte: h.stCorte, ...t, limite: s3Mogi(mi, sci), ok: Math.abs(m.s1(s3) - h.s1(s3)) < 1e-7 * h.s1(s3) };
}
