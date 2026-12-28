/* Presión de hinchamiento en edómetro, UNE 103602 · motor de cálculo, sin interfaz. Usa hinchamiento.js.
   Unidades: mm, kPa, min, coeficiente c en m²/año, densidades en Mg/m³. */
(() => {
'use strict';
const HIN = typeof module !== 'undefined' ? require('./hinchamiento.js') : window.HIN;
const lg = Math.log10, DIA = 1440, ANO = 525600, REF = HIN.PRESION, KG = 98.0665; // 1 kg/cm² en kPa
const AJUSTE = 3, TOL = .01, RAPIDEZ = 3, QUIETO = .002; // carga de ajuste (kPa), tolerancia de la norma (mm) y c en descarga respecto a la primera inundación, y subida en un día (mm) que se da por nula

/* Presión de hinchamiento prevista, en kPa. Vijayvergiya y Ghazzaly (1973), con la misma media geométrica que el hinchamiento */
function prevista(LL, w, rhod) {
  const humedad = KG * 10 ** ((.44 * LL - w - .4) / 12), densidad = KG * 10 ** ((rhod * 62.428 + .65 * LL - 139.5) / 19.5);
  return {humedad, densidad, ph: Math.sqrt(humedad * densidad)};
}

const GRADOS = [[25, 'Baja'], [125, 'Baja a media'], [300, 'Media a alta'], [Infinity, 'Muy alta']];

/* Escalones de descarga: ph/2, ph/4… y el último en 10 kPa */
function escalones(ph) { const r = []; for (let p = ph / 2; p > REF * 1.25; p /= 2) r.push(p); if (ph > REF * 1.05) r.push(REF); return r; }

function ensayo(q) {
  const S = HIN.potencial(q.LL, q.w, q.rhod).S, P = prevista(q.LL, q.w, q.rhod), ph = P.ph, i = HIN.inicial(q.rhod, q.w, q.rhos);
  const K = S / lg(ph / REF);                                  // % por ciclo: la recta pasa por el hinchamiento libre a 10 kPa
  const area = Math.PI * q.D ** 2 / 4, tol = q.tol ?? TOL, pct = tol / q.H * 100, salto = 10 ** (pct / K);
  const pide = t => AJUSTE + (ph - AJUSTE) * HIN.avance(q, t);  // presión que anula el hinchamiento con el agua que ha entrado
  // cada vez que el comparador sube «tol» se añade carga hasta devolverlo a cero
  const cargas = [{t: 0, p: AJUSTE}];
  for (let p = AJUSTE * salto; p < ph * (1 - 1e-6) && cargas.length < 5000; p *= salto) {
    let lo = cargas.at(-1).t, hi = 60 * DIA; if (pide(hi) < p) break;
    for (let j = 0; j < 50; j++) { const m = (lo + hi) / 2; pide(m) >= p ? hi = m : lo = m; }
    cargas.push({t: hi, p});
  }
  // equilibrio: un día entero sin tener que añadir carga y con el comparador quieto
  const sube = n => q.H / 100 * K * lg(pide(n * DIA) / pide((n - 1) * DIA));
  const quieto = n => !cargas.some(c => c.t > (n - 1) * DIA && c.t <= n * DIA) && sube(n) < QUIETO;
  let n = 1; while (n < 20 && !quieto(n)) n++;
  const finCarga = n * DIA, usadas = cargas.filter(c => c.t <= finCarga), medida = usadas.at(-1).p;
  const aplicada = t => { let a = 0, b = usadas.length - 1; while (a < b) { const m = (a + b + 1) >> 1; usadas[m].t <= t ? a = m : b = m - 1; } return usadas[a].p; };
  const dial = t => q.H / 100 * K * lg(pide(t) / aplicada(t));  // mm
  // descarga: ε = K·log(ph/σ), con el agua entrando otra vez por las dos caras
  const filas = []; let e = dial(finCarga) / q.H * 100;
  let ant = medida;
  for (const s of escalones(medida)) {
    const meta = K * lg(pide(finCarga) / s), ini = e, U = t => HIN.grado(RAPIDEZ * q.c * 1e6 / ANO * t / (q.H / 2) ** 2);
    const f = {s1: ant, s2: s, ini, meta, U, eps: t => ini + (meta - ini) * U(t)}; f.fin = f.eps(DIA); e = f.fin; ant = s; filas.push(f);
  }
  return {q, ...i, S, ...P, K, area, tol, margen: 1 - 10 ** (-pct / K), // lo más que puede quedarse corta la medida
    cargas: usadas, finCarga, equilibrio: quieto(n), medida, fuerza: medida * area / 1000, pide, aplicada, dial, filas, grado: HIN.clase(GRADOS, medida),
    puntos: [[medida, dial(finCarga) / q.H * 100], ...filas.map(f => [f.s2, f.fin])]};
}

/* Hinchamiento bajo una presión dada, leído en la curva de descarga (interpolación en log σ) */
function bajo(r, s) {
  const p = r.puntos; if (s >= p[0][0]) return 0; if (s <= p.at(-1)[0]) return p.at(-1)[1];
  const j = p.findIndex(([x]) => x <= s), [a, u] = p[j - 1], [b, v] = p[j];
  return u + (v - u) * lg(a / s) / lg(a / b);
}

const PRE = {AJUSTE, TOL, DIA, REF, GRADOS, prevista, escalones, ensayo, bajo};
if (typeof module !== 'undefined') module.exports = PRE; else window.PRE = PRE;
})();
