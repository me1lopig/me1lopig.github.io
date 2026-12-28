/* Índice CBR, UNE 103502 · motor de cálculo, sin interfaz. Se carga después de proctor.js, de donde salen los suelos y las densidades.
   Unidades: g, cm³, mm, h, kN, humedades e hinchamientos en %, densidades en g/cm³. El azar entra siempre como función. */
(() => {
'use strict';
const P = typeof module !== 'undefined' ? require('./proctor.js') : window.PRO, {entre} = P;
const MOLDE = {D: 152.5, H: 177.8, disco: 50.8, h: 127, V: 2320, tara: 7120}, GOLPES = [15, 30, 60], F25 = 13.2, F5 = 20;
const LECTURAS = [0, .25, .5, .75, 1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10, 12.5], HORAS = [0, 24, 48, 72, 96], KG = [4.5, 6.75, 9, 13.5], VEL = 1.27;
/* La energía es la del Proctor de referencia con 60 golpes, y el 25 y el 50 % con 15 y 30 */
const TIPOS = {PN: {...P.TIPOS.PN, golpes: 60}, PM: {...P.TIPOS.PM, golpes: 60}};
const energia = (tipo, golpes) => P.energia(TIPOS[tipo], golpes, MOLDE.V);

/* Por suelo: e, puntos de compactación que se pierden al pasar de 60 a 15 golpes; c, CBR sumergido con la densidad máxima del modificado; k, lo que cambia ln(CBR) por cada 1 % de densidad; seco, cuántas veces mayor es sin sumergir;
   h, hinchamiento final en %; T, horas características; rel, relación entre el índice a 5 y a 2,5 mm; q, efecto de la sobrecarga. Valores verosímiles, no medidos */
const PAR = {
  limosa:   {e: 8, c: 32, k: .14, seco: 1.5, h: .35, T: 6, rel: .95, q: .10},
  media:    {e: 10, c: 14, k: .13, seco: 2.6, h: 2.2, T: 22, rel: .90, q: .05},
  plastica: {e: 12, c: 4, k: .07, seco: 4, h: 6.5, T: 34, rel: .86, q: .04},
  grava:    {e: 7, c: 80, k: .12, seco: 1.15, h: .08, T: 2, rel: 1.07, q: .12}
};
function incognita(r) { const s = P.incognita(r), a = s.PM[1] - 6; return {...s, cbr: {e: 7 + .4 * a, c: 85 * Math.exp(-.22 * a) * entre(r, .85, 1.15), k: entre(r, .10, .14), seco: 1.2 + .15 * a, h: .08 * Math.exp(.3 * a), T: 3 + 2 * a, rel: entre(r, .88, 1.05), q: .08}}; }
const suelo = k => ({...P.SUELOS[k], cbr: PAR[k]});
const visto = {}, referencia = (s, tipo) => { const k = tipo + s.PN + s.PM + s.sec + s.hum + s.G; return visto[k] ??= P.optimo(s, P.energia(P.TIPOS[tipo])); };

/* CBR que corresponde a una densidad */
const soporte = (s, rd, {kg = 4.5, sum = true} = {}) => s.cbr.c * Math.exp(s.cbr.k * (100 * rd / s.PM[0] - 100)) * (sum ? 1 : s.cbr.seco) * (1 + s.cbr.q * Math.log2(kg / 4.5));
/* Hinchamiento a las t horas: más con más densidad, y menos con más humedad de partida o más sobrecarga */
const hinchamiento = (s, m, t, kg = 4.5) => s.cbr.h * Math.exp(.05 * (100 * m.rd / s.PM[0] - 100) - .12 * (m.w - s.PM[1])) * (4.5 / kg) ** .3 * m.fh * (1 - Math.exp(-((t / s.cbr.T) ** .7)));

/* Un molde compactado con la humedad óptima. d y tau describen el mal contacto inicial del pistón, que curva el arranque */
function compactar(s, tipo, i, r) {
  const wo = referencia(s, tipo).w, w = wo + entre(r, -.3, .3), rd0 = referencia(s, tipo).rd * (1 - s.cbr.e / 100 * Math.log(60 / GOLPES[i]) / Math.log(4)) * (1 + .006 * (r() - .5));
  const total = Math.round(MOLDE.tara + rd0 * (1 + w / 100) * MOLDE.V), rho = (total - MOLDE.tara) / MOLDE.V, d = r() < .5 ? entre(r, .4, .9) : 0;
  return {golpes: GOLPES[i], w, total, rho, rd: rho / (1 + w / 100), E: energia(tipo, GOLPES[i]), d, tau: d / 3.5, fc: 1 + .12 * (r() - .5), fh: 1 + .12 * (r() - .5), lect: null, corr: null};
}
/* Que al menos uno de los tres moldes necesite la corrección, y al menos uno no */
function tres(s, tipo, r) { const m = [0, 1, 2].map(i => compactar(s, tipo, i, r)), n = m.filter(x => x.d).length; if (!n || n === 3) { const x = m[Math.floor(3 * r())]; x.d = n ? 0 : .8; x.tau = x.d / 3.5; } return m; }

/* Fuerza del pistón. Hipérbola que da el índice c a 2,5 o a 5 mm, desplazada si hay mal contacto */
function fuerza(c, rel, p, d = 0, tau = 0) {
  const R = F5 / F25 * rel, b = 5 * (R - 1) / (2 - R), A = F25 * c / 100 / Math.max(1, rel) * (2.5 + b) / 2.5, sp = u => tau * Math.log(1 + Math.exp(u / tau)), x = d ? sp(p - d) - sp(-d) : p;
  return A * x / (x + b);
}
const indice = (s, m, o) => soporte(s, m.rd, o) * m.fc;
/* Lecturas de la prensa, a 0,01 kN */
const penetrar = (s, m, o, r) => LECTURAS.map(p => [p, p ? Math.max(0, Math.round(100 * (fuerza(indice(s, m, o), s.cbr.rel, p, m.d, m.tau) * (1 + .008 * (r() - .5)))) / 100) : 0]);

/* Curva suave que pasa por las lecturas sin inventar máximos (cúbica monótona) */
function suave(L) {
  const n = L.length, h = [], q = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = L[i + 1][0] - L[i][0]; q[i] = (L[i + 1][1] - L[i][1]) / h[i]; }
  for (let i = 1; i < n - 1; i++) m[i] = q[i - 1] * q[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / q[i - 1] + (h[i] + 2 * h[i - 1]) / q[i]);
  m[0] = q[0]; m[n - 1] = q[n - 2];
  return x => { let i = 0; while (i < n - 2 && x > L[i + 1][0]) i++; const t = (x - L[i][0]) / h[i], a = t * t * (3 - 2 * t); return L[i][1] * (1 - a) + L[i + 1][1] * a + h[i] * t * (1 - t) * ((1 - t) * m[i] - t * m[i + 1]); };
}
/* Tangente en el punto de inflexión: la mayor pendiente entre lecturas alternas. Su corte con el eje es el nuevo origen */
function tangente(L) {
  let t = {m: -1}; for (let i = 1; i < L.length - 1 && L[i][0] <= 4; i++) { const m = (L[i + 1][1] - L[i - 1][1]) / (L[i + 1][0] - L[i - 1][0]); if (m > t.m) t = {m, p: L[i][0], F: L[i][1]}; }
  const o = t.p - t.F / t.m; return {...t, o, hace: o > .12};
}
function calcular(L, corregir) { const t = tangente(L), o = corregir && t.hace ? t.o : 0, f = suave(L), a = f(2.5 + o), b = f(5 + o), i25 = 100 * a / F25, i5 = 100 * b / F5; return {o, F25: a, F5: b, i25, i5, CBR: Math.max(i25, i5)}; }

/* Humedad tras la inmersión: casi saturado, con el volumen ya hinchado */
const absorbida = (s, m, h) => { const rd = m.rd / (1 + h / 100); return Math.max(m.w, 97 * (s.G / rd - 1) / s.G); };

/* CBR frente a densidad: mejor ajuste exponencial. pts: [densidad, CBR] */
function recta(pts) {
  if (pts.length < 2) return null; const n = pts.length, X = pts.map(p => p[0]), Y = pts.map(p => Math.log(p[1])), x0 = X.reduce((a, b) => a + b) / n, y0 = Y.reduce((a, b) => a + b) / n;
  const b = X.reduce((a, x, i) => a + (x - x0) * (Y[i] - y0), 0) / X.reduce((a, x) => a + (x - x0) ** 2, 0); return {f: x => Math.exp(y0 + b * (x - x0)), a: Math.min(...X), b: Math.max(...X)};
}
/* CBR mínimo del PG-3 para terraplenes, según los apuntes */
const EXIGE = {95: {zona: 'núcleo y cimiento', min: 3}, 100: {zona: 'coronación', min: 5}};

const CBR = {MOLDE, GOLPES, F25, F5, LECTURAS, HORAS, KG, VEL, TIPOS, PAR, EXIGE, energia, incognita, suelo, referencia, soporte, hinchamiento, compactar, tres, fuerza, indice, penetrar, suave, tangente, calcular, absorbida, recta};
if (typeof module !== 'undefined') module.exports = CBR; else window.CBR = CBR;
})();
