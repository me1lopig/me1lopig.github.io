/* Granulometría por tamizado y sedimentación · motor de cálculo, sin interfaz.
   Unidades: tamaños en mm, masas en g, tiempos en min, profundidad en cm, temperatura en °C. El azar entra siempre como función. */
(() => {
'use strict';
const lg = Math.log10, W = 50, MIN_FINOS = 10;   // W: g de suelo seco en la probeta. Con menos del 10 % de finos no se sedimenta
const TAMICES = [63, 40, 20, 10, 5, 2, 1.25, .4, .16, .08];   // serie UNE de los apuntes: incluye 5 y 0,08, los que pide el SUCS
const MASAS = [100, 200, 500, 1000, 2000, 5000, 10000], LECTURAS = [2, 5, 15, 30, 60, 250, 1440];

/* Suelos: curva [tamaño, % que pasa], de fino a grueso. Valores verosímiles, no medidos */
const SUELOS = {
  grava:    {nombre: 'Grava arenosa', G: 2.65, np: true, curva: [[.002, .5], [.02, 1.5], [.08, 3], [.16, 6], [.4, 14], [1.25, 25], [2, 31], [5, 44], [10, 60], [20, 78], [40, 96], [63, 100]]},
  uniforme: {nombre: 'Arena de playa', G: 2.65, np: true, curva: [[.02, .3], [.08, 1], [.16, 5], [.2, 13], [.315, 50], [.4, 79], [.63, 97], [1.25, 100]]},
  salto:    {nombre: 'Mezcla de grava y arena fina', G: 2.66, np: true, curva: [[.02, 1], [.08, 2.5], [.16, 10], [.2, 20], [.315, 33], [.4, 37], [1.25, 39], [5, 41], [10, 60], [20, 88], [40, 100]]},
  limosa:   {nombre: 'Arena limosa', G: 2.66, np: true, LL: 22, curva: [[.001, 2], [.002, 4], [.006, 9], [.02, 17], [.063, 28], [.08, 31], [.16, 52], [.4, 83], [1.25, 95], [2, 97], [5, 100]]},
  arcillosa:{nombre: 'Grava arcillosa', G: 2.7, LL: 36, LP: 18, curva: [[.0005, 8], [.002, 13], [.006, 17], [.02, 21], [.063, 25], [.08, 26], [.16, 29], [.4, 34], [1.25, 41], [2, 45], [5, 55], [10, 69], [20, 86], [40, 100]]},
  arcilla:  {nombre: 'Arcilla de plasticidad media', G: 2.72, LL: 42, LP: 20, curva: [[.0005, 20], [.001, 28], [.002, 37], [.006, 53], [.02, 73], [.063, 91], [.08, 93], [.16, 97], [.4, 99], [1.25, 100]]}
};

function azar(semilla) { let a = semilla >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), entre = (r, a, b) => a + (b - a) * r();

/* Curva: % que pasa por un tamaño, y tamaño por el que pasa un %. Interpolan en escala logarítmica */
function pasa(c, d) {
  if (d <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) { const [a, p] = c[i - 1], [b, q] = c[i]; if (d <= b) return p + (q - p) * lg(d / a) / lg(b / a); }
  return 100;
}
function tamano(c, p) {
  for (let i = 1; i < c.length; i++) { const [a, u] = c[i - 1], [b, v] = c[i]; if (p >= u && p <= v && v > u) return 10 ** (lg(a) + (p - u) / (v - u) * lg(b / a)); }
  return null;
}
function coeficientes(c) { const [D10, D30, D60] = [10, 30, 60].map(p => tamano(c, p)); return {D10, D30, D60, Cu: D10 ? D60 / D10 : null, Cc: D10 ? D30 ** 2 / (D60 * D10) : null}; }

/* Masa mínima según D90, de la especificación ISO/TS 17892-4:2004. Entre dos filas se toma la mayor */
const MINIMOS = [[.5, 50], [1, 100], [4, 150], [6, 350], [8, 600], [16, 2500], [22.4, 5000], [31.5, 10000]];
const masaMinima = D90 => (MINIMOS.find(([d]) => D90 <= d) || MINIMOS.at(-1))[1];

/* Composición de la porción que se ensaya. Con pocos granos gruesos el azar pesa mucho: se cuentan con una ley de Poisson */
const grano = (d, G) => G * Math.PI / 6 * (d / 10) ** 3;
function poisson(m, r) { if (m > 60) return Math.max(0, Math.round(m + Math.sqrt(m) * normal(r))); let k = 0, p = r(); const L = Math.exp(-m); while (p > L) { k++; p *= r(); } return k; }
function porcion(s, masa, r) {
  const D = TAMICES, P = D.map(d => pasa(s.curva, d));
  const propio = D.map((d, i) => { const m = masa * ((i ? P[i - 1] : 100) - P[i]) / 100; if (m <= 0) return 0; const g = grano(i ? Math.sqrt(d * D[i - 1]) : d * 1.25, s.G), n = m / g; return n > 1e5 ? m : poisson(n, r) * g; });
  const finos = masa * P.at(-1) / 100, k = masa / (propio.reduce((a, b) => a + b, 0) + finos);
  return {masa, D, propio: propio.map(v => v * k), finos: finos * k};
}
/* Lavado sobre el último tamiz. Sin lavar, parte de los finos queda pegada a los granos */
function preparar(p, lavado) {
  const peso = p.propio.map((m, i) => m / Math.sqrt(p.D[i])), suma = peso.reduce((a, b) => a + b, 0) || 1, pegado = lavado ? 0 : .35 * p.finos;
  return {...p, lavado, grupos: p.propio.map((m, i) => m + pegado * peso[i] / suma), polvo: lavado ? .015 * p.finos : p.finos - pegado, ido: lavado ? .985 * p.finos : 0};
}
/* Lo retenido tras t minutos: al principio queda en cada tamiz parte de lo que debería pasar, sobre todo si su tamaño se acerca a la malla */
function agitar(q, t) {
  const f0 = .7 * Math.exp(-t / 2), D = [...q.D, .03], cae = [...q.grupos, q.polvo], ret = [];
  for (let i = 0; i < q.D.length; i++) { let m = cae[i]; for (let j = i + 1; j < cae.length; j++) { const f = f0 * (D[j] / D[i]) ** 2; m += f * cae[j]; cae[j] *= 1 - f; } ret.push(m); }
  return {ret, fondo: cae.at(-1)};
}
/* Criterio de parada de la ASTM D422: en un minuto pasa como mucho el 1 % de lo retenido en un tamiz */
function porMinuto(q, t) { const a = agitar(q, t).ret, b = agitar(q, t + 1).ret; return Math.max(...a.map((m, i) => (m - b[i]) / Math.max(m, .03 * q.masa))) * 100; }
const redondea = (m, masa) => masa > 2000 ? Math.round(m) : Math.round(m * 10) / 10;
function pesadas(q, t, r) { const a = agitar(q, t), f = m => Math.max(0, redondea(m * (1 - entre(r, .0005, .004)), q.masa)); return {ret: a.ret.map(f), fondo: f(a.fondo), tras: redondea(q.masa - q.ido, q.masa)}; }
function tabla(M, D, ret) { let ac = 0; return D.map((d, i) => { ac += ret[i]; return {d, ret: ret[i], acum: ac, pasa: 100 * (M - ac) / M}; }); }
/* Lo que debería sumar lo pesado es la masa que entró en los tamices */
const perdida = (tras, ret, fondo) => 100 * (tras - ret.reduce((a, b) => a + b, 0) - fondo) / tras;

/* Sedimentación con densímetro 152H */
const viscosidad = T => 2.414e-5 * 10 ** (247.8 / (T + 133.15));                 // Pa·s, agua
const K = (G, T) => Math.sqrt(30 * viscosidad(T) * 10 / (980 * (G - 1)));        // D = K·√(L/t), con D en mm, L en cm y t en min
const alfa = G => G * 1.65 / ((G - 1) * 2.65), prof = R => 16.3 - .164 * R;
const blanco = (T, disp) => (disp ? 4.5 : 0) - .22 * (T - 20);                   // lectura en la probeta sin suelo
/* % de los finos por debajo de d. Sin dispersante, las arcillas se agrupan en flóculos que caen como granos de limo */
function finos(s, d, corte, disp) { const p = 100 * Math.min(1, pasa(s.curva, d) / pasa(s.curva, corte)); return disp ? p : p * Math.min(1, (d / .035) ** .9); }
function lectura(s, {t, T, disp, corte}, r) {
  const k = K(s.G, T), a = alfa(s.G), R0 = blanco(T, disp); let R = 25;
  for (let i = 0; i < 60; i++) R = .5 * R + .5 * (finos(s, k * Math.sqrt(prof(R) / t), corte, disp) * W / (100 * a) + R0);
  R = Math.round((R + (r ? entre(r, -.3, .3) : 0)) * 2) / 2; const L = prof(R), Rc = R - R0;
  return {t, R, R0, Rc, L, D: k * Math.sqrt(L / t), P: Math.min(100, Math.max(0, 100 * a * Rc / W))};
}

/* Une las dos partes. F: % que pasa por el último tamiz */
function curva(filas, sed) {
  const F = filas.at(-1).pasa, c = [...sed.map(l => [l.D, l.P * F / 100]), ...filas.map(f => [f.d, f.pasa])].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < c.length; i++) c[i][1] = Math.max(c[i][1], c[i - 1][1]);
  return c;
}

/* Clasificación: las mismas reglas que el tema 2 de los apuntes */
const lineaA = LL => .73 * (LL - 20);
function carta(LL, IP) { const e = IP >= lineaA(LL); if (LL >= 50) return e ? 'CH' : 'MH'; if (IP < 4 || !e) return 'ML'; return IP > 7 ? 'CL' : 'CL-ML'; }
function sucs({p4, p200, Cu, Cc, LL, IP}) {
  if (p200 >= 50) return carta(LL, IP);
  const grava = 100 - p4 > (100 - p200) / 2, L = grava ? 'G' : 'S', g = L + (Cu >= (grava ? 4 : 6) && Cc >= 1 && Cc <= 3 ? 'W' : 'P');
  if (p200 < 5) return g;
  const f = carta(LL, IP);
  if (p200 > 12) return f === 'CL-ML' ? L + 'C-' + L + 'M' : L + (f[0] === 'C' ? 'C' : 'M');
  return g + '-' + L + (f[0] === 'C' ? 'C' : 'M');
}
function indiceGrupo(F, LL, IP, solo) { const b = .01 * (F - 15) * (IP - 10); return Math.max(0, Math.round(solo ? b : (F - 35) * (.2 + .005 * (LL - 40)) + b)); }
function aashto({p10, p40, p200, LL, IP, np = false}) {
  const ip = np ? 0 : IP, ll = np ? 0 : LL;
  if (p200 <= 35) {
    if (p10 <= 50 && p40 <= 30 && p200 <= 15 && ip <= 6) return {grupo: 'A-1-a', IG: 0};
    if (p40 <= 50 && p200 <= 25 && ip <= 6) return {grupo: 'A-1-b', IG: 0};
    if (p40 > 50 && p200 <= 10 && np) return {grupo: 'A-3', IG: 0};
    return {grupo: 'A-2-' + (ip <= 10 ? (ll <= 40 ? 4 : 5) : (ll <= 40 ? 6 : 7)), IG: ip <= 10 ? 0 : indiceGrupo(p200, ll, ip, true)};
  }
  const IG = np ? 0 : indiceGrupo(p200, ll, ip);
  if (ip <= 10) return {grupo: ll <= 40 ? 'A-4' : 'A-5', IG};
  return {grupo: ll <= 40 ? 'A-6' : ip <= ll - 30 ? 'A-7-5' : 'A-7-6', IG};
}
const N1 = {GW: 'grava bien graduada', GP: 'grava mal graduada', GM: 'grava limosa', GC: 'grava arcillosa', 'GC-GM': 'grava limo-arcillosa', SW: 'arena bien graduada', SP: 'arena mal graduada', SM: 'arena limosa', SC: 'arena arcillosa', 'SC-SM': 'arena limo-arcillosa', CL: 'arcilla de baja plasticidad', ML: 'limo de baja plasticidad', 'CL-ML': 'arcilla limosa', CH: 'arcilla de alta plasticidad', MH: 'limo de alta plasticidad'};
const nombre = s => N1[s] || N1[s.split('-')[0]] + ', con finos ' + (s.endsWith('C') ? 'arcillosos' : 'limosos');

/* Todo lo que se deduce de una curva. lim: {LL, LP} o {np: true}; hace falta si pasa el 5 % o más */
function clasifica(c, lim) {
  const p4 = pasa(c, 5), p10 = pasa(c, 2), p40 = pasa(c, .4), p200 = pasa(c, .08), k = coeficientes(c), falta = p200 >= 5 && !lim, np = lim ? !!lim.np : p200 < 5;
  const LL = np || !lim ? 0 : lim.LL, IP = np || !lim ? 0 : lim.LL - lim.LP, d = {p4, p10, p40, p200, ...k, LL, IP, np};
  return {...d, grava: 100 - p4, arena: p4 - p200, falta, sucs: falta ? null : sucs(d), aashto: falta ? null : aashto(d)};
}
const limites = s => s.np ? {np: true} : {LL: s.LL, LP: s.LP};

/* Muestra incógnita: mezcla de una parte gruesa y otra fina */
const TAM = [.0005, .001, .002, .006, .02, .063, .08, .16, .4, 1.25, 2, 5, 10, 20, 40, 63];
function incognita(r) {
  const F = r() < .35 ? entre(r, 55, 95) : r() < .5 ? entre(r, 14, 42) : entre(r, 1, 11), m = 10 ** entre(r, -.7, 1.1), b = entre(r, .16, .85), mf = 10 ** entre(r, -2.9, -1.7);
  const fi = (x, s) => 1 / (1 + Math.exp(-1.7 * x / s)), g0 = fi(lg(.063 / m), b), g1 = fi(lg(63 / m), b), f1 = fi(lg(.063 / mf), .8);
  const c = TAM.map(d => [d, d <= .063 ? F * fi(lg(d / mf), .8) / f1 : F + (100 - F) * (fi(lg(d / m), b) - g0) / (g1 - g0)]);
  const LL = Math.round(entre(r, 28, 68)), IP = Math.max(8, Math.round((LL - 20) * entre(r, .5, 1))), np = F < 12 || r() < .2;
  return {nombre: 'Muestra incógnita', G: 2.68, curva: c.map(([d, p]) => [d, Math.min(100, p)]), ...(np ? {np: true} : {LL, LP: LL - IP})};
}

const GRA = {W, MIN_FINOS, TAMICES, MASAS, LECTURAS, SUELOS, MINIMOS, N1, azar, entre, pasa, tamano, coeficientes, masaMinima, porcion, preparar, agitar, porMinuto, pesadas, tabla, perdida, viscosidad, K, alfa, prof, blanco, finos, lectura, curva, carta, sucs, aashto, nombre, clasifica, limites, incognita};
if (typeof module !== 'undefined') module.exports = GRA; else window.GRA = GRA;
})();
