/* Límites de Atterberg · motor de cálculo, sin interfaz.
   Unidades: humedades en %, longitudes en mm, masas en g. El azar entra siempre como función, para poder repetir un ensayo. */
(() => {
'use strict';
const BETA = .121;                      // exponente de la fórmula de un solo punto, ASTM D4318
const CIERRE = 13, D0 = 8, DLP = 3;     // cierre de la ranura; diámetro inicial y de referencia del rollito
const DIF = 1.4, MINFALLOS = 3;         // diferencia admitida entre dos determinaciones del LP; intentos antes de declarar NP

/* Valores verosímiles, no medidos. np: no se puede formar el rollito, y LP solo sirve de referencia interna */
const SUELOS = {
  media:  {nombre: 'Arcilla de plasticidad media', LL: 42, LP: 20},
  alta:   {nombre: 'Arcilla muy plástica', LL: 74, LP: 28},
  limo:   {nombre: 'Limo de baja plasticidad', LL: 36, LP: 27},
  limoH:  {nombre: 'Limo de alta plasticidad', LL: 62, LP: 38},
  arena:  {nombre: 'Arena limosa', LL: 22, LP: 20, np: true}
};

/* Azar repetible y ruido normal */
function azar(semilla) { let a = semilla >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const entre = (r, a, b) => a + (b - a) * r();
function incognita(r) {
  if (r() < .12) return {...SUELOS.arena};
  const LL = Math.round(entre(r, 30, 85)), a = .73 * (LL - 20), u = .9 * (LL - 8);
  const IP = Math.round(Math.max(8, r() < .7 ? entre(r, a + 1, a + .5 * (u - a)) : entre(r, .6 * a, a - 1)));
  return {nombre: 'Muestra incógnita', LL, LP: LL - IP};
}

/* Límite líquido con la cuchara */
const golpes = (w, LL) => 25 * (LL / w) ** (1 / BETA);                       // golpes que cierran la ranura
const cierre = (n, N) => n <= .4 * N ? 0 : CIERRE * ((n / N - .4) / .6) ** 1.4; // longitud cerrada tras n golpes
const golpesHasta = N => Math.ceil(N - 1e-9);                                // primer golpe con el cierre completo
const unPunto = (w, N) => w * (N / 25) ** BETA;

/* Límite plástico con los rollitos: diámetro al que se desmorona un rollito con humedad w */
const rotura = (w, s) => s.np ? 5.6 + .05 * Math.abs(w - s.LP) : Math.min(D0, DLP * Math.exp(-3 * (w - s.LP) / (s.LL - s.LP)));
/* Qué indica una pasada. previo: el suelo ya había llegado a 3 mm en una pasada anterior */
function pasada(w, s, previo) {
  const dr = rotura(w, s), llega = dr <= DLP * 1.02;
  const rompe = dr >= DLP * .98, d = Math.max(dr, DLP);
  return {d, dr, llega, rompe, valida: rompe && (llega || previo), estado: !rompe ? 'humedo' : llega || previo ? 'fin' : 'seco'};
}

/* Pesadas: se redondea a 0,01 g, como la balanza, y la humedad sale de las lecturas redondeadas */
const cent = x => Math.round(x * 100) / 100;
function pesar(w, seco, r) {
  const tara = cent(entre(r, 18, 24)), real = Math.max(.5, w + .2 * normal(r)), m2 = cent(tara + seco), m1 = cent(tara + seco * (1 + real / 100));
  return {tara, m1, m2, agua: cent(m1 - m2), seco: cent(m2 - tara), w: (m1 - m2) / (m2 - tara) * 100};
}

/* Recta de fluidez w = a + b·log N, por mínimos cuadrados */
function fluidez(p) {
  if (p.length < 2) return null;
  const x = p.map(q => Math.log10(q.N)), y = p.map(q => q.w), n = p.length, mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
  const sx = x.reduce((a, v) => a + (v - mx) ** 2, 0); if (sx < 1e-6) return null;
  const b = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / sx, a = my - b * mx;
  return {a, b, LL: a + b * Math.log10(25), err: Math.sqrt(y.reduce((s, v, i) => s + (v - a - b * x[i]) ** 2, 0) / n)};
}
const util = p => p.N >= 15 && p.N <= 35;
/* Método multipunto de la ASTM D4318: un punto en cada intervalo, sin repetir punto */
const TRAMOS = [[25, 35], [20, 30], [15, 25]];
function reparto(p) {
  const N = p.filter(util).map(q => q.N), en = (n, [a, b]) => n >= a && n <= b;
  return N.some((a, i) => en(a, TRAMOS[0]) && N.some((b, j) => j !== i && en(b, TRAMOS[1]) && N.some((c, k) => k !== i && k !== j && en(c, TRAMOS[2]))));
}
function liquido(puntos) {
  const u = puntos.filter(util), recta = fluidez(u), completo = reparto(puntos) && !!recta && recta.b < 0;
  return {u, recta, completo, LL: completo ? Math.round(recta.LL) : null};
}
function plastico(dets) {
  if (!dets.length) return {completo: false, LP: null, dif: 0};
  const w = dets.map(d => d.w), dif = Math.max(...w) - Math.min(...w), media = w.reduce((a, b) => a + b) / w.length;
  return {media, dif, repetir: dets.length > 1 && dif > DIF, completo: dets.length > 1 && dif <= DIF, LP: dets.length > 1 && dif <= DIF ? Math.round(media) : null};
}

/* Carta de Casagrande para la fracción fina, SUCS */
const lineaA = LL => .73 * (LL - 20), lineaU = LL => .9 * (LL - 8);
const NOMBRES = {CL: 'arcilla de baja plasticidad', CH: 'arcilla de alta plasticidad', ML: 'limo de baja plasticidad', MH: 'limo de alta plasticidad', 'CL-ML': 'arcilla limosa'};
function clasifica(LL, IP) {
  if (LL >= 50) return IP >= lineaA(LL) ? 'CH' : 'MH';
  if (IP < 4 || IP < lineaA(LL)) return 'ML';
  return IP <= 7 ? 'CL-ML' : 'CL';
}
const consistencia = ic => ic < 0 ? 'Líquida' : ic < .25 ? 'Muy blanda' : ic < .5 ? 'Blanda' : ic < .75 ? 'Media' : ic <= 1 ? 'Dura' : 'Muy dura';

/* Ensayo completo hecho por el programa, para enseñar un ejemplo resuelto */
function ejemplo(s, r) {
  const puntos = [17, 22, 28, 33].map(o => { const w = s.LL * (25 / o) ** BETA, N = Math.min(35, Math.max(15, golpesHasta(golpes(w, s.LL) * Math.exp(.03 * normal(r))))); return {N, cierre: CIERRE, ...pesar(w, entre(r, 7, 10), r)}; });
  let dets = []; if (!s.np) do dets = [0, 1].map(() => ({...pesar(s.LP + entre(r, -.4, .4), entre(r, 5, 6.5), r), estado: 'fin'})); while (plastico(dets).repetir);
  return {puntos, dets, np: !!s.np};
}

const ATT = {BETA, CIERRE, D0, DLP, DIF, MINFALLOS, SUELOS, TRAMOS, NOMBRES, azar, normal, entre, incognita, golpes, cierre, golpesHasta, unPunto, rotura, pasada, pesar, fluidez, util, reparto, liquido, plastico, lineaA, lineaU, clasifica, consistencia, ejemplo};
if (typeof module !== 'undefined') module.exports = ATT; else window.ATT = ATT;
})();
