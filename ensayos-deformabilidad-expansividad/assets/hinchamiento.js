/* Hinchamiento libre en edómetro, UNE 103601 · motor de cálculo, sin interfaz.
   Unidades: mm, kPa, min, coeficiente c en m²/año, densidades en Mg/m³. Hinchamiento positivo al subir. */
(() => {
'use strict';
const lg = Math.log10, DIA = 1440, ANO = 525600, PRESION = 10; // kPa, la que fija la norma
const LB = 62.428;                                             // Mg/m³ → lb/ft³

/* Valores verosímiles para cada suelo, no medidos. p1 y p2 son las dos probetas: [humedad %, densidad seca] */
const SUELOS = {
  baja:  {nombre: 'Arcilla limosa de plasticidad baja', corto: 'Poco expansiva', LL: 35, rhos: 2.70, c: .20, p1: [15, 1.80], p2: [15.4, 1.79]},
  media: {nombre: 'Arcilla de plasticidad media a alta', corto: 'Expansiva', LL: 50, rhos: 2.72, c: .09, p1: [17, 1.70], p2: [17.5, 1.69]},
  alta:  {nombre: 'Arcilla de plasticidad muy alta', corto: 'Muy expansiva', LL: 74, rhos: 2.75, c: .045, p1: [22, 1.60], p2: [22.4, 1.59]}
};

/* Estado de la probeta */
function inicial(rhod, w, rhos) { const e = rhos / rhod - 1; return {e, Sr: w / 100 * rhos / e}; }

/* Hinchamiento previsto, en %. Correlaciones de Vijayvergiya y Ghazzaly (1973), una con la humedad y otra con la
   densidad seca. Se toma su media geométrica para que cuenten las dos variables */
function potencial(LL, w, rhod) {
  const humedad = 10 ** ((.44 * LL - w + 5.5) / 12), densidad = 10 ** ((rhod * LB + .65 * LL - 130.5) / 19.5);
  return {humedad, densidad, S: Math.sqrt(humedad * densidad)};
}

/* Entrada de agua por las dos caras: misma ecuación que la consolidación */
function grado(T) {
  if (T <= 0) return 0;
  if (T < .05) return Math.sqrt(4 * T / Math.PI);
  let s = 0;
  for (let m = 0; m < 30; m++) { const M = Math.PI / 2 * (2 * m + 1); s += 2 / M ** 2 * Math.exp(-M * M * T); }
  return 1 - s;
}

/* Fracción del hinchamiento total: 88 % primaria, regida por la entrada de agua, y 12 % secundaria, más lenta */
function avance(q, t) {
  const Hd = q.H / 2, c = q.c * 1e6 / ANO, ts = 1.5 * .848 * Hd * Hd / c;
  return .88 * grado(c * t / Hd ** 2) + .12 * (1 - Math.exp(-t / ts));
}

/* Hipérbola t/ε = a + b·t ajustada por mínimos cuadrados. 1/b estima el hinchamiento final. El arranque no sigue
   la hipérbola, así que solo se usan las cuatro últimas lecturas */
function hiperbola(pts) {
  const v = pts.filter(([t, e]) => t > 0 && e > 0).slice(-4).map(([t, e]) => [t, t / e]), n = v.length;
  if (n < 3) return null;
  const X = v.reduce((s, [x]) => s + x, 0) / n, Y = v.reduce((s, [, y]) => s + y, 0) / n;
  const b = v.reduce((s, [x, y]) => s + (x - X) * (y - Y), 0) / v.reduce((s, [x]) => s + (x - X) ** 2, 0);
  return b > 0 ? {a: Y - b * X, b, max: 1 / b} : null;
}

const LECT = [.5, 1, 2, 4, 8, 15, 30, 60, 120, 240, 480, 1440];
function lecturas(t) { const r = LECT.filter(v => v <= t + 1e-9); for (let d = 2 * DIA; d <= t + 1e-9; d += DIA) r.push(d); return r; }

/* Clasificación habitual, adaptada de González de Vallejo, y límites del PG-3 para muestra remoldeada con Próctor normal */
const GRADOS = [[1, 'Baja'], [4, 'Baja a media'], [10, 'Media a alta'], [Infinity, 'Muy alta']];
const PG3 = [[3, 'Tolerable'], [5, 'Marginal'], [Infinity, 'No utilizable']];
const clase = (tabla, v) => tabla.find(([lim]) => v < lim)[1];

/* Las dos determinaciones se leen a la vez. Se paran cuando ninguna sube más de TOPE mm en un día */
const TOPE = .02, DIAS = 15;
function ensayo(q) {
  const probetas = q.probetas.map(([w, rhod]) => {
    const i = inicial(rhod, w, q.rhos), pot = potencial(q.LL, w, rhod), eps = t => pot.S * avance(q, t);
    const ef = i.e + pot.S / 100 * (1 + i.e), wf = Math.max(w, Math.max(.98, i.Sr) * ef / q.rhos * 100);
    return {w, rhod, ...i, ...pot, eps, dh: t => eps(t) / 100 * q.H, wt: t => w + (wf - w) * avance(q, t)};
  });
  let n = 1; while (n < DIAS && probetas.some(p => p.dh(n * DIA) - p.dh((n - 1) * DIA) > TOPE)) n++;
  const fin = n * DIA, pts = lecturas(fin);
  for (const p of probetas) {
    p.HL = p.eps(fin); p.dhf = p.dh(fin); p.wf = p.wt(fin);
    p.ef = p.e + p.HL / 100 * (1 + p.e); p.Srf = p.wf / 100 * q.rhos / p.ef; p.rhodf = p.rhod / (1 + p.HL / 100);
  }
  const HL = (probetas[0].HL + probetas[1].HL) / 2;
  let lo = 0, hi = fin; for (let j = 0; j < 60; j++) { const m = (lo + hi) / 2; probetas[0].eps(m) >= .9 * probetas[0].HL ? hi = m : lo = m; }
  return {q, probetas, fin, estable: n < DIAS || probetas.every(p => p.dh(fin) - p.dh(fin - DIA) <= TOPE), lecturas: pts, HL, t90: hi, dif: Math.abs(probetas[0].HL - probetas[1].HL) / HL * 100, grado: clase(GRADOS, HL), pg3: clase(PG3, HL)};
}

const HIN = {SUELOS, PRESION, DIA, TOPE, GRADOS, PG3, inicial, potencial, grado, avance, hiperbola, lecturas, clase, ensayo};
if (typeof module !== 'undefined') module.exports = HIN; else window.HIN = HIN;
})();
