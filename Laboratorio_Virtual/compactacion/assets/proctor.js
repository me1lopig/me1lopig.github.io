/* Ensayo Proctor normal y modificado, UNE 103500 y UNE 103501 · motor de cálculo, sin interfaz.
   Unidades: g, cm³, mm, humedades en %, densidades en g/cm³, energías en J/cm³. El azar entra siempre como función. */
(() => {
'use strict';
const GRAV = 9.81;
const TIPOS = {
  PN: {nombre: 'Proctor normal', corto: 'Normal', norma: 'UNE 103500', D: 102, V: 1000, maza: 2.5, caida: 305, capas: 3, golpes: 26, tara: 4250, capa: 750},
  PM: {nombre: 'Proctor modificado', corto: 'Modificado', norma: 'UNE 103501', D: 152.5, V: 2320, maza: 4.535, caida: 457, capas: 5, golpes: 60, tara: 6640, capa: 1150}
};
const area = T => Math.PI * (T.D / 20) ** 2, alto = T => T.V / area(T) * 10;                     // cm² y mm
const energia = (T, golpes = T.golpes, V = T.V) => T.maza * GRAV * T.caida / 1000 * golpes * T.capas / V;
const EN = energia(TIPOS.PN), EM = energia(TIPOS.PM);

/* Óptimos [densidad seca, humedad] y curvatura de las ramas seca y húmeda. Los tres primeros suelos son los del tema 3 de los apuntes.
   Valores verosímiles, no medidos */
const SUELOS = {
  limosa:   {nombre: 'Arena limosa', G: 2.67, PN: [1.957, 11], PM: [2.100, 8.5], sec: [.39, .31], hum: [.51, .42]},
  media:    {nombre: 'Arcilla de plasticidad media', G: 2.70, PN: [1.784, 16.8], PM: [1.967, 12.3], sec: [.73, .52], hum: [.90, .75]},
  plastica: {nombre: 'Arcilla muy plástica', G: 2.74, PN: [1.529, 26], PM: [1.774, 18.3], sec: [1.0, .78], hum: [1.25, 1.1]},
  grava:    {nombre: 'Grava arenosa con finos', G: 2.68, PN: [2.090, 8], PM: [2.230, 6], sec: [.22, .20], hum: [.36, .32]}
};
function azar(semilla) { let a = semilla >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const normal = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), entre = (r, a, b) => a + (b - a) * r();

/* Curvas de saturación */
const saturada = (w, G, Sr = 1) => G / (1 + w / 100 * G / Sr), saturacion = (w, rd, G) => w / 100 * G / (G / rd - 1);
function incognita(r) {
  const G = entre(r, 2.65, 2.74), wo = entre(r, 8, 24), rN = saturada(wo, G, entre(r, .80, .89)), wM = wo * entre(r, .70, .77), rM = saturada(wM, G, entre(r, .82, .91)), k = entre(r, .8, 1.2) * (.2 + .032 * (wo - 7));
  return {nombre: 'Muestra incógnita', G: Math.round(G * 100) / 100, PN: [rN, wo], PM: [rM, wM], sec: [k, .78 * k], hum: [1.35 * k, 1.15 * k]};
}

/* Densidad seca que se alcanza con una humedad y una energía. Con más energía el óptimo sube y se desplaza a la izquierda, siguiendo log E */
function rama(s, w, x) {
  const mez = ([a, b]) => Math.max(.12, a + (b - a) * x);
  const ro = s.PN[0] + (s.PM[0] - s.PN[0]) * x, wo = s.PN[1] * (s.PM[1] / s.PN[1]) ** x, u = (w - wo) / wo, p = ro * (1 - (u < 0 ? mez(s.sec) : mez(s.hum)) * u * u), q = saturada(w, s.G, .97), k = 250;
  return Math.min(q, Math.max(.6 * ro, u < 0 && q > p + .03 ? p : -Math.log(Math.exp(-k * p) + Math.exp(-k * q)) / k));   // no puede pasar de la saturación
}
/* Compactar más nunca deja el suelo menos denso: se toma lo mejor de lo alcanzado hasta esa energía */
function densidad(s, w, E) {
  const x = Math.min(1.6, Math.max(-1.6, Math.log(E / EN) / Math.log(EM / EN))); let m = rama(s, w, x);
  for (let i = Math.floor(x * 10); i >= -16; i--) m = Math.max(m, rama(s, w, i / 10)); return m;
}
function optimo(s, E) { let m = [0, 0]; for (let w = 2; w < 45; w += .02) { const d = densidad(s, w, E); if (d > m[0]) m = [d, w]; } return {rd: m[0], w: m[1], Sr: saturacion(m[1], m[0], s.G)}; }

/* Una probeta. masaCapa: suelo húmedo por capa. Si sobra mucho, los golpes se reparten en más volumen y compactan menos */
function probeta(s, tipo, {w, masaCapa, golpes}, r) {
  const T = TIPOS[tipo], M = masaCapa * T.capas; let V = T.V, rd = 0, E = 0;
  for (let i = 0; i < 12; i++) { E = energia(T, golpes, Math.max(T.V * .8, V)); rd = densidad(s, w, E); V = M / (rd * (1 + w / 100)); }
  rd *= 1 + (r ? .0035 * normal(r) : 0); V = M / (rd * (1 + w / 100));
  const exceso = (V - T.V) / area(T) * 10;                                                         // mm por encima del borde
  return {w, rd, E, V, exceso, corta: exceso < 0, sobra: exceso > 20};
}
const cent = x => Math.round(x * 100) / 100;
/* Pesadas: molde a 1 g y cápsula de humedad a 0,01 g. La densidad sale de las lecturas redondeadas */
function pesar(p, tipo, r) {
  const T = TIPOS[tipo], total = Math.round(T.tara + p.rd * (1 + p.w / 100) * T.V), hum = p.w + .12 * normal(r), tc = cent(entre(r, 20, 28)), sec = entre(r, 100, 130), m2 = cent(tc + sec), m1 = cent(tc + sec * (1 + hum / 100));
  const w = (m1 - m2) / (m2 - tc) * 100, rho = (total - T.tara) / T.V;
  return {total, tara: T.tara, rho, m1, m2, tc, w, rd: rho / (1 + w / 100), E: p.E, exceso: p.exceso};
}

/* Mínimos cuadrados con un polinomio de grado g, en x centrada */
function ajuste(pts, g) {
  const n = g + 1, x0 = pts.reduce((a, p) => a + p[0], 0) / pts.length, h = Math.max(...pts.map(p => Math.abs(p[0] - x0))) || 1;
  const M = Array.from({length: n}, (_, i) => Array.from({length: n + 1}, (_, j) => pts.reduce((a, [x, y]) => { const u = (x - x0) / h; return a + (j < n ? u ** (i + j) : y * u ** i); }, 0)));
  for (let i = 0; i < n; i++) { let m = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[m][i])) m = k; [M[i], M[m]] = [M[m], M[i]]; if (Math.abs(M[i][i]) < 1e-10) return null; for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; } }
  const c = M.map((f, i) => f[n] / f[i]); return x => c.reduce((a, v, i) => a + v * ((x - x0) / h) ** i, 0);
}
/* Curva por los puntos: parábola con tres o cuatro, y de tercer grado desde cinco, porque la rama húmeda cae más deprisa. Devuelve el máximo dentro de lo ensayado */
function curva(puntos, G) {
  const p = puntos.map(q => [q.w, q.rd]).sort((a, b) => a[0] - b[0]), n = p.length, a = n ? p[0][0] : 0, b = n ? p[n - 1][0] : 0;
  if (n < 3 || b - a < 2) return null;
  const maximo = f => { let m = [-1, 0]; for (let i = 0; i <= 400; i++) { const x = a + (b - a) * i / 400, y = f(x); if (y > m[0]) m = [y, x]; } return m; };
  let f = n >= 5 ? ajuste(p, 3) : ajuste(p, 2); if (!f) return null;
  let [rd, w] = maximo(f); const borde = x => x <= a + .001 * (b - a) || x >= b - .001 * (b - a);
  if (n >= 5 && (borde(w) || rd > Math.max(...p.map(q => q[1])) * 1.01)) { f = ajuste(p, 2); [rd, w] = maximo(f); }
  const secos = p.filter(q => q[0] < w).length, humedos = n - secos;
  return {f, a, b, rd, w, dentro: !borde(w), secos, humedos, completa: !borde(w) && n >= 5 && secos >= 2 && humedos >= 2, Sr: saturacion(w, rd, G)};
}

/* Suelo húmedo por capa, a 25 g, para dejar cerca de 1 cm de exceso con la humedad con la que se suele empezar */
function masaInicial(s, tipo) { const T = TIPOS[tipo], E = energia(T), w = .65 * optimo(s, E).w; return Math.round(densidad(s, w, E) * (1 + w / 100) * (T.V + area(T)) / T.capas / 25) * 25; }

/* Obra: energía del rodillo proporcional a las pasadas. El factor es una elección de esta página */
const PASADA = .1, obra = (s, w, pasadas) => densidad(s, w, PASADA * pasadas), grado = (rd, max) => 100 * rd / max;

/* Ensayo completo hecho por el programa */
function ejemplo(s, tipo, r) {
  const T = TIPOS[tipo], o = optimo(s, energia(T)), paso = Math.max(1, Math.min(2.5, o.w * .13));
  return [-2, -1, 0, 1, 2].map(k => { const w = o.w + k * paso + entre(r, -.2, .2); let m = T.capa, p; do { p = probeta(s, tipo, {w, masaCapa: m, golpes: T.golpes}, r); m += p.exceso < 3 ? 25 : p.exceso > 14 ? -25 : 0; } while (p.exceso < 3 || p.exceso > 14); return pesar(p, tipo, r); });
}

const PRO = {TIPOS, SUELOS, EN, EM, PASADA, azar, entre, area, alto, energia, saturada, saturacion, incognita, densidad, optimo, probeta, pesar, ajuste, curva, masaInicial, obra, grado, ejemplo};
if (typeof module !== 'undefined') module.exports = PRO; else window.PRO = PRO;
})();
