/* Zapatas aisladas B×L y corridas: hundimiento, asiento, deslizamiento, vuelco y presiones, con tres normas:
   'cte', CTE DB-SE-C (capítulo 4 y anejo F), 'guia', Guía de cimentaciones en obras de carretera (capítulo 4),
   y 'ec7', UNE-EN 1997-1 (anejo D) con el enfoque de proyecto 2 y los coeficientes del anejo nacional español.

   Unidades: kN, m, kPa y grados; módulo del terreno en MPa y asientos en mm. Zapata corrida, por metro.
   B va en la dirección x y L en la y. Las cargas llegan a la cara superior de la zapata; MB y HB la inclinan hacia
   el mismo lado, en la dirección de B, y ML y HL en la de L. Profundidades desde la superficie.
   El talud usa la construcción de la figura 4.7 de la Guía, del motor de la app de muros. */
(raiz => {
'use strict';
const M = typeof module !== 'undefined' && module.exports ? require('../../muros/assets/motor.js') : raiz.MUROS;
const {sin, cos, tan, atan, asin, sqrt, exp, log, abs, max, min, hypot, PI} = Math, G = PI / 180, GW = 9.81, INF = Infinity, exige = (c, t) => { if (!c) throw new Error(t); };
const NORMAS = {
  cte: {nombre: 'CTE DB-SE-C', situaciones: {persistente: ['Persistente o transitoria', {hundimiento: 3, deslizamiento: 1.5, vuelco: 2}], extraordinaria: ['Extraordinaria', {hundimiento: 2, deslizamiento: 1.1, vuelco: 4 / 3}]}},
  guia: {nombre: 'Guía de carreteras', situaciones: {casi_permanente: ['Casi permanente', {hundimiento: 3, deslizamiento: 1.5, vuelco: 2, plastico: 1.5}], caracteristica: ['Característica', {hundimiento: 2.6, deslizamiento: 1.3, vuelco: 1.8, plastico: 1.3}], accidental: ['Accidental', {hundimiento: 2.2, deslizamiento: 1.1, vuelco: 1.5, plastico: 1.1}]}},
  // En el Eurocódigo se comparan valores de cálculo: el coeficiente exigido es 1 y los parciales van en GR (tabla A.5)
  ec7: {nombre: 'Eurocódigo 7', situaciones: {edificacion: ['Edificación', {hundimiento: 1, deslizamiento: 1}], otras: ['Carreteras y otras obras', {hundimiento: 1, deslizamiento: 1}], europa: ['Valores recomendados en Europa', {hundimiento: 1, deslizamiento: 1}]}}
};

const GR = {edificacion: [2.15, 1.1], otras: [1.85, 1.1], europa: [1.4, 1.1]}, GF = {G: 1.35, Q: 1.5};      // resistencias [hundimiento, deslizamiento] y acciones A1

/* ---------- Datos ---------- */
/* qN y qH: parte variable de la carga vertical y de los momentos y fuerzas horizontales, en %. Solo las usa el Eurocódigo 7 */
function crear(d) {
  const o = {norma: 'cte', situacion: null, corrida: false, L: null, h: .5, D: 1, gamma_h: 25, tierras: true, MB: 0, ML: 0, HB: 0, HL: 0, qN: 30, qH: 30, agua: null, firme: null, talud: 0, resguardo: 0, profundidad: false, prefabricada: false, s_adm: 25, criterio: 'cte', punto: 'rigida', ...d}, n = NORMAS[o.norma]; exige(n, 'Falta elegir la norma');
  o.situacion ??= Object.keys(n.situaciones)[0]; exige(n.situaciones[o.situacion], 'Esa situación no es de la norma elegida'); o.exigido = n.situaciones[o.situacion][1]; exige([o.qN, o.qH].every(q => q >= 0 && q <= 100), 'La parte variable de las cargas va del 0 al 100 %');
  exige(o.B > 0 && (o.corrida ? o.L === null || o.L > 0 : o.L > 0), 'Zapata: las dimensiones deben ser mayores que 0'); exige(o.h > 0 && o.D >= o.h - 1e-9, 'Zapata: el plano de apoyo no puede quedar por encima de la cara inferior; la profundidad debe ser al menos el canto');
  if (o.corrida) { o.ML = o.HL = 0; exige(o.L === null || o.L >= o.B, 'Zapata corrida: el largo debe ser al menos el ancho'); } exige(o.talud >= 0 && o.talud < 60 && o.resguardo >= 0, 'Talud: entre 0 y 60 grados');
  exige(Array.isArray(o.capas) && o.capas.length, 'Falta definir el terreno'); let t = -INF;
  o.capas = o.capas.map((e, i) => { const c = {techo: 0, gamma_sat: null, c: 0, phi: 0, su: null, E: 20, nu: .3, ...e}, m = c.nombre ||= 'Capa ' + (i + 1); if (i === 0) c.techo = 0; exige(c.techo > t, m + ': las capas van de arriba abajo'); t = c.techo; c.gamma_sat ??= c.gamma;
    exige(c.gamma > 0 && c.gamma_sat >= c.gamma, m + ': debe cumplirse 0 < γ ≤ γ saturado'); exige(c.phi >= 0 && c.phi <= 50 && c.c >= 0, m + ': φ entre 0 y 50 grados y cohesión no negativa'); exige(c.phi > 0 || c.c > 0 || c.su > 0, m + ': hace falta alguna resistencia'); exige(c.su === null || c.su > 0, m + ': la resistencia sin drenaje debe ser positiva'); exige(c.E > 0 && c.nu >= 0 && c.nu <= .5, m + ': módulo mayor que 0 y Poisson entre 0 y 0,5'); return c; });
  exige(o.firme === null || o.firme > o.D, 'La base rígida debe quedar por debajo de la zapata'); return o;
}
const capaEn = (o, z) => o.capas.reduce((m, c) => c.techo <= z + 1e-9 ? c : m), u = (o, z) => o.agua === null ? 0 : GW * max(0, z - o.agua);
function sigma(o, z) {      // tensión vertical total
  let s = 0; o.capas.forEach((c, i) => { const a = c.techo, b = min(z, o.capas[i + 1]?.techo ?? INF); if (b <= a) return; const w = o.agua === null ? b : min(max(o.agua, a), b); s += c.gamma * (w - a) + c.gamma_sat * (b - w); }); return s;
}

/* ---------- Hundimiento ---------- */
const factoresN = (phi, norma) => { if (!phi) return {q: 1, c: PI + 2, g: 0}; const q = (1 + sin(phi * G)) / (1 - sin(phi * G)) * exp(PI * tan(phi * G)); return {q, c: (q - 1) / tan(phi * G), g: (norma === 'cte' ? 1.5 : 2) * (q - 1) * tan(phi * G)}; };
/* Presión de hundimiento de una zapata equivalente b×l (l = Infinity: corrida) apoyada a la profundidad z en la capa c.
   tB y tL: tangentes de la inclinación de la carga. corto: sin drenaje, en tensiones totales */
function hundimiento(o, c, b, l, z, {tB = 0, tL = 0, H = 0, V = 0, corto = false}) {
  const cte = o.norma === 'cte', ec7 = o.norma === 'ec7', phi = corto ? 0 : c.phi, co = corto ? c.su : c.c, N = factoresN(phi, o.norma), T = tan(phi * G), r = l === INF ? 0 : b / l, u1 = {q: 1, c: 1, g: 1}, s = {...u1}, i = {...u1}, dp = {...u1}, t = {...u1}; let q0 = sigma(o, z) - (corto ? 0 : u(o, z)), resta = 0, psi = 0;
  if (o.prefabricada && o.norma === 'guia') N.g /= 2;
  if (cte) { s.c = 1 + .2 * r; s.q = 1 + 1.5 * T * r; } else if (ec7) { s.q = 1 + r * sin(phi * G); s.c = phi ? (s.q * N.q - 1) / (N.q - 1) : 1 + .2 * r; } else s.c = s.q = 1 + r * N.q / N.c; s.g = 1 - .3 * r;
  const usaD = o.profundidad && !ec7 && o.talud === 0 && (!cte || o.D >= 2); if (usaD) { const a = atan(min(z, 2 * b) / b); dp.q = phi ? 1 + 2 * (cte ? N.q / N.c : T) * (1 - sin(phi * G)) ** 2 * a : 1; dp.c = cte ? 1 + .34 * a : 1 + 2 * N.q / N.c * (1 - sin(phi * G)) ** 2 * a; }
  const td = hypot(tB, tL); if (!phi) { const x = l === INF ? H / (b * co) : H / (b * l * co); i.c = x > 1 ? 0 : (1 + sqrt(1 - x)) / 2; if (cte && td < .1) i.c = 1; }
  else if (ec7) { if (H > 0) {      // el exponente depende de la dirección de la fuerza: 2 según B y 1 según L en una corrida
    const mB = (2 + r) / (1 + r), mL = (2 * r + 1) / (r + 1), m = (mL * tL ** 2 + mB * tB ** 2) / td ** 2, x = max(0, 1 - H / (V + (l === INF ? b : b * l) * co / T)); i.q = x ** m; i.g = x ** (m + 1); i.c = max(0, i.q - (1 - i.q) / (N.c * T)); } }
  else if (!(cte && td < .1) && td > 0) { i.q = max(0, 1 - .7 * tB) ** 3 * max(0, 1 - tL); i.g = max(0, 1 - tB) ** 3 * max(0, 1 - tL); i.c = max(0, (i.q * N.q - 1) / (N.q - 1)); }
  if (o.talud > 0) {
    const be = o.talud * G; if (cte) { if (o.talud > 5) { if (corto) resta = 2 * be * co; else { t.c = exp(-2 * be * T); t.q = t.g = 1 - sin(2 * be); } } }
    else { [q0, psi] = M.sobrecargaTalud({gamma: q0 / z, gamma_sat: c.gamma_sat, D: z, talud: o.talud, resguardo: o.resguardo, agua: o.agua === null ? null : max(0, o.agua - z)}, b, sqrt(i.q * N.q), phi); t.q = t.g = max(0, 1 - .5 * tan(psi)) ** 5; t.c = phi ? max(0, (t.q * N.q - 1) / (N.q - 1)) : 1 - .4 * psi; }
  }
  const gs = c.gamma_sat - GW, hw = o.agua === null ? INF : o.agua - z, g = hw <= 0 ? gs : hw === INF ? c.gamma : cte ? gs + min(1, hw / b) * (c.gamma - gs) : min(c.gamma, gs + (ec7 ? 1 / 1.5 : .6) * (c.gamma - gs) * hw / b);
  const partes = [q0 * N.q * s.q * i.q * dp.q * t.q, co * N.c * s.c * i.c * dp.c * t.c - resta, .5 * g * b * N.g * s.g * i.g * t.g]; return {q: max(0, partes[0] + partes[1] + partes[2]), partes, N, s, i, d: dp, t, q0, gamma: g, usaD, psi};
}
/* Todos los mecanismos: apoyo directo en su capa y, para todas las de debajo hasta la base rígida, zapata
   ficticia repartida 2V:1H en su techo. Cada uno se da como presión en la base de la zapata */
function mecanismos(o, a, x) {
  const base = capaEn(o, o.D), v = []; for (const c of o.capas) {
    const z = c === base ? 0 : c.techo - o.D; if (z < 0 || o.firme !== null && c.techo >= o.firme) continue;
    for (const corto of [false, true]) {
      if (corto ? c.su === null : c.phi === 0 && c.c === 0) continue; const h = hundimiento(o, c, x.b + z, x.l + z, o.D + z, {...a, corto}), A = (x.b + z) / x.b * (x.l === INF ? 1 : (x.l + z) / x.l), tot = corto ? 1 : 0, s0 = sigma(o, o.D) - (corto ? 0 : u(o, o.D)), sz = sigma(o, o.D + z) - (corto ? 0 : u(o, o.D + z));
      const qh = z === 0 ? h.q : s0 + (h.q - sz) * A, neta = corto && o.norma === 'cte', F = o.norma === 'ec7' ? GR[o.situacion][0] : o.exigido.hundimiento, adm = neta ? (qh - s0) / F + s0 : qh / F, resta = tot * u(o, o.D);      // en el CTE, sin drenaje, el coeficiente solo afecta al término de cohesión
      v.push({capa: c.nombre, corto, z, qh: qh - resta, adm: adm - resta, detalle: h, neta, s0: s0 - resta, b: x.b + z, gR: F});
    }
  }
  return v.sort((p, q) => p.adm - q.adm);
}

/* ---------- Asiento elástico ---------- */
const phis = (m, n) => { const t = sqrt(1 + n * n + m * m); return [(log((t + n) ** 2 / (1 + m * m)) + n * log((t + 1) ** 2 / (n * n + m * m))) / PI, m === 0 ? 0 : m / PI * atan(n / (m * t))]; };
const steinbrenner = (b, l, E, nu, z) => { if (b <= 0 || l <= 0) return 0; const [f1, f2] = phis(z / b, l / b); return b / (2 * E) * ((1 - nu * nu) * f1 - (1 - nu - 2 * nu * nu) * f2); };      // esquina, por unidad de presión
const enEsquina = (b, l, z) => { if (z <= 0) return .25; const A = b * b + z * z, C = l * l + z * z, R = sqrt(b * b + l * l + z * z); return (atan(b * l / (z * R)) + b * l * z / R * (1 / A + 1 / C)) / (2 * PI); };
const PUNTO = .37;      // el punto característico está a 0,37 B y 0,37 L del centro: ahí la zapata flexible asienta como la rígida
const cuatro = (B, L, x, y, f) => f(B / 2 - x, L / 2 - y) + f(B / 2 + x, L / 2 - y) + f(B / 2 - x, L / 2 + y) + f(B / 2 + x, L / 2 + y);
function limite(o, B, L, q) {      // profundidad, bajo la base, hasta la que se cuentan los asientos
  const f = z => q * 4 * enEsquina(B / 2, L / 2, z) - (o.criterio === 'cte' ? min(.1 * q, .05 * (sigma(o, o.D + z) - u(o, o.D + z))) : .1 * q); let a = 0, b = B; while (f(b) > 0 && b < 60 * B) b *= 1.5; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } return o.firme === null ? b : min(b, o.firme - o.D);
}
/* q: presión neta en la base, sobre B×L. Devuelve el asiento en mm en cada punto y por capa */
function asiento(o, B, L, q) {
  const l = L === INF ? 200 * B : L, y = L === INF ? 0 : PUNTO * l; if (q <= 0) return {rigida: 0, centro: 0, esquina: 0, zona: 0, capas: []}; const zona = limite(o, B, l, q), fin = o.D + zona, P = {rigida: [PUNTO * B, y], centro: [0, 0], esquina: [B / 2, L === INF ? 0 : l / 2]}, out = {rigida: 0, centro: 0, esquina: 0, zona, capas: []};
  o.capas.forEach((c, i) => { const z1 = max(c.techo, o.D) - o.D, z2 = min(o.capas[i + 1]?.techo ?? INF, fin) - o.D; if (z2 <= z1 + 1e-9) return; const e = {capa: c.nombre, z1, z2}; for (const k in P) { e[k] = 1000 * q * cuatro(B, l, ...P[k], (b, a) => { const [p, g] = [min(b, a), max(b, a)]; return steinbrenner(p, g, 1000 * c.E, c.nu, z1) - steinbrenner(p, g, 1000 * c.E, c.nu, z2); }); out[k] += e[k]; } out.capas.push(e); });
  return out;
}
function presionAsiento(o, B, L) {      // presión neta que da el asiento admisible
  let a = 0, b = 50; while (asiento(o, B, L, b)[o.punto] < o.s_adm && b < 1e7) { a = b; b *= 2; } for (let i = 0; i < 45; i++) { const m = (a + b) / 2; if (asiento(o, B, L, m)[o.punto] < o.s_adm) a = m; else b = m; } return a;
}

/* ---------- Presiones en la base, con el terreno elástico y sin tracciones ---------- */
function presiones(V, B, L, eB, eL) {
  if (V <= 0 || abs(eB) >= B / 2 || abs(eL) >= L / 2) return null; const f = (sB, sL) => V / (B * L) * (1 + 6 * sB * eB / B + 6 * sL * eL / L), esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; if (6 * abs(eB) / B + 6 * abs(eL) / L <= 1 + 1e-12) { const v = esq.map(p => f(...p)); return {esquinas: v, max: max(...v), min: min(...v), contacto: 1, plano: [V / (B * L), 12 * V * eB / (B ** 3 * L), 12 * V * eL / (L ** 3 * B)]}; }
  if (abs(eL) < 1e-9 || abs(eB) < 1e-9) { const [A, C, e, s] = abs(eL) < 1e-9 ? [B, L, eB, 0] : [L, B, eL, 1], c = 3 * (A / 2 - abs(e)), p = 2 * V / (c * C), k = p / c, sg = Math.sign(e), v = esq.map(q => q[s] === sg ? p : 0); return {esquinas: v, max: p, min: 0, contacto: c / A, plano: s ? [p - k * A / 2, 0, sg * k] : [p - k * A / 2, sg * k, 0]}; }
  const n = 80, dA = B * L / (n * n); let w = [V / (B * L), 12 * V * eB / (B ** 3 * L), 12 * V * eL / (L ** 3 * B)], g;      // Newton sobre los tres parámetros del plano
  const suma = w => { const r = [0, 0, 0], K = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let act = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [1, B * ((i + .5) / n - .5), L * ((j + .5) / n - .5)], p = w[0] + w[1] * q[1] + w[2] * q[2]; if (p <= 0) continue; act++; for (let a = 0; a < 3; a++) { r[a] += p * q[a] * dA; for (let b = 0; b < 3; b++) K[a][b] += q[a] * q[b] * dA; } } return [r, K, act / (n * n)]; }, obj = [V, V * eB, V * eL], err = r => hypot((r[0] - V) / V, (r[1] - obj[1]) / (V * B), (r[2] - obj[2]) / (V * L));
  for (let k = 0; k < 80; k++) { g = suma(w); const e = err(g[0]); if (e < 1e-7) break; const d = resuelve(g[1], obj.map((x, i) => x - g[0][i])); if (!d) return null; let s = 1; while (s > 1e-3 && err(suma(w.map((x, i) => x + s * d[i]))[0]) > e) s /= 2; w = w.map((x, i) => x + s * d[i]); }
  const v = esq.map(([a, b]) => max(0, w[0] + w[1] * a * B / 2 + w[2] * b * L / 2)); return {esquinas: v, max: max(...v), min: 0, contacto: suma(w)[2], plano: w};
}
function resuelve(A, b) { const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]), D = det(...A); if (abs(D) < 1e-14) return null; return [0, 1, 2].map(i => det(...A.map((f, k) => f.map((x, j) => j === i ? b[k] : x))) / D); }

/* ---------- Comprobación completa ---------- */
function cargas(o) {      // en el plano de apoyo. peso: zapata y tierras; U: subpresión
  const A = o.B * (o.corrida ? 1 : o.L), W = o.gamma_h * o.h * A, t = o.tierras ? sigma(o, o.D - o.h) * A : 0, U = u(o, o.D) * A; return {A, W, t, U, V: o.N + W + t - U, MB: o.MB + o.HB * o.h, ML: o.ML + o.HL * o.h, H: hypot(o.HB, o.HL)};
}
function eficaz(o, V, MB, ML) {      // zapata equivalente: b es el lado menor
  const eB = MB / V, eL = ML / V, Be = o.B - 2 * abs(eB), Le = o.corrida ? o.L ?? INF : o.L - 2 * abs(eL), gira = Be > Le; return {eB, eL, Be, Le, b: min(Be, Le), l: max(Be, Le), gira, A: max(0, Be) * (o.corrida ? 1 : max(0, Le))};
}
function comprobar(d) {
  const o = d.exigido && d.situacion ? d : crear(d); exige(o.N !== undefined && Number.isFinite(o.N), 'Falta la carga vertical'); const c = cargas(o), out = {o, ...c, exigido: o.exigido}; if (c.V <= 0) return {...out, flota: true, cumple: false, F: {}, v: {}};
  const x = eficaz(o, c.V, c.MB, c.ML); Object.assign(out, x); if (x.b <= 1e-6) return {...out, vuelca: true, cumple: false, F: {hundimiento: 0}, v: {}};
  if (o.norma === 'ec7') return eurocodigo(o, c, x, out);
  const p = c.V / x.A, tB = abs(o.HB) / c.V, tL = abs(o.HL) / c.V, a = {tB: x.gira ? tL : tB, tL: x.gira ? tB : tL, H: c.H}, ms = mecanismos(o, a, x), FS = m => m.neta ? p <= m.s0 ? INF : (m.qh - m.s0) / (p - m.s0) : m.qh / p, F = {}; exige(ms.length, 'El terreno bajo la zapata no tiene resistencia definida');
  ms.forEach(m => { m.F = FS(m); }); F.hundimiento = min(...ms.map(m => m.F)); const s0 = sigma(o, o.D) - u(o, o.D), neta = p - s0, s = asiento(o, x.b, x.l, neta), qs = s0 + presionAsiento(o, x.b, x.l), base = capaEn(o, o.D);
  // Deslizamiento
  const R = []; if (base.phi > 0 || base.c > 0) { const f = o.norma === 'cte' ? tan(.75 * base.phi * G) : o.prefabricada ? min(.6, .8 * tan(base.phi * G)) : .8 * tan(base.phi * G); R.push(['Con drenaje', c.V * f + (o.norma === 'cte' || o.prefabricada ? 0 : base.c * x.A)]); } if (base.su !== null) R.push(['Sin drenaje', base.su * x.A]); const r = R.reduce((m, q) => q[1] < m[1] ? q : m); F.deslizamiento = c.H > 0 ? r[1] / c.H : INF;
  // Vuelco: en el CTE, 0,9 de lo que estabiliza frente a 1,8 (o 1,2) de lo que vuelca, que es lo mismo que exigir 2 (o 1,33)
  const fv = [[c.MB, o.B], ...(o.corrida ? [] : [[c.ML, o.L]])]; F.vuelco = min(...fv.map(([m, l]) => m ? c.V * l / 2 / abs(m) : INF));
  if (o.norma === 'guia') { const k = o.exigido.deslizamiento, q = mecanismos(o, {tB: k * a.tB, tL: k * a.tL, H: k * a.H}, x).filter(m => m.z === 0).reduce((m, z) => min(m, z.qh), INF); F.plastico = min(...fv.map(([m, l], i) => { if (!m) return INF; const w = i ? x.Be : o.corrida ? 1 : x.Le, r = q > 0 ? c.V / (2 * q * w) : INF; return max(0, c.V * (l / 2 - r) / abs(m)); })); }
  const adm = {hundimiento: ms[0].adm, asiento: qs}, v = {}; for (const k in o.exigido) if (F[k] !== undefined) v[k] = F[k] >= o.exigido[k] - 1e-9; v.asiento = s[o.punto] <= o.s_adm + 1e-6;
  return {...out, p, tB, tL, mecanismos: ms, F, v, s, neta, s0, adm, q_adm: min(adm.hundimiento, adm.asiento), manda: adm.hundimiento <= adm.asiento ? 'hundimiento' : 'asiento', resiste: r, presiones: presiones(c.V, o.B, o.corrida ? 1 : o.L, x.eB, x.eL), cumple: Object.values(v).every(Boolean)};
}

/* Eurocódigo 7, enfoque 2: acciones mayoradas desde el principio, terreno sin minorar y resistencia entre γR. Dos combinaciones, con la
   carga vertical como desfavorable y como favorable, y siempre con los momentos y las horizontales mayorados. El agua, sin mayorar.
   c y x: cargas y área eficaz sin mayorar, para el asiento y las presiones */
const media = q => GF.G * (1 - q / 100) + GF.Q * q / 100;
function combinaciones(o, c) {
  const g = media(o.qH), Q = o.N * o.qN / 100, P = o.N - Q, MB = g * c.MB, ML = g * c.ML, HB = g * o.HB, HL = g * o.HL, f = (v, des, fav) => v * (v > 0 ? des : fav);
  return [['Vertical desfavorable', f(P, GF.G, 1) + f(Q, GF.Q, 0) + GF.G * (c.W + c.t)], ['Vertical favorable', f(P, 1, GF.G) + f(Q, 0, GF.Q) + c.W + c.t]].map(([nombre, v]) => ({nombre, V: v - c.U, MB, ML, HB, HL, H: hypot(HB, HL)}));
}
function eurocodigo(o, c, x, out) {
  const [gv, gh] = GR[o.situacion], p = c.V / x.A, base = capaEn(o, o.D), gN = media(o.qN), nulo = {F: 0, Fd: 0, Rd: 0, Rh: 0, ms: null};
  const cs = combinaciones(o, c).map(k => {
    if (k.V <= 0) return {...k, ...nulo}; const y = eficaz(o, k.V, k.MB, k.ML); if (y.b <= 1e-6) return {...k, ...y, ...nulo}; const tB = abs(k.HB) / k.V, tL = abs(k.HL) / k.V, q = k.V / y.A;
    const ms = mecanismos(o, {tB: y.gira ? tL : tB, tL: y.gira ? tB : tL, H: k.H, V: k.V}, y); exige(ms.length, 'El terreno bajo la zapata no tiene resistencia definida'); ms.forEach(m => { m.F = m.adm / q; });
    const R = []; if (base.phi > 0) R.push(['Con drenaje', k.V * min(.8 * tan(base.phi * G), o.prefabricada ? tan(base.phi * G * 2 / 3) : INF) / gh]); if (base.su !== null) R.push(['Sin drenaje', min(base.su * y.A / gh, .4 * k.V)]); if (!R.length) R.push(['Sin rozamiento', 0]); const r = R.reduce((m, v) => v[1] < m[1] ? v : m);
    return {...k, ...y, p: q, ms, Rd: ms[0].adm * y.A, F: ms[0].F, Rh: r[1], resiste: r, Fd: k.H > 0 ? r[1] / k.H : INF};
  }), peor = cs.reduce((a, b) => b.F < a.F ? b : a), desliza = cs.reduce((a, b) => b.Fd < a.Fd ? b : a), F = {hundimiento: peor.F, deslizamiento: desliza.Fd};
  // Presión de servicio que agotaría la resistencia, para compararla con la del asiento y con las otras normas
  const s0 = sigma(o, o.D) - u(o, o.D), neta = p - s0, s = asiento(o, x.b, x.l, neta), adm = {hundimiento: peor.ms ? max(0, p + (peor.Rd - peor.V) / (gN * x.A)) : 0, asiento: s0 + presionAsiento(o, x.b, x.l)}, v = {hundimiento: F.hundimiento >= 1 - 1e-9, deslizamiento: F.deslizamiento >= 1 - 1e-9, asiento: s[o.punto] <= o.s_adm + 1e-6};
  const ms = peor.ms ?? cs.find(k => k.ms)?.ms ?? mecanismos(o, {H: 0, V: c.V}, x).map(m => ({...m, F: 0}));
  return {...out, p, mecanismos: ms, combinaciones: cs, peor, desliza, parciales: {v: gv, h: gh, N: gN, H: media(o.qH)}, excentrica: cs.some(k => k.V <= 0 || abs(k.eB) > o.B / 3 || !o.corrida && abs(k.eL) > o.L / 3), F, v, s, neta, s0, adm, q_adm: min(adm.hundimiento, adm.asiento), manda: adm.hundimiento <= adm.asiento ? 'hundimiento' : 'asiento', resiste: desliza.resiste ?? ['Sin apoyo', 0], presiones: presiones(c.V, o.B, o.corrida ? 1 : o.L, x.eB, x.eL), cumple: Object.values(v).every(Boolean)};
}

/* Carga vertical admisible, con todas las cargas creciendo a la vez: misma excentricidad e inclinación en la coronación */
function cargaAdmisible(d) {
  const o = crear(d), con = k => comprobar({...o, N: k * o.N, MB: k * o.MB, ML: k * o.ML, HB: k * o.HB, HL: k * o.HL}), ok = k => { const r = con(k); return !r.flota && !r.vuelca && r.F.hundimiento >= o.exigido.hundimiento - 1e-9 && r.v.asiento; }; if (!(o.N > 0)) return null;
  let a = 0, b = 1; if (!ok(1e-6)) { let k = 1e-3; while (k < 1 && !ok(k)) k *= 1.5; if (k >= 1 && !ok(1)) return 0; a = min(k, 1); b = a; } while (ok(b) && b < 1e6) { a = b; b *= 1.6; } for (let i = 0; i < 45; i++) { const m = (a + b) / 2; if (ok(m)) a = m; else b = m; } return a * o.N;
}
/* Menor ancho que cumple todo, con la misma relación L/B. En la corrida, el largo no cambia */
function anchoNecesario(d, tope = 12) {
  const k = d.corrida ? null : d.L / d.B, con = B => ({...d, B, L: k === null ? d.L ?? null : k * B}), ok = B => { try { return comprobar(con(B)).cumple; } catch (e) { return false; } }; let a = .1, b = null; for (let B = .2; B <= tope + 1e-9; B += .1) { if (ok(B)) { b = B; break; } a = B; } if (b === null) return null; for (let i = 0; i < 25; i++) { const m = (a + b) / 2; if (ok(m)) b = m; else a = m; } return b;
}
/* Presión admisible según el ancho. centrada: carga vertical en el centro; si no, las cargas dadas */
function abaco(d, {de = .5, a = 4, n = 35, centrada = true} = {}) {
  const k = d.corrida ? null : d.L / d.B, v = [], o = crear(d);
  for (let i = 0; i <= n; i++) {
    const B = de + (a - de) * i / n, L = k === null ? d.L ?? null : k * B; if (k === null && L !== null && L < B) break; const e = {...o, B, L, ...(centrada ? {MB: 0, ML: 0, HB: 0, HL: 0} : {})}, c = cargas(e), p = {B, L}; v.push(p);
    if (centrada) { const x = {b: min(B, L ?? INF), l: L === null ? INF : max(B, L)}; p.hundimiento = mecanismos(e, {}, x)[0].adm; if (e.norma === 'ec7') p.hundimiento = ((p.hundimiento * c.A - GF.G * (c.W + c.t) + c.U) / media(e.qN) + c.W + c.t - c.U) / c.A; p.asiento = sigma(e, e.D) - u(e, e.D) + presionAsiento(e, x.b, x.l); p.N = min(p.hundimiento, p.asiento) * c.A - (c.W + c.t - c.U); }
    else { const r = comprobar(e); if (!r.flota && !r.vuelca) { p.hundimiento = r.adm.hundimiento; p.asiento = r.adm.asiento; p.p = r.p; p.cumple = r.cumple; } }
  }
  return v;
}

const API = {NORMAS, GR, GF, media, combinaciones, GW, crear, sigma, u, factoresN, hundimiento, mecanismos, asiento, presionAsiento, limite, enEsquina, presiones, cargas, comprobar, cargaAdmisible, anchoNecesario, abaco};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.ZAPATAS = API;
})(typeof window === 'undefined' ? globalThis : window);
