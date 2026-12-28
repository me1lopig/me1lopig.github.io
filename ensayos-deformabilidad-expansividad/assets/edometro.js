/* Ensayo edométrico de carga incremental · motor de cálculo, sin interfaz.
   Unidades: mm, kPa, min, cᵥ en m²/año, densidades en Mg/m³. Asientos y deformaciones positivos al comprimir. */
(() => {
'use strict';
const lg = Math.log10, DIA = 1440, GW = 9.81, ANO = 525600; // minutos de un día y de un año, γw en kN/m³
/* La alteración redondea la curva, adelanta el cambio de pendiente y tiende la rama virgen.
   an: anchura de la transición en ciclos log. fp, fc y fr: factores de σ′p, Cc y pendiente de recarga */
const CALIDAD = {buena: {an: .05, fp: 1, fc: 1, fr: 1}, media: {an: .09, fp: .78, fc: .94, fr: 1.3}, mala: {an: .14, fp: .55, fc: .87, fr: 1.7}};

/* Valores verosímiles para cada suelo, no medidos */
const SUELOS = {
  blanda: {nombre: 'Arcilla blanda, casi normalmente consolidada', corto: 'Arcilla blanda', w: 48, rho: 1.73, rhos: 2.70, Cc: .42, Cs: .06, sp: 60, cv: 1, ra: .04},
  sc:     {nombre: 'Arcilla firme sobreconsolidada', corto: 'Arcilla firme', w: 24, rho: 2.00, rhos: 2.72, Cc: .20, Cs: .035, sp: 200, cv: 2, ra: .03},
  limo:   {nombre: 'Limo arcilloso', corto: 'Limo arcilloso', w: 27, rho: 1.93, rhos: 2.68, Cc: .16, Cs: .02, sp: 120, cv: 15, ra: .02}
};

/* Estado inicial a partir de la humedad y las densidades */
function inicial({D, H, w, rho, rhos}) {
  const rhod = rho / (1 + w / 100), e0 = rhos / rhod - 1, A = Math.PI * D * D / 4;
  return {rhod, e0, A, Hs: H / (1 + e0), Sr: w / 100 * rhos / e0};
}

/* Rama de carga. Pendiente de recarga Cr que pasa a Cc de forma gradual alrededor de σ′p */
const virgen = (p, s) => 1 / (1 + Math.exp(-(lg(s) - lg(p.sp)) / p.an));
function eCarga(p, s) {
  const f = v => p.an * Math.log(1 + Math.exp((lg(v) - lg(p.sp)) / p.an));
  return p.e0 - p.Cr * lg(s / p.s0) - (p.Cc - p.Cr) * (f(s) - f(p.s0));
}

/* Terzaghi: grado medio y sobrepresión relativa. z/Hd va de 0 a 2 */
function grado(T) {
  if (T <= 0) return 0;
  if (T < .05) return Math.sqrt(4 * T / Math.PI);
  let s = 0;
  for (let m = 0; m < 30; m++) { const M = Math.PI / 2 * (2 * m + 1); s += 2 / M ** 2 * Math.exp(-M * M * T); }
  return 1 - s;
}
function exceso(z, T) {
  if (T <= 1e-6) return z <= 0 || z >= 2 ? 0 : 1;
  let s = 0;
  for (let m = 0; m < 200; m++) { const M = Math.PI / 2 * (2 * m + 1), x = Math.exp(-M * M * T); if (x < 1e-12) break; s += 2 / M * Math.sin(M * z) * x; }
  return Math.max(0, Math.min(1, s));
}

function bisecar(f, lo, hi) { for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; f(m) ? hi = m : lo = m; } return (lo + hi) / 2; }

/* Un escalón de 24 h: asiento (mm) = primaria · U(t) + secundaria */
function escalon(p, s1, s2, eIni, eMeta, carga) {
  const Hi = p.Hs * (1 + eIni), de = eIni - eMeta, C = Math.abs(de) / Math.abs(lg(s2 / s1));
  const V = carga ? virgen(p, Math.sqrt(s1 * s2)) : 0;
  const cv = p.cv * (1 + 3 * (1 - V)) * 1e6 / ANO;           // mm²/min; en recarga y descarga, hasta 4 veces mayor
  const Hd = (Hi + p.Hs * (1 + eMeta)) / 4, tp = 1.781 * Hd * Hd / cv, tc = 1.3 * Hd * Hd / cv; // tp: U = 99 %. tc: origen de la secundaria, U = 97 %
  // secundaria: recta de pendiente Cα en log t que arranca cerca del final de la primaria. En 24 h no pasa de un tercio
  // del asiento: con escalones pequeños, Cα/Cc constante dejaría sin sitio a la primaria
  const bruta = t => p.ra * C * lg(1 + (t / tc) ** 3) / 3, tope = Math.min(1, de / 3 / (bruta(DIA) || 1));
  const sec = t => carga ? tope * bruta(t) : 0, prim = de - sec(DIA);
  const s = t => p.Hs * (prim * grado(cv * t / Hd ** 2) + sec(t));
  const eFin = eIni - s(DIA) / p.Hs;
  return {s1, s2, carga, eIni, eFin, Hi, Hf: p.Hs * (1 + eFin), Hd, cv, tp, s, U: t => grado(cv * t / Hd ** 2), T: t => cv * t / Hd ** 2, total: s(DIA)};
}

/* Taylor, raíz del tiempo. La recta inicial se ajusta entre el 10 y el 50 % del asiento */
function taylor(f) {
  const g = Math.sign(f.total), x = {...f, s: t => g * f.s(t), total: g * f.total}; // en descarga la probeta sube
  const S = x.total, t1 = bisecar(t => x.s(t) >= .1 * S, 0, DIA), t2 = bisecar(t => x.s(t) >= .5 * S, 0, DIA);
  const a = Math.sqrt(t1), b = Math.sqrt(t2), m = (.4 * S) / (b - a), d0 = .1 * S - m * a, r = t => d0 + m / 1.15 * Math.sqrt(t);
  if (x.s(DIA) > r(DIA)) return null;
  const t90 = bisecar(t => x.s(t) <= r(t), t2, DIA), d90 = x.s(t90);
  return {m: g * m, d0: g * d0, t90, d90: g * d90, d100: g * (d0 + (d90 - d0) / .9), cv: .848 * x.Hd ** 2 / t90};
}

/* Casagrande, logaritmo del tiempo. Hace falta ver el tramo secundario dentro de las 24 h */
function logaritmo(x, ty = taylor(x)) {
  if (!x.carga || !ty || x.tp > DIA / 4) return null;
  const t1 = ty.t90 / 40, d0 = 2 * x.s(t1) - x.s(4 * t1), g = u => x.s(10 ** u), h = .01;
  let ui = 0, mi = 0;
  for (let u = lg(t1); u < lg(DIA); u += .01) { const m = (g(u + h) - g(u - h)) / (2 * h); if (m > mi) { mi = m; ui = u; } }
  const mf = (x.s(DIA) - x.s(DIA / 2)) / lg(2), uf = lg(DIA), u100 = (g(uf) - mf * uf - g(ui) + mi * ui) / (mi - mf), d100 = g(ui) + mi * (u100 - ui);
  if (mi < 2.4 * mf || u100 > uf - .3) return null;              // sin dos tramos claros no hay construcción
  const d50 = (d0 + d100) / 2, t50 = bisecar(t => x.s(t) >= d50, 0, DIA);
  return {t1, d0, d100, d50, t50, t100: 10 ** u100, ui, mi, di: g(ui), mf, df: g(uf), cv: .197 * x.Hd ** 2 / t50};
}

/* Límites de la curva edométrica. La construcción de Casagrande depende de la escala del dibujo,
   igual que a mano: se hace siempre sobre estos ejes, de 496 × 248 */
function limites(p, filas) {
  const s = [p.s0, ...filas.map(f => f.s2)], e = [p.e0, ...filas.map(f => f.eFin)], a = Math.min(...e), b = Math.max(...e), m = (b - a) * .08;
  return {x: [10 ** Math.floor(lg(Math.min(...s)) + 1e-9), Math.max(...s) * 1.35], y: [a - m, b + m]};
}
function preconsolidacion(p, filas) {
  const c = filas.filter(f => f.carga), L = limites(p, filas), k = (248 / (L.y[1] - L.y[0])) / (496 / lg(L.x[1] / L.x[0]));
  const e = u => eCarga(p, 10 ** u), h = .004, a = lg(p.s0) + .05, b = lg(c.at(-1).s2);
  let um = a, km = 0;
  for (let u = a; u <= b; u += .002) { const d1 = k * (e(u + h) - e(u - h)) / (2 * h), d2 = k * (e(u + h) - 2 * e(u) + e(u - h)) / h ** 2, q = -d2 / (1 + d1 * d1) ** 1.5; if (q > km) { km = q; um = u; } }
  const f1 = c.at(-2), f2 = c.at(-1), Cc = (f1.eFin - f2.eFin) / lg(f2.s2 / f1.s2);
  // sin puntos a los dos lados del cambio de pendiente no hay construcción posible
  if (um < a + .02 || virgen(p, f1.s2) < .9) return {Cc, valida: false};
  const mt = (e(um + h) - e(um - h)) / (2 * h), mb = Math.tan(Math.atan(k * mt) / 2) / k, em = e(um);
  const u = (f2.eFin + Cc * lg(f2.s2) - em + mb * um) / (mb + Cc);
  return {Cc, valida: true, sp: 10 ** u, ep: em + mb * (u - um), sm: 10 ** um, em, mt, mb};
}

function ensayo(q) {
  const k = CALIDAD[q.calidad] || CALIDAD.buena;
  const p = {...q, ...inicial(q), an: k.an, sp: q.sp * k.fp, Cc: q.Cc * k.fc, Cr: q.Cs * k.fr};
  let s = p.s0, e = p.e0;
  const filas = [];
  for (const v of p.cargas) { filas.push(escalon(p, s, v, e, eCarga(p, v), true)); s = v; e = filas.at(-1).eFin; }
  for (const v of p.descargas) { filas.push(escalon(p, s, v, e, e - p.Cs * lg(v / s), false)); s = v; e = filas.at(-1).eFin; }
  for (const f of filas) {
    f.eps = (p.H - f.Hf) / p.H * 100;
    f.Em = (f.s2 - f.s1) / ((f.eIni - f.eFin) / (1 + p.e0)) / 1000;  // MPa, deformación referida a H₀
    f.taylor = taylor(f); f.log = logaritmo(f, f.taylor);
    f.k = f.taylor ? f.taylor.cv / 60 * 1e-6 * GW / (f.Em * 1000) : NaN; // m/s
  }
  const d = filas.filter(f => !f.carga), Cs = d.length ? (d.at(-1).eFin - d[0].eIni) / lg(d[0].s1 / d.at(-1).s2) : NaN;
  return {p, q, filas, Cs, ...preconsolidacion(p, filas)};
}
const anual = cv => cv * ANO / 1e6;                                // mm²/min → m²/año

const EDO = {SUELOS, CALIDAD, DIA, inicial, eCarga, virgen, grado, exceso, taylor, logaritmo, limites, ensayo, anual};
if (typeof module !== 'undefined') module.exports = EDO; else window.EDO = EDO;
})();
