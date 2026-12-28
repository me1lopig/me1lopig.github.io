/* Permeabilidad con carga constante, con carga variable y con pared flexible, UNE-EN ISO 17892-11 · motor de cálculo, sin interfaz.
   Unidades: k y v en m/s, cargas en cm, alturas de probeta y diámetros en mm, áreas en cm², volúmenes en cm³, tiempos en s, presiones en kPa. El azar entra siempre como función. */
(() => {
'use strict';
/* k: a 20 °C y saturado. fino: necesita contrapresión para saturarse y se consolida con un gradiente alto. tur: pérdida por turbulencia. dmax: grano mayor, mm.
   rend: rendija que queda en la pared rígida, micras. exp: cuánto baja k con la tensión efectiva, k ∝ σ′^(−exp). K: rigidez del esqueleto, kPa. tau: tiempo de régimen transitorio, s.
   Valores verosímiles, no medidos, dentro de las bandas de la tabla D.28 del CTE */
const SUELOS = {
  grava:   {nombre: 'Grava limpia', k: 3e-2, D10: 1.7, dmax: 20, tur: .30, tono: '#b9a68a'},
  arena:   {nombre: 'Arena media limpia', k: 4e-4, D10: .21, dmax: 2, tur: .01, tono: '#dcb987'},
  limosa:  {nombre: 'Arena fina limosa', k: 7e-6, D10: .03, dmax: 1, tur: 0, tono: '#c79f68'},
  limo:    {nombre: 'Limo arcilloso', k: 3e-8, D10: .003, dmax: .4, tur: 0, fino: true, rend: 4, exp: .30, K: 9000, tau: 1100, tono: '#b08457'},
  arcilla: {nombre: 'Arcilla', k: 3e-10, D10: .0005, dmax: .2, tur: 0, fino: true, rend: 3, exp: .45, K: 5000, tau: 16000, tono: '#a5643f'}
};
const D = 100, A = Math.PI * (D / 20) ** 2, ALTURAS = [120, 60, 20], TUBOS = [4, 10, 25], CARGAS = [1, 2, 4, 6, 9, 12, 24, 60, 120], TIEMPOS = [10, 30, 120, 600, 3600, 21600, 86400];
const H0 = 100, H1 = 40, PROBETA = 1000, LIMITE = 7 * 86400;                                       // tubo de 100 a 40 cm, probeta de un litro, una semana como máximo
const SAT = {no: 'Sin saturar', flujo: 'Con agua desde abajo', contra: 'Con contrapresión'};
const area = d => Math.PI * (d / 20) ** 2;
function azar(semilla) { let a = semilla >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const entre = (r, a, b) => a + (b - a) * r();
function incognita(r) { const x = entre(r, -9.6, -2.2), k = 10 ** x, fino = k < 2e-7; return {nombre: 'Muestra incógnita', k, D10: Math.sqrt(k / .01) * 1.05, dmax: k > 3e-3 ? 10 : k > 1e-5 ? 2 : .4, tur: k > 3e-3 ? .2 : 0, fino, ...(fino ? {rend: 3, exp: k > 1e-8 ? .3 : .42, K: 6000, tau: 1100 + 14000 * Math.min(1, 1e-9 / k)} : {}), tono: fino ? '#a87650' : '#cfab78'}; }

/* Viscosidad del agua según Poiseuille. k crece al calentarse el agua, porque es menos viscosa */
const fluidez = T => 1 + .0337 * T + .00022 * T * T, corregir = (k, T, ref = 20) => k * fluidez(ref) / fluidez(T);
/* Grado de saturación conseguido y efecto en k: el aire atrapado cierra el paso */
const saturacion = (s, modo) => s.fino ? {no: .88, flujo: .94, contra: .995}[modo] : {no: .82, flujo: .98, contra: .995}[modo];
const efecto = Sr => ((Sr - .2) / .8) ** 3;
/* Gradiente máximo recomendado según k: tabla 1 de la norma. Por debajo de 1e-9 admite 30 o más */
const maximo = k => k > 1e-5 ? 1 : k > 1e-6 ? 2 : k > 1e-7 ? 5 : k > 1e-8 ? 10 : k > 1e-9 ? 20 : 30, pasa = (k, i) => k >= 1e-9 && i > maximo(k) * 1.001;
const cabe = (s, L) => L >= 6 * s.dmax;                                                            // la norma pide altura y diámetro de 6 granos como mínimo

/* Pared rígida: el agua que se cuela por la rendija equivale a sumar esta k. Ley cúbica del flujo entre dos placas, con agua a 20 °C */
const colada = g => 9790 / (12 * 1.002e-3) * (g * 1e-6) ** 3 * Math.PI * (D / 1000) / (A / 1e4), rendija = (s, r) => s.rend ? colada(s.rend * (1 + .12 * (r() - .5))) : 0;
/* k que muestra la probeta montada, con el gradiente i */
function real(s, m, i) { return s.k * fluidez(m.T) / fluidez(20) * efecto(saturacion(s, m.sat)) * (s.fino && pasa(s.k, i) ? Math.max(.5, 1 - .25 * Math.log10(i / maximo(s.k))) : 1) * (cabe(s, m.L) ? 1 : 1.35) + (m.fuga || 0) * fluidez(m.T) / fluidez(20); }
/* Velocidad de descarga: i = v/k + tur·(v/k)². Con tur = 0 es Darcy */
function velocidad(s, m, i) { const k = real(s, m, i), t = s.tur; return k * (t ? (Math.sqrt(1 + 4 * t * i) - 1) / (2 * t) : i); }

/* Carga constante: volumen recogido en t segundos. Probeta pequeña hasta 100 cm³, con 0,5 de lectura, y grande hasta un litro, con 5 */
function recoger(s, m, dh, t, r) {
  const i = dh * 10 / m.L, V0 = 100 * velocidad(s, m, i) * A * t * (1 + .02 * (r() - .5)), res = V0 <= 100 ? .5 : 5, V = Math.round(V0 / res) * res;
  if (V0 > PROBETA) return {dh, t, i, desborda: true, lleno: t * PROBETA / V0};
  return {dh, t, i, V, res, v: V / (A * t) / 100, k: V * (m.L / 10) / (dh * A * t) / 100, pobre: V < 10 * res};      // con menos de diez divisiones el error pasa del 5 %
}
/* Carga variable: lecturas del tubo entre 100 y 40 cm, o hasta una semana. El cronómetro va a 1 s y la regla a 1 mm */
function bajar(s, m, d, r) {
  const a = area(d), w = h => 100 * velocidad(s, m, h * 10 / m.L) * A / a; let t = 0; const camino = [[0, H0]];
  for (let h = H0, n = 600, q = (H0 - H1) / n, i = 0; i < n && t < LIMITE; i++) { t += q / w(h - q / 2); h -= q; camino.push([t, h]); }
  const fin = Math.min(t, LIMITE), en = x => { let i = 1; while (i < camino.length - 1 && camino[i][0] < x) i++; const [a0, b0] = camino[i - 1], [a1, b1] = camino[i]; return b0 + (b1 - b0) * Math.min(1, (x - a0) / (a1 - a0)); };
  const lect = fin < 12 ? [] : [0, 1, 2, 3, 4, 5, 6].map(j => { const x = Math.round(fin * j / 6); return [x, j ? Math.round(10 * en(Math.min(fin, Math.max(0, x + .6 * (r() - .5))))) / 10 : H0]; });
  return {fin, lect, rapido: fin < 12, lento: H0 - en(fin) < 5, i: H0 * 10 / m.L};
}
/* Recta por mínimos cuadrados de ln(h0/h) frente a t. Da la k con la temperatura del ensayo */
function pendiente(P) { const n = P.length, x = P.reduce((a, p) => a + p[0], 0) / n, y = P.reduce((a, p) => a + p[1], 0) / n, b = P.reduce((a, p) => a + (p[0] - x) * (p[1] - y), 0) / P.reduce((a, p) => a + (p[0] - x) ** 2, 0); return {b, c: y - b * x}; }
function variable(lect, m, d) { if (lect.length < 3) return null; const q = pendiente(lect.map(([t, h]) => [t, Math.log(H0 / h)])), h = lect.at(-1); return {...q, k: q.b * area(d) * (m.L / 10) / A / 100, dos: area(d) * (m.L / 10) / (A * h[0]) * Math.log(H0 / h[1]) / 100}; }
/* Recta v = k·i por el origen con todas las medidas. cae: cuánto baja k de la medida con menos gradiente a la de más */
function constante(med) {
  const M = med.filter(q => q.V > 0); if (!M.length) return null; const k = M.reduce((a, q) => a + q.v * q.i, 0) / M.reduce((a, q) => a + q.i ** 2, 0), O = [...M].sort((a, b) => a.i - b.i), cargas = new Set(M.map(q => q.dh)).size;
  return {k, cargas, completa: cargas >= 3, cae: 1 - O.at(-1).k / O[0].k, pobres: M.filter(q => q.pobre).length};
}
/* Pared flexible. Contrapresión para saturar: la de la tabla 1 de la ISO/TS 17892-11:2004, 60 kPa por cada 1 % que falta */
const SIG = [25, 50, 100, 200, 400], CONTRA = [0, 100, 200, 300, 400, 600], DP = [2, 5, 10, 20, 30, 50], REF = 50, BMIN = .95;
const deSr = (s, u0) => { const S0 = s.fino ? .94 : .98; return Math.min(1, S0 + u0 / 6000); };
/* Parámetro B de Skempton: compresibilidad del agua con aire frente a la del esqueleto */
function skempton(s, u0) { const Sr = deSr(s, u0), Cf = Sr / 2.2e6 + (1 - Sr) / (u0 + 101), n = s.fino ? .45 : .38; return 1 / (1 + n * (s.K || 40000) * Cf); }
const conTension = (s, sig) => s.k * (sig / REF) ** -(s.exp || .03), expulsa = (s, m) => (s.fino ? .035 : .008) * Math.log10(1 + m.sig / 10) * A * m.L / 10;
/* Carga constante entre dos buretas, con una diferencia de presión dp. Al principio entra más agua de la que sale. La membrana se despega si dp alcanza la tensión efectiva */
function flexible(s, m, dp, r) {
  const dh = dp / 9.79 * 100, i = dh * 10 / m.L, f = fluidez(m.T) / fluidez(20), suelta = dp >= m.sig;
  const k = conTension(s, m.sig) * f * efecto(deSr(s, m.u0)) * (s.fino && pasa(s.k, i) ? Math.max(.5, 1 - .25 * Math.log10(i / maximo(s.k))) : 1) + (suelta ? colada(12) * f : 0);
  const Q = 100 * k * i * A, tau = s.tau || 5, fin = Math.min(LIMITE, Math.max(5 * tau, 4 / Q)), Vs = .12 * Math.min(dp, 30) / 10 * (s.fino ? 1 : .2), red = v => Math.round(v * 20) / 20;
  if (fin < 40 || Q * fin > 100) return {dp, dh, i, rapido: true, fin: 100 / Q, suelta, lect: []};
  const lect = Array.from({length: 9}, (_, j) => { const t = Math.round(fin * j / 8), e = Vs * (1 - Math.exp(-t / tau)), q = Q * t; return [t, j ? red(q + e + .03 * (r() - .5)) : 0, j ? red(Math.max(0, q - e) + .03 * (r() - .5)) : 0]; });
  const U = lect.slice(-5), a = pendiente(U.map(l => [l[0], l[1]])).b, b = pendiente(U.map(l => [l[0], l[2]])).b, q = (a + b) / 2;
  return {dp, dh, i, fin, lect, suelta, Q: q, razon: b / a, estable: Math.abs(b / a - 1) < .25, k: q / (i * A) / 100};
}
const hazen = D10 => .01 * D10 ** 2;
/* Bandas orientativas del CTE DB SE-C, tabla D.28, según los apuntes */
const BANDAS = [['Arcilla', 1e-11, 1e-9], ['Arena fina, limo y mezclas', 1e-9, 1e-5], ['Arena limpia', 1e-5, 1e-2], ['Grava limpia', 1e-2, 1]];
const banda = k => k < 1e-9 ? 0 : k < 1e-5 ? 1 : k < 1e-2 ? 2 : 3;

const PER = {SUELOS, D, A, ALTURAS, TUBOS, CARGAS, TIEMPOS, H0, H1, PROBETA, LIMITE, SAT, BANDAS, area, azar, entre, incognita, fluidez, corregir, saturacion, efecto, maximo, pasa, cabe, real, velocidad, recoger, bajar, variable, constante, hazen, banda, SIG, CONTRA, DP, REF, BMIN, colada, rendija, deSr, skempton, conTension, expulsa, flexible};
if (typeof module !== 'undefined') module.exports = PER; else window.PER = PER;
})();
