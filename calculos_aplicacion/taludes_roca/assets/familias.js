/* Medidas de campo y clasificación del talud.
   MEDIDAS: lee orientaciones, las agrupa en familias por la cercanía de sus polos y da la media de Fisher.
   SMR: slope mass rating de Romana (1985), con las funciones continuas de Tomás y otros (2007).
   Orientaciones: buzamiento y dirección de buzamiento, en grados. Ejes: x al este, y al norte, z hacia arriba. */
(raiz => {
'use strict';
const {sin, cos, acos, asin, atan, atan2, abs, max, min, hypot, exp, log, PI} = Math, G = PI / 180;
const norma360 = a => (a % 360 + 360) % 360, difer = (a, b) => abs((a - b + 540) % 360 - 180), punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const normal = ([b, d]) => [sin(b * G) * sin(d * G), sin(b * G) * cos(d * G), cos(b * G)], plano = v => { const m = hypot(...v) * (v[2] < 0 ? -1 : 1), u = v.map(c => c / m); return [acos(min(1, u[2])) / G, norma360(atan2(u[0], u[1]) / G)]; };

/* ---------- Medidas ---------- */
/* Una medida por línea: dos números separados por espacio, tabulador, «;», «/» o «|». Vale la coma decimal.
   orden: 'bd' buzamiento y dirección, 'db' al revés, 'auto' lo deduce si algún primer valor pasa de 90 */
function leer(texto, orden = 'auto') {
  const v = [], malas = [];
  String(texto).split(/\r?\n/).forEach((l, i) => {
    if (!l.trim()) return; let t = l.replace(/[°º"]/g, ' ').split(/[\s;/|]+/).map(x => x.replace(/,$/, '')).filter(Boolean); if (t.length === 1) t = t[0].split(',');
    const n = t.map(x => x === '' ? NaN : +x.replace(',', '.')).slice(0, 2); if (n.length < 2 || !n.every(Number.isFinite)) { if (v.length || /^[\s\d]/.test(l)) malas.push(i + 1); return; } v.push([n[0], n[1], i + 1]);      // sin números al principio: es una cabecera
  });
  const inverso = orden === 'db' || orden === 'auto' && v.some(p => p[0] > 90) && !v.some(p => p[1] > 90), planos = [];
  for (const [a, b, i] of v) { const p = inverso ? [b, a] : [a, b]; if (p[0] < 0 || p[0] > 90 || p[1] < 0 || p[1] > 360) malas.push(i); else planos.push([p[0], norma360(p[1])]); }
  return {planos, malas: malas.sort((a, b) => a - b), inverso};
}
/* Media de unos planos y dispersión de Fisher. cono: radio del cono de confianza del 95 % para la media */
function media(planos, eje) {
  let m = eje ?? normal(planos[0]), v = planos.map(normal), R = 0; const N = v.length;
  for (let i = 0; i < 20; i++) { v = v.map(u => punto(u, m) < 0 ? u.map(c => -c) : u); const s = v.reduce((a, u) => a.map((c, k) => c + u[k]), [0, 0, 0]); R = hypot(...s); m = s.map(c => c / R); }
  const [buz, dir] = plano(m), c = N > 1 ? 1 - (N - R) / R * (20 ** (1 / (N - 1)) - 1) : NaN; return {buz, dir, N, R, K: N > 1 && N - R > 1e-9 ? (N - 1) / (N - R) : Infinity, cono: N > 1 ? acos(max(-1, min(1, c))) / G : null, eje: m};
}
/* Agrupa por densidad: toma el polo con más vecinos dentro del cono, centra el cono en su media y separa el grupo.
   Al final cada medida va a la familia más cercana. angulo: semiángulo del cono; minimo: medidas para formar familia */
function agrupar(planos, {angulo = 25, minimo = null, maximo = 6} = {}) {
  const v = planos.map(normal), n = v.length, corte = cos(angulo * G), quiere = minimo ?? max(3, Math.ceil(.05 * n)), libre = v.map(() => true), centros = [];
  const dentro = c => v.map((u, i) => libre[i] && abs(punto(u, c)) >= corte ? i : -1).filter(i => i >= 0), centra = (idx, c) => media(idx.map(i => planos[i]), c).eje;
  while (centros.length < maximo) {
    let c = null, mejor = 0; for (let i = 0; i < n; i++) if (libre[i]) { let s = 0; for (let j = 0; j < n; j++) if (libre[j]) { const p = abs(punto(v[i], v[j])); if (p >= corte) s += 1 + (p - corte) / (1 - corte); } if (s > mejor) { mejor = s; c = v[i]; } }
    if (!c) break; let idx = dentro(c); for (let k = 0; k < 30; k++) { const m = centra(idx, c), q = dentro(m); const igual = q.length === idx.length && q.every((x, i) => x === idx[i]); c = m; idx = q; if (igual || !q.length) break; }
    if (idx.length < quiere) break; centros.push(c); for (const i of idx) libre[i] = false;
  }
  let cual = [], g = []; for (let k = 0; k < 30; k++) {
    const nuevo = v.map(u => { let m = -1, p = corte; centros.forEach((c, j) => { const q = abs(punto(u, c)); if (q >= p) { p = q; m = j; } }); return m; }), igual = nuevo.every((x, i) => x === cual[i]); cual = nuevo;
    centros.forEach((c, j) => { const w = planos.filter((_, i) => cual[i] === j); if (w.length) centros[j] = media(w, c).eje; }); if (igual) break;
  }
  g = centros.map((c, j) => ({j, planos: planos.filter((_, i) => cual[i] === j)})).filter(f => f.planos.length >= min(quiere, 2)).map(f => ({...f, ...media(f.planos, centros[f.j])})).sort((a, b) => b.N - a.N);
  const pos = new Map(g.map((f, i) => [f.j, i])); return {familias: g, cual: cual.map(c => pos.get(c) ?? -1), sueltas: cual.filter(c => !pos.has(c)).length};
}
/* Densidad de polos en una dirección, en múltiplos de la que habría si se repartieran por igual. Núcleo de Fisher */
function densidad(planos, k = 60) { const v = planos.map(normal), f = k / (1 - exp(-k)) / v.length; return u => { let s = 0; for (const p of v) { const c = abs(punto(p, u)); s += exp(k * (c - 1)); } return s * f; }; }

/* ---------- SMR ---------- */
const EXCAVACION = {natural: ['Talud natural', 15], precorte: ['Precorte', 10], suave: ['Voladura suave', 8], normal: ['Voladura normal o mecánica', 0], deficiente: ['Voladura deficiente', -8]};
const CLASES = [['V', 'Muy mala', 'Totalmente inestable'], ['IV', 'Mala', 'Inestable'], ['III', 'Media', 'Parcialmente estable'], ['II', 'Buena', 'Estable'], ['I', 'Muy buena', 'Totalmente estable']];
const MEDIDA = [['Vb', 'Reexcavación, o muro de gravedad o anclado'], ['Va', 'Muro de gravedad o anclado, o reexcavación'], ['IVb', 'Hormigón proyectado armado sistemático, muro de pie, reexcavación y drenaje profundo'], ['IVa', 'Anclajes, hormigón proyectado sistemático, muro de pie o reexcavación, y drenaje'], ['IIIb', 'Cuneta o malla, bulones sistemáticos o anclajes, hormigón proyectado y muro de pie u hormigón de relleno'], ['IIIa', 'Cuneta o malla, bulones ocasionales o sistemáticos y hormigón proyectado en zonas'], ['IIb', 'Cuneta o malla y bulones ocasionales o sistemáticos'], ['IIa', 'Nada, cuneta o valla en el pie, y algún bulón'], ['Ib', 'Nada, o saneo'], ['Ia', 'Ninguna']];
const clase = v => { const r = Math.round(v), k = max(0, min(4, Math.ceil(r / 20) - 1)), m = max(0, min(9, Math.ceil(r / 10) - 1)); return {n: CLASES[k][0], calidad: CLASES[k][1], estabilidad: CLASES[k][2], k, sub: MEDIDA[m][0], medidas: MEDIDA[m][1]}; };
/* Talud `beta` / `alfa`; junta o arista de cuña `buz` / `dir`. Si se aparta más de 90° de la dirección del talud, es vuelco */
function smr({beta, alfa, buz, dir, rmr, excavacion = 'normal', cuna = false}) {
  const des = difer(dir, alfa), vuelco = des > 90, F4 = EXCAVACION[excavacion][1]; if (cuna && vuelco) return null;
  const A = vuelco ? 180 - des : des, B = buz, C = vuelco ? buz + beta : buz - beta, z = 1e-9, F = {
    F1: A > 30 ? .15 : A > 20 ? .4 : A > 10 ? .7 : A > 5 ? .85 : 1, F2: vuelco ? 1 : B < 20 ? .15 : B < 30 ? .4 : B < 35 ? .7 : B <= 45 ? .85 : 1,
    F3: vuelco ? C < 110 ? 0 : C <= 120 ? -6 : -25 : C > 10 ? 0 : C > z ? -6 : C >= -z ? -25 : C >= -10 ? -50 : -60};
  const at = x => atan(x) / G, c = {F1: 16 / 25 - 3 / 500 * at((A - 17) / 10), F2: vuelco ? 1 : 9 / 16 + at(17 / 100 * B - 5) / 195, F3: vuelco ? -13 - at(C - 120) / 7 : -30 + at(C) / 3}, total = f => max(0, min(100, rmr + f.F1 * f.F2 * f.F3 + F4));
  return {tipo: vuelco ? 'vuelco' : cuna ? 'cuna' : 'plana', A, B, C, ...F, F4, smr: total(F), continua: {...c, smr: total(c)}};
}

const API = {MEDIDAS: {leer, media, agrupar, densidad, normal, plano}, SMR: {smr, clase, EXCAVACION}};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else Object.assign(raiz, API);
})(typeof window === 'undefined' ? globalThis : window);
