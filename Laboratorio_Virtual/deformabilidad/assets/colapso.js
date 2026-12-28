/* Colapso en edómetro, NLT 254 y UNE 103406 · motor de cálculo, sin interfaz.
   Unidades: mm, kPa, min, humedades en %, densidades en Mg/m³. Asientos positivos al bajar. */
(() => {
'use strict';
const lg = Math.log10, DIA = 1440, ASIENTO = 5, REF = 200;     // presión de ajuste y presión del índice de referencia, en kPa
const AN = .12, SUCCION = 1.4, SRM = .92, FINAL = .95;         // anchura de la transición (ciclos log), efecto de la succión, Sr sin colapso y Sr tras inundar

/* Valores verosímiles, no medidos. El relleno y el terraplén son el mismo suelo, compactado de dos maneras.
   rm y wo: óptimo Próctor normal. e100: huecos del suelo saturado y normalmente consolidado a 100 kPa. cem: cementación natural. tau: minutos que tarda en mojarse */
const LIMO = {rhos: 2.68, rm: 1.85, wo: 13, Cc: .16, Cr: .025, e100: .47, cem: 0, tau: 9};
const SUELOS = {
  natural:   {nombre: 'Limo eólico de baja densidad, inalterado', corto: 'Limo natural', rhos: 2.68, rm: 1.75, wo: 15.5, Cc: .22, Cr: .02, e100: .54, cem: .35, tau: 4, w: 7, rhod: 1.40},
  relleno:   {nombre: 'Arcilla limosa mal compactada, seca y suelta', corto: 'Relleno flojo', ...LIMO, w: 9, rhod: 1.63},
  terraplen: {nombre: 'La misma arcilla limosa, en el óptimo Próctor normal', corto: 'Terraplén', ...LIMO, w: 13, rhod: 1.85}
};

function inicial({rhod, w, rhos}) { const e = rhos / rhod - 1; return {e, Sr: w / 100 * rhos / e}; }

/* Las dos curvas del «doble edómetro»: suelo con su humedad y suelo inundado. La inundada cede antes, en ps.
   La seca aguanta hasta pd gracias a la succión y a la cementación; después baja más deprisa y se acerca a la otra */
function curvas(q) {
  const i = inicial(q), eR = q.rhos / q.rm - 1, e100 = q.e100 + .5 * (i.e - eR); // un suelo compactado suelto conserva parte de su estructura abierta
  const lps = (e100 - i.e + 2 * q.Cc - q.Cr * lg(ASIENTO)) / (q.Cc - q.Cr), seco = Math.max(0, 1 - i.Sr / SRM);
  const ps = 10 ** lps, pd = 10 ** (lps + SUCCION * seco + q.cem * Math.min(1, 3 * seco));
  const f = (s, p) => AN * Math.log(1 + Math.exp((lg(s) - lg(p)) / AN));
  const mojado = s => i.e - q.Cr * lg(s / ASIENTO) - (q.Cc - q.Cr) * f(s, ps);
  const natural = s => Math.max(mojado(s), i.e - q.Cr * lg(s / ASIENTO) - (1.25 * q.Cc - q.Cr) * f(s, pd));
  return {...i, ps, pd, natural, mojado};
}
/* Potencial porcentual de colapso a una presión, en % de la altura inicial */
function potencial(q, s) { const c = curvas(q); return (c.natural(s) - c.mojado(s)) / (1 + c.e) * 100; }

/* Fórmulas del ensayo, con las alturas antes y después de inundar */
const Ic = (H0, h1, h2) => (h1 - h2) / H0 * 100, I = (h1, h2) => (h1 - h2) / h1 * 100;

/* Clasificación de la ASTM D5333 para el índice a 200 kPa, y límite del PG-3 */
const GRADOS = [[.1, 'Nulo'], [2, 'Ligero'], [6, 'Moderado'], [10, 'Moderado a severo'], [Infinity, 'Severo']], PG3 = 1;
const clase = v => GRADOS.find(([lim]) => v < lim)[1];

/* Compactación respecto al Próctor normal, y curva de compactación aproximada */
const compactacion = q => ({pc: q.rhod / q.rm * 100, dw: q.w - q.wo});
function proctor(q, w) { const x = (w - q.wo) / q.wo; return Math.min(q.rm * (1 - (x < 0 ? .55 : .9) * x * x), .97 * q.rhos / (1 + w / 100 * q.rhos)); }

function ensayo(q) {
  const c = curvas(q), n = q.n || 4, HORA = 60;
  const alt = e => q.H * (1 + e) / (1 + c.e);
  const dt = [];                         // escalones en seco, de 1 h
  let ant = ASIENTO;
  for (let k = 1; k <= n; k++) {
    const s = q.p * k / n, a = k === 1 ? q.H : dt[k - 2].h2, b = alt(c.natural(s));
    // casi todo el asiento en seco es inmediato; el resto sigue una exponencial
    dt.push({s1: ant, s2: s, h1: a, h2: b, e: c.natural(s), h: t => a - (a - b) * (t <= 0 ? 0 : t >= HORA ? 1 : .8 + .2 * (1 - Math.exp(-t / 10)) / (1 - Math.exp(-6)))}); ant = s;
  }
  const h1 = dt.at(-1).h2, h2 = alt(c.mojado(q.p)), av = t => t <= 0 ? 0 : (.93 * (1 - Math.exp(-((t / q.tau) ** 1.3))) + .07 * lg(1 + t / q.tau) / lg(1 + DIA / q.tau));
  const h = t => h1 - (h1 - h2) * av(t), ef = c.mojado(q.p), Srf = Math.max(FINAL, c.Sr);
  const r = {q, ...c, compactacion: compactacion(q), escalones: dt, HORA, h1, h2, av, h, e1: c.natural(q.p), ef, Srf, wf: Srf * ef / q.rhos * 100,
    Ic: Ic(q.H, h1, h2), I: I(h1, h2), alt};
  r.grado = clase(r.Ic); r.pg3 = r.Ic < PG3;
  let lo = 0, hi = DIA; for (let j = 0; j < 50; j++) { const m = (lo + hi) / 2; av(m) >= .9 ? hi = m : lo = m; } r.t90 = hi;
  return r;
}

const COL = {SUELOS, DIA, ASIENTO, REF, GRADOS, PG3, inicial, curvas, potencial, Ic, I, clase, compactacion, proctor, ensayo};
if (typeof module !== 'undefined') module.exports = COL; else window.COL = COL;
})();
