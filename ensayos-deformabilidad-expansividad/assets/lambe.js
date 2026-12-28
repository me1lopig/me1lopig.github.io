/* Ensayo Lambe, UNE 103600 · motor de cálculo, sin interfaz. Usa los suelos de hinchamiento.js.
   Unidades: mm, N, MPa, min. El índice de hinchamiento es la presión a las 2 horas, incluida la carga inicial. */
(() => {
'use strict';
const HIN = typeof module !== 'undefined' ? require('./hinchamiento.js') : window.HIN;
const D = 70, H = 16, AREA = Math.PI * D * D / 4, F0 = 40, P0 = F0 / AREA, RIGIDEZ = 10, LECTURA = 120, PSF = 47.880259e-6; // PSF: lb/ft² → MPa

/* Los mismos suelos que en los ensayos de hinchamiento, con un límite plástico verosímil */
const SUELOS = {baja: {...HIN.SUELOS.baja, LP: 19}, media: {...HIN.SUELOS.media, LP: 23}, alta: {...HIN.SUELOS.alta, LP: 28}};

/* Preparación de la muestra: capas y golpes por capa */
const ESTADOS = {
  seco:   {nombre: 'Seco', humedad: '48 h al 50 % de humedad relativa', golpes: [7, 7, 8], curva: 'seco'},
  humedo: {nombre: 'Húmedo', humedad: '48 h al 100 % de humedad relativa', golpes: [4, 4, 4], curva: 'seco'},
  lp:     {nombre: 'Límite plástico', humedad: 'Con la humedad del límite plástico', golpes: [5], curva: 'lp'}
};

/* Ábaco: [cambio potencial de volumen, índice en MPa], leído a mano sobre la figura. La curva «lp» es a trazos por debajo de 2,5 */
const ABACO = {
  seco: [[0, .013], [1, .050], [2, .088], [3, .125], [4, .162], [5, .198], [6, .236], [7, .278], [7.5, .303], [8, .333], [8.5, .366], [8.9, .400]],
  lp: [[.5, 0], [1, .005], [1.5, .008], [2, .0095], [2.5, .0102], [3, .013], [3.5, .019], [4, .026], [4.5, .036], [5, .048], [5.5, .062], [6, .078], [6.5, .095], [7, .112], [7.5, .132], [7.85, .145]]
};
const GRADOS = [[2, 'No crítico'], [4, 'Marginal'], [6, 'Crítico'], [Infinity, 'Muy crítico']];
const clase = v => GRADOS.find(([lim]) => v < lim)[1];

/* Tabla de la guía de la FHA para muestras secas al aire: [índice de plasticidad, índice de hinchamiento en lb/ft², cambio potencial de volumen] */
const FHA = [[8.5, 775, .8], [10.7, 1075, 1.2], [12.7, 1375, 1.6], [14.6, 1675, 2], [17, 2025, 2.4], [19, 2350, 2.85], [21.5, 2675, 3.3], [23.8, 2975, 3.7], [25.5, 3200, 4], [28.5, 3600, 4.5], [30.8, 3925, 4.95], [33, 4225, 5.4], [35.3, 4525, 5.75], [37.1, 4725, 6], [40.4, 5125, 6.5], [43.4, 5425, 6.9], [46.6, 5850, 7.4], [50, 6225, 7.7]];

/* Interpolación lineal, con los tramos extremos prolongados */
function interp(t, x, i = 0, j = 1) {
  let k = t.findIndex(p => p[i] >= x); k = k < 0 ? t.length - 1 : Math.max(1, k);
  const a = t[k - 1], b = t[k]; return a[j] + (b[j] - a[j]) * (x - a[i]) / (b[i] - a[i]);
}
const cpv = (I, curva) => Math.max(0, interp(ABACO[curva], I, 1, 0)), indice = (v, curva) => Math.max(0, interp(ABACO[curva], v));
const indiceSeco = ip => P0 + Math.max(0, interp(FHA, ip)) * PSF; // la tabla descuenta la carga inicial
const plasticidad = I => interp(FHA, (I - P0) / PSF, 1, 0);

/* Un suelo tiene un único cambio potencial de volumen. El estado de humedad decide con qué curva se llega a él */
function ensayo(q) {
  const ip = q.LL - q.LP, T = q.T ?? LECTURA, k = q.k ?? RIGIDEZ, E = ESTADOS[q.estado], real = cpv(indiceSeco(ip), 'seco');
  const teorico = indice(real, E.curva), I2 = Math.max(P0, teorico);
  // a las 2 h se alcanza del 99 al 85 % de la presión final, menos cuanto más plástico es el suelo
  const u2 = .99 - .14 * Math.min(1, Math.max(0, (ip - 8) / 42)); let lo = .2, hi = 4;
  for (let j = 0; j < 50; j++) { const m = (lo + hi) / 2; HIN.grado(m) >= u2 ? hi = m : lo = m; }
  const T2 = hi, final = P0 + (I2 - P0) / u2, p = t => t <= 0 ? P0 : P0 + (final - P0) * HIN.grado(T2 * t / LECTURA);
  const F = t => p(t) * AREA, anillo = t => (F(t) - F0) / k / 1000; // acortamiento del anillo, en mm
  const I = p(T), v = cpv(I, E.curva);
  return {q, ip, T, k, E, real, final, p, F, anillo, I, fuerza: I * AREA, cpv: v, grado: clase(v), mudo: E.curva === 'lp' && teorico <= P0 * 1.02,
    tres: Object.fromEntries(Object.keys(ESTADOS).map(s => [s, Math.max(P0, indice(real, ESTADOS[s].curva))])), u2,
    lecturas: [...new Set([0, 1, 2, 5, 10, 30, 60, 120, 240, 480].filter(t => t < T).concat(T))].map(t => [t, F(t), anillo(t), p(t)])};
}

const LAM = {SUELOS, ESTADOS, ABACO, GRADOS, FHA, D, H, AREA, F0, P0, RIGIDEZ, LECTURA, PSF, clase, cpv, indice, indiceSeco, plasticidad, ensayo};
if (typeof module !== 'undefined') module.exports = LAM; else window.LAM = LAM;
})();
