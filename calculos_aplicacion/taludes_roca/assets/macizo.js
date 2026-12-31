/* Macizo rocoso muy fracturado: criterio de Hoek-Brown generalizado (2002) y rotura circular.
   Usa el motor de la app de taludes (../../taludes/assets/motor.js).

   Unidades: resistencia de la roca intacta en MPa; lo demás, kN, m, kPa y grados.
   La envolvente se linealiza en la base de cada rebanada con las expresiones de Balmer. */
(raiz => {
'use strict';
const T = typeof module !== 'undefined' && module.exports ? require('../../taludes/assets/motor.js') : raiz.TALUDES;
const {exp, sqrt, tan, asin, atan, sin, max, min, abs, PI} = Math, G = PI / 180, exige = (c, t) => { if (!c) throw new Error(t); };

function constantes({sci, gsi, mi, D = 0}) {
  exige(sci > 0 && sci <= 500, 'Macizo: la resistencia de la roca intacta va de 0 a 500 MPa'); exige(gsi >= 1 && gsi <= 100, 'Macizo: el GSI va de 1 a 100'); exige(mi >= 1 && mi <= 50, 'Macizo: mᵢ va de 1 a 50'); exige(D >= 0 && D <= 1, 'Macizo: D va de 0 a 1');
  const mb = mi * exp((gsi - 100) / (28 - 14 * D)), s = exp((gsi - 100) / (9 - 3 * D)), a = .5 + (exp(-gsi / 15) - exp(-20 / 3)) / 6, q = 1000 * sci;
  return {q, mb, s, a, st: s * q / mb, sc: q * s ** a, cm: q * (mb + 4 * s - a * (mb - 8 * s)) * (mb / 4 + s) ** (a - 1) / (2 * (1 + a) * (2 + a))};      // kPa: tracción, compresión simple y resistencia global
}
/* Tensión normal, tangencial y tangente para una tensión principal menor dada (Balmer) */
function punto(k, s3) {
  const b = max(1e-300, k.mb * s3 / k.q + k.s), dif = k.q * b ** k.a, d = 1 + k.a * k.mb * b ** (k.a - 1), sn = s3 + dif / (d + 1); return [sn, (sn - s3) * sqrt(d), (d - 1) / (2 * sqrt(d))];
}
/* Envolvente: función de la tensión normal que da [cohesión, tangente] de la recta tangente. Se tabula una vez */
function envolvente(k) {
  let a = -k.st, b = 0; for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (punto(k, m)[0] > 0) b = m; else a = m; }     // tensión principal menor con normal nula
  const s0 = b, h = 1e-7 * k.q, n = 700, L = [], r = 1.035; let d = h; L.push(punto(k, s0)); for (let i = 0; i < n && d < 1e3 * k.q; i++) { L.push(punto(k, s0 + d)); d *= r; } L[0][0] = 0;
  return s => {
    if (s <= 0) return [L[0][1], L[0][2]]; let i = 0, j = L.length - 1; if (s >= L[j][0]) return [L[j][1] - L[j][0] * L[j][2], L[j][2]]; while (j - i > 1) { const m = (i + j) >> 1; if (L[m][0] <= s) i = m; else j = m; }
    const f = (s - L[i][0]) / (L[j][0] - L[i][0]), t = L[i][2] + f * (L[j][2] - L[i][2]), x = L[i][1] + f * (L[j][1] - L[i][1]); return [x - s * t, t];
  };
}
/* Recta de Mohr-Coulomb equivalente para un talud de altura H (Hoek y otros, 2002) */
function equivalente(k, gammaH) {
  const s3 = .72 * k.cm * (k.cm / gammaH) ** -.91, n = s3 / k.q, {a, mb, s} = k, u = 6 * a * mb * (s + mb * n) ** (a - 1), v = (1 + a) * (2 + a);
  return {s3, phi: asin(u / (2 * v + u)) / G, c: k.q * ((1 + 2 * a) * s + (1 - a) * mb * n) * (s + mb * n) ** (a - 1) / (v * sqrt(1 + u / v))};
}

/* Talud sencillo: el pie en (0, 0), la cara hasta (H/tan β, H) y la parte alta con su pendiente.
   `agua` es la altura del nivel detrás del talud, en tanto por uno de H: baja en parábola hasta el pie y no pasa del terreno */
function modelo(d) {
  const {H, beta, sup = 0, gamma, q = 0, agua = 0, kh = 0, kv = 0, rebanadas = 30} = d; exige(H > 0 && beta > sup && beta <= 90, 'Talud: la cara debe tener más pendiente que la parte alta');
  const k = constantes(d), xc = max(.01, beta >= 89.9 ? .01 : H / tan(beta * G)), L = 2.5 * H, fin = xc + L, alto = H + L * tan(sup * G), terreno = [[-1.5 * H, 0], [0, 0], [xc, H], [fin, alto]], suelo = x => T.altura(terreno, x);
  let nf = null; if (agua > 0) { const xl = xc + H; nf = [[-1.5 * H, 0]]; for (let i = 0; i <= 24; i++) { const x = xl * (i / 24) ** 2; nf.push([x, min(suelo(x), agua * H * sqrt(x / xl))]); } nf.push([fin, min(alto, agua * H)]); }
  const m = T.crearModelo({terreno, capas: [{nombre: 'Macizo', gamma, envolvente: envolvente(k)}], agua: nf, sobrecargas: q > 0 ? [{x1: xc, x2: fin, q}] : [], kh, kv, rebanadas, fondo: -H, espesor_min: .02 * H, zona: [-(beta < 45 ? 1 : .4) * H, xc + (beta < 45 ? 2.5 : 1.5) * H]});
  return Object.assign(m, {k, xc, nf});
}
/* Círculo crítico con Bishop y, en ese círculo, el coeficiente de Spencer. Es la rotura general: el círculo llega a la
   parte alta. Con agua, `local` es el menor coeficiente de los que se quedan en la cara, si baja del general */
function circular(d, {malla = 16, flechas = 7, doble = true} = {}) {
  const m = modelo(d), op = {n: 14, malla, flechas}, llega = q => q.b >= m.xc - 1e-6, r0 = T.buscar(m, 'bishop', {...op, filtro: llega}),
    r = !doble ? r0 : T.buscar(m, 'bishop', {...op, malla: malla + 7, flechas: flechas + 2, filtro: llega, semillas: r0.minimos.slice(0, 3).map(q => q.circulo)}), z = T.evalua(m, r.circulo, 'spencer'), g = r.rebanadas, s = g.map((q, i) => max(0, r.N[i] / q.l));
  let local = null; if (d.agua > 0 && doble) try { const q = T.buscar(m, 'bishop', {...op, malla: 12, flechas: 5, filtro: q => q.b < m.xc - 1e-6}); if (q.F < r.F) local = q.F; } catch (e) { /* ninguno se queda en la cara */ }
  return {local, F: r.F, spencer: z.F, circulo: r.circulo, a: g.a, b: g.b, espesor: g.espesor, area: g.reduce((q, p) => q + p.W, 0) / d.gamma, terreno: m.terreno, nf: m.nf, k: m.k, sigma: [min(...s), max(...s)], media: s.reduce((q, x, i) => q + x * g[i].l, 0) / g.reduce((q, p) => q + p.l, 0), equivalente: equivalente(m.k, d.gamma * d.H), total: r.total};
}

const API = {constantes, punto, envolvente, equivalente, modelo, circular};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.MACIZO = API;
})(typeof window === 'undefined' ? globalThis : window);
