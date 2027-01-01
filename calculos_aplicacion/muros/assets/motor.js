/* Motor de comprobación de muros, igual que muros.py. Si cambias un cálculo, cámbialo en los dos.
   Ejes: x desde la arista de la puntera hacia el trasdós; y desde el plano de apoyo hacia arriba.
   Unidades: kN, m, kPa y grados. */
(function (raiz) {
'use strict';
const {PI, sin, cos, tan, atan, sqrt, exp, max, min, abs} = Math, GAMMA_W = 9.81, rad = g => g * PI / 180, INF = Infinity;
const EXIGIDOS = {
  normales: {hundimiento: [3, 2.6, 2.2], deslizamiento: [1.5, 1.3, 1.1], vuelco_plastico: [1.5, 1.3, 1.1], vuelco_rigido: [2, 1.8, 1.5]},
  reducidos: {hundimiento: [2.6, 2.4, 2.1], deslizamiento: [1.3, 1.2, 1.05], vuelco_plastico: [1.3, 1.2, 1.05], vuelco_rigido: [1.8, 1.6, 1.4]}
};
/* Eurocódigo 7 con el anejo nacional español: enfoque 2, con resistencias entre γR (tablas A.5 y A.13). En la estabilidad global, enfoque 3:
   sobrecarga por 1,3 y terreno minorado (tabla A.4b), que es lo mismo que exigir ese coeficiente */
const EC7 = {obras: {otras: {nombre: 'Carreteras y otras obras', hundimiento: 1.85, deslizamiento: 1.1, global: [1.5, 1.15]}, edificacion: {nombre: 'Edificación', hundimiento: 2.15, deslizamiento: 1.1, global: [1.8, 1.3]}}, pasivo: 2, sobrecarga_global: 1.3,
  // P: pesos · E y EQ: empuje del terreno y del agua, y lo que añade la sobrecarga, horizontal y vertical · Q: sobrecarga sobre el talón · U: subpresión
  desfavorable: {P: 1.35, Eh: 1.35, Ev: 1.35, EQh: 1.5, EQv: 1.5, Q: 1.5, U: 1}, favorable: {P: 1, Eh: 1.35, Ev: 1, EQh: 1.5, EQv: 0, Q: 0, U: 1.35}, accidental: {P: 1, Eh: 1, Ev: 1, EQh: 1, EQv: 1, Q: 1, U: 1}};
const MODOS = {guia: ['deslizamiento', 'vuelco_rigido', 'vuelco_plastico', 'hundimiento'], ec7: ['deslizamiento', 'hundimiento']};
const NOMBRES = {deslizamiento: 'Deslizamiento', vuelco_rigido: 'Vuelco rígido', vuelco_plastico: 'Vuelco plástico', hundimiento: 'Hundimiento'};
const exige = (c, t) => { if (!c) throw new Error(t); }, coma = x => String(+x.toPrecision(6)).replace('.', ',');
const suma = v => v.reduce((s, x) => s + x, 0);

/* ---------- Datos ---------- */
function crearMuro(d) {
  const m = {canto: .5, puntera: 0, talon: 0, desplome: 0, gamma: 25, tacon: 0, tacon_ancho: 0, largo: null, ...d};
  exige(m.altura > 0 && m.coronacion > 0 && m.gamma > 0, 'Muro: altura, coronación y peso específico deben ser positivos');
  exige(min(m.canto, m.puntera, m.talon, m.desplome, m.tacon, m.tacon_ancho) >= 0, 'Muro: hay dimensiones negativas');
  exige(m.base >= m.coronacion + m.desplome - 1e-9, 'Muro: el espesor en el arranque debe ser al menos la coronación más el desplome');
  exige(!(m.canto === 0 && m.puntera + m.talon > 0), 'Muro: con puntera o talón, la zapata necesita canto');
  m.B = m.puntera + m.base + m.talon; m.H = m.altura + m.canto;
  m.trasera = max(0, m.base - m.coronacion - m.desplome); m.x_coronacion = m.puntera + m.desplome + m.coronacion;
  exige(!(m.tacon > 0) || m.tacon_ancho > 0 && m.tacon_ancho <= m.B, 'Muro: el ancho del tacón debe estar entre 0 y el de la zapata');
  exige(m.largo === null || m.largo >= m.B, 'Muro: la longitud no puede ser menor que el ancho de la zapata');
  return m;
}
function crearCapas(v, talud) {
  const c = v.map(x => ({c: 0, ...x})).sort((a, b) => a.techo - b.techo);
  for (const x of c) {
    exige(x.gamma > 0 && x.gamma <= x.gamma_sat, x.nombre + ': debe cumplirse 0 < γ ≤ γ saturado');
    exige(x.phi > 0 && x.phi <= 50 && x.c >= 0 && x.techo >= 0, x.nombre + ': φ entre 0 y 50 grados; cohesión y techo no negativos');
  }
  exige(c.length && c[0].techo === 0, 'La primera capa del trasdós debe tener techo = 0');
  exige(new Set(c.map(x => x.techo)).size === c.length, 'Hay dos capas del trasdós con el mismo techo');
  for (const x of c) exige(talud <= x.phi, x.nombre + ': el talud del terreno (' + coma(talud) + '°) supera su rozamiento (' + coma(x.phi) + '°)');
  return c;
}
function crearCimiento(d) {
  const c = {c: 0, su: null, D: 0, agua: null, prefabricado: false, tan_contacto: null, c_contacto: null, talud: 0, resguardo: 0, ...d};
  exige(c.gamma > 0 && c.gamma <= c.gamma_sat, 'Cimiento: debe cumplirse 0 < γ ≤ γ saturado');
  exige(c.phi >= 0 && c.phi <= 50 && c.c >= 0 && c.D >= 0 && c.resguardo >= 0, 'Cimiento: φ entre 0 y 50 grados; c, D y resguardo no negativos');
  exige(c.phi > 0 || c.c > 0, 'Cimiento: hace falta rozamiento o cohesión');
  exige((c.su === null || c.su > 0) && (c.agua === null || c.agua >= 0), 'Cimiento: la resistencia sin drenaje debe ser positiva y el agua no puede quedar sobre el plano de apoyo');
  exige(c.talud >= 0 && c.talud < 60, 'Cimiento: el talud debe estar entre 0 y 60 grados');
  exige((c.tan_contacto ?? 0) >= 0 && (c.c_contacto ?? 0) >= 0, 'Cimiento: los parámetros del contacto no pueden ser negativos');
  return c;
}
function crearAcciones(d) {
  const a = {sobrecarga: 0, psi1: 1, psi2: 1, talud: 0, delta: null, agua: null, agua_fallo: 0, kh: 0, kv: 0, pasivo: false, limite_pasivo: .1, ...d};
  exige(a.sobrecarga >= 0 && a.psi1 >= 0 && a.psi1 <= 1 && a.psi2 >= 0 && a.psi2 <= 1, 'Acciones: sobrecarga no negativa y fracciones entre 0 y 1');
  exige(a.talud >= 0 && a.talud < 50 && (a.delta === null || a.delta >= 0 && a.delta < 50), 'Acciones: talud y δ deben estar entre 0 y 50 grados');
  exige((a.agua ?? 0) >= 0 && (a.agua_fallo ?? 0) >= 0, 'Acciones: el agua no puede quedar por encima de la coronación');
  exige(a.kh >= 0 && a.kh < .5 && a.kv >= 0 && a.kv < .5 && a.limite_pasivo >= 0 && a.limite_pasivo <= 1, 'Acciones: coeficientes sísmicos entre 0 y 0,5 y límite del pasivo entre 0 y 1');
  return a;
}

/* ---------- Empujes: Coulomb y, con eta, Mononobe-Okabe ---------- */
function ka(phi, delta = 0, alfa = 0, beta = 0, eta = 0) {
  const f = rad(phi), d = rad(delta), a = rad(alfa), b = rad(beta); let r = 0;
  if (b + eta > f + 1e-12) exige(eta !== 0, 'El talud del terreno (' + coma(beta) + '°) supera el rozamiento del relleno (' + coma(phi) + '°)');
  else r = sqrt(max(0, sin(f + d) * sin(f - b - eta) / (cos(d + a + eta) * cos(b - a))));
  return cos(f - a - eta) ** 2 / (cos(eta) * cos(a) ** 2 * cos(d + a + eta) * (1 + r) ** 2);
}
function fuerzas(t) {     // [horizontal, vertical, x, y] del terreno y del agua
  const h = t.y1 - t.y2, out = [];
  for (const [a, b, ch, cv] of [[t.p1, t.p2, cos(t.angulo), sin(t.angulo)], [t.u1, t.u2, 1, tan(t.alfa)]]) {
    const E = (a + b) / 2 * h; if (!(E > 0)) continue;
    const r = (a + 2 * b) / (3 * (a + b)); out.push([E * ch, E * cv, t.x1 + r * (t.x2 - t.x1), t.y1 - r * h]);
  }
  return out;
}
function trasdos(m, capas, beta, agua) {
  const yw = agua === null ? -INF : m.H - agua, tb = tan(rad(beta));
  const superficie = x => m.H + max(0, x - m.x_coronacion) * tb;
  const capa = y => { const z = m.H - y; let k = capas[0]; for (const c of capas) if (c.techo <= z + 1e-12) k = c; return k; };
  const cortes = (y1, y2, ...mas) => [y1, ...[...new Set([...capas.slice(1).map(c => m.H - c.techo), yw, ...mas].filter(y => y > y2 + 1e-9 && y < y1 - 1e-9))].sort((a, b) => b - a), y2];
  const peso = (y1, y2) => { const n = cortes(y1, y2); let s = 0; for (let i = 0; i + 1 < n.length; i++) { const y = (n[i] + n[i + 1]) / 2, c = capa(y); s += (y < yw ? c.gamma_sat : c.gamma) * (n[i] - n[i + 1]); } return s; };
  const u = y => GAMMA_W * max(0, yw - y);
  function tramos(y1, y2, x1, x2, q, delta, kh = 0, kv = 0, virtual = false) {
    const sup = superficie(x1), alfa = y1 > y2 ? atan((x2 - x1) / (y1 - y2)) : 0, a = alfa * 180 / PI, fq = cos(alfa) / cos(alfa - rad(beta)), out = [], n = cortes(y1, y2);
    for (let i = 0; i + 1 < n.length; i++) {
      const ya = n[i], yb = n[i + 1], ym = (ya + yb) / 2, c = capa(ym), d = min(delta ?? (virtual ? beta : 2 * c.phi / 3), c.phi);
      const eta = kh ? atan(kh / (1 - kv) * (ym < yw ? c.gamma_sat / (c.gamma_sat - GAMMA_W) : 1)) : 0, K = ka(c.phi, d, a, beta, eta) * (1 - kv);
      const [p1, p2] = [ya, yb].map(y => K * (peso(sup, y) - u(y) + q * fq) - 2 * c.c * sqrt(K)), y0 = ya - (ya - yb) * p1 / (p1 - p2);
      const trozos = p1 < 0 && p2 > 0 ? [[ya, y0, 0, 0], [y0, yb, 0, p2]] : p2 < 0 && p1 > 0 ? [[ya, y0, p1, 0], [y0, yb, 0, 0]] : [[ya, yb, p1, p2]];
      for (const [s1, s2, r1, r2] of trozos) { const x = s => x1 + (x2 - x1) * (y1 - s) / (y1 - y2); out.push({y1: s1, y2: s2, p1: max(r1, 0), p2: max(r2, 0), u1: u(s1), u2: u(s2), x1: x(s1), x2: x(s2), angulo: rad(d) + alfa, alfa}); }
    }
    return out;
  }
  function tierras(x0) {      // [peso, x, y] del terreno entre el trasdós (o x0) y el plano del talón
    const out = []; if (m.talon === 0) return out;
    const izq = y => max(m.x_coronacion + (y > m.H ? (y - m.H) / tb : m.trasera * (m.H - y) / m.altura), x0), quiebro = [];
    if (x0 > m.x_coronacion) { quiebro.push(m.H + (x0 - m.x_coronacion) * tb); if (m.trasera > 0) quiebro.push(m.H - (x0 - m.x_coronacion) * m.altura / m.trasera); }
    const n = cortes(superficie(m.B), m.canto, m.H, ...quiebro);
    for (let i = 0; i + 1 < n.length; i++) {
      const ym = (n[i] + n[i + 1]) / 2, h = n[i] - n[i + 1], c = capa(ym), g = ym < yw ? c.gamma_sat : c.gamma, y = [n[i], ym, n[i + 1]], x = y.map(izq), w = x.map(v => m.B - v);
      const S = f => h * (f(0) + 4 * f(1) + f(2)) / 6, A = S(j => w[j]);
      if (A > 1e-12) out.push([g * A, S(j => (m.B ** 2 - x[j] ** 2) / 2) / A, S(j => w[j] * y[j]) / A]);
    }
    return out;
  }
  return {m, superficie, tramos, tierras, u, yw, capa};
}
function trozo(s, y1, y2) {     // parte de un tramo entre dos alturas
  const k = y => (s.y1 - y) / (s.y1 - s.y2), v = (a, b, y) => a + k(y) * (b - a);
  return {...s, y1, y2, p1: v(s.p1, s.p2, y1), p2: v(s.p1, s.p2, y2), u1: v(s.u1, s.u2, y1), u2: v(s.u1, s.u2, y2), x1: v(s.x1, s.x2, y1), x2: v(s.x1, s.x2, y2)};
}
const debajo = (ts, y) => ts.filter(s => s.y2 < y - 1e-12).map(s => s.y1 > y ? trozo(s, y, s.y2) : s);
const encima = (ts, y) => ts.filter(s => s.y1 > y + 1e-12).map(s => s.y2 < y ? trozo(s, s.y1, y) : s);

/* ---------- Hundimiento, 4.5.5 ---------- */
function factoresN(phi) {
  if (phi === 0) return [1, PI + 2, 0];
  const t = tan(rad(phi)), nq = (1 + sin(rad(phi))) / (1 - sin(rad(phi))) * exp(PI * t);
  return [nq, (nq - 1) / t, 2 * (nq - 1) * t];
}
function sobrecargaTalud(cim, B, raizN, phi) {     // figura 4.7: [q, psi]
  let peso = cim.gamma; const tw = tan(rad(cim.talud)), tf = tan(rad(phi));
  if (cim.talud === 0) return [peso * cim.D, 0];
  const suelo = s => cim.D - max(0, s - cim.resguardo) * tw;
  const exceso = s => { const psi = atan(max(0, -suelo(s)) / s); return sqrt(s * s + min(0, suelo(s)) ** 2) - B * raizN * exp(-2 * psi * tf); };
  let lo = 1e-9, hi = max(B * raizN, 1e-6), s = 0;
  for (let i = 0; i < 80; i++) { s = (lo + hi) / 2; if (exceso(s) < 0) lo = s; else hi = s; }
  const psi = atan(max(0, -suelo(s)) / s), L = psi === 0 ? s : s / cos(psi), base = x => psi === 0 ? 0 : -x * tan(psi);
  if (cim.agua !== null && -suelo(s) > cim.agua) peso = cim.gamma_sat - GAMMA_W;
  const pts = [0, min(cim.resguardo, s), s]; let Mx = 0;
  for (let i = 0; i < 2; i++) { const a = pts[i], b = pts[i + 1]; if (b > a) { const h = [a, (a + b) / 2, b]; Mx += peso * (b - a) * suma(h.map((x, j) => (j === 1 ? 4 : 1) * (suelo(x) - base(x)) * x)) / 6; } }
  return [max(0, 2 * Mx / L ** 2), psi];
}
function presionHundimiento(cim, B, tanD, H = 0, largo = null, corto = false, hw = null) {
  const phi = corto ? 0 : cim.phi, c = corto ? cim.su : cim.c; let [nq, nc, ng] = factoresN(phi), iq, ic, ig;
  if (cim.prefabricado) ng /= 2;
  if (phi > 0) { iq = max(0, 1 - .7 * tanD) ** 3; ic = max(0, (iq * nq - 1) / (nq - 1)); ig = max(0, 1 - tanD) ** 3; }
  else { const r = H / (B * c); iq = 1; ig = 0; ic = r > 1 ? 0 : (1 + sqrt(1 - r)) / 2; }
  const s = largo ? B / largo : 0, sq = 1 + s * nq / nc, sg = 1 - .3 * s, [q, psi] = sobrecargaTalud(cim, B, sqrt(iq * nq), phi);
  const tq = max(0, 1 - .5 * tan(psi)) ** 5, tc = phi > 0 ? max(0, (tq * nq - 1) / (nq - 1)) : 1 - .4 * psi, gs = cim.gamma_sat - GAMMA_W;
  const g = hw === null ? cim.gamma : min(cim.gamma, gs + .6 * (cim.gamma - gs) * hw / B);
  const partes = [q * nq * iq * sq * tq, c * nc * ic * sq * tc, .5 * g * B * ng * ig * sg * tq];
  return {p: suma(partes), partes, N: [nq, nc, ng], i: [iq, ic, ig], s: [sq, sq, sg], t: [tq, tc, tq], q, psi, gamma: g};
}

/* Anejo D del Eurocódigo 7, con la fuerza según B. El peso con agua y el talud, como la guía del Ministerio con Eurocódigo 7 */
function presionEC7(cim, B, H, V, largo = null, corto = false, hw = null) {
  const phi = corto ? 0 : cim.phi, c = corto ? cim.su : cim.c, [nq, nc, ng] = factoresN(phi), s = largo ? B / largo : 0, t = tan(rad(phi)), m = (2 + s) / (1 + s); let iq = 1, ic, ig = 1, sq = 1, sc;
  if (phi > 0) { const x = max(0, 1 - H / (V + B * c / t)); iq = x ** m; ig = x ** (m + 1); ic = max(0, iq - (1 - iq) / (nc * t)); sq = 1 + s * sin(rad(phi)); sc = (sq * nq - 1) / (nq - 1); } else { const r = H / (B * c); ic = r > 1 ? 0 : (1 + sqrt(1 - r)) / 2; sc = 1 + .2 * s; }
  const sg = 1 - .3 * s, [q, psi] = sobrecargaTalud(cim, B, sqrt(iq * nq), phi), tq = max(0, 1 - .5 * tan(psi)) ** 5, tc = phi > 0 ? max(0, (tq * nq - 1) / (nq - 1)) : 1 - .4 * psi, gs = cim.gamma_sat - GAMMA_W, g = hw === null ? cim.gamma : min(cim.gamma, gs + (cim.gamma - gs) * hw / (1.5 * B));
  const partes = [q * nq * iq * sq * tq, c * nc * ic * sc * tc, .5 * g * B * ng * ig * sg * tq]; return {p: suma(partes), partes, N: [nq, nc, ng], i: [iq, ic, ig], s: [sq, sc, sg], t: [tq, tc, tq], q, psi, gamma: g};
}

/* ---------- Comprobaciones ---------- */
function pesosMuro(m) {
  const y = m.canto, h = m.altura;
  return [[m.desplome * h / 2 * m.gamma, m.puntera + 2 * m.desplome / 3, y + h / 3], [m.coronacion * h * m.gamma, m.puntera + m.desplome + m.coronacion / 2, y + h / 2],
    [m.trasera * h / 2 * m.gamma, m.x_coronacion + m.trasera / 3, y + h / 3], [m.B * m.canto * m.gamma, m.B / 2, y / 2], [m.tacon * m.tacon_ancho * m.gamma, m.B - m.tacon_ancho / 2, -m.tacon / 2]].filter(p => p[0] > 0);
}
function planosDe(m, t) {
  if (m.talon > 0) return [[t.superficie(m.B), 0, m.B, m.B, true]];
  const p = [[m.H, m.canto, m.x_coronacion, m.B, false]]; return m.canto > 0 ? [...p, [m.canto, 0, m.B, m.B, false]] : p;
}
const empujeEn = (t, planos, q, delta, kh = 0, kv = 0) => planos.flatMap(([y1, y2, x1, x2, virtual]) =>
  x1 === x2 && !virtual ? debajo(t.tramos(t.m.H, y2, x1, x2, q, delta, kh, kv), y1) : t.tramos(y1, y2, x1, x2, q, delta, kh, kv, virtual));
const total = fs => fs.reduce((s, [h, v, x, y]) => [s[0] + h, s[1] + v, s[2] + h * y, s[3] + v * x], [0, 0, 0, 0]);
const terreno = ts => total(ts.filter(t => t.p1 + t.p2 > 0).flatMap(t => fuerzas(t).slice(0, 1)));
const incremento = (est, sis, y0, alto, x) => { const a = terreno(est), b = terreno(sis); return [b[0] - a[0], b[1] - a[1], x, y0 + .6 * alto]; };

function comprobar(d) {
  const norma = d.norma ?? 'guia', obra = d.obra ?? 'otras'; exige(MODOS[norma], 'La norma es guia o ec7'); exige(EC7.obras[obra], 'La obra es otras o edificacion');
  const tabla = EXIGIDOS[d.exigidos ?? 'normales']; exige(tabla, 'Los coeficientes exigidos son normales o reducidos');
  const m = crearMuro(d.muro), a = crearAcciones(d.acciones ?? {}), capas = crearCapas(d.rellenos, a.talud), cim = crearCimiento(d.cimiento);
  const lista = [['Casi permanente', 0, a.psi2, a.agua, 0, false], ['Característica', 1, 1, a.agua, 0, false]];
  if (cim.su !== null) lista.push(['Corto plazo', 1, a.psi2, a.agua, 0, true]);
  if (a.agua_fallo !== null && a.agua_fallo < (a.agua ?? INF) && a.agua_fallo < m.H) lista.push(['Accidental: fallo del drenaje', 2, a.psi1, a.agua_fallo, 0, false]);
  if (a.kh > 0) lista.push(['Accidental: sismo', 2, a.psi2, a.agua, a.kh, false]);
  // En el Eurocódigo, la casi permanente y la característica se juntan en la persistente, con la sobrecarga entera
  const ec7 = norma === 'ec7', combinaciones = ec7 ? lista.filter(x => x[0] !== 'Casi permanente').map(([n, g, psi, ...x]) => combinacionEC7(m, capas, cim, a, EC7.obras[obra], g < 2 && !x[2] ? 'Persistente' : n, g < 2 ? 0 : 2, g < 2 ? 1 : psi, ...x)) : lista.map(x => combinacion(m, capas, cim, a, tabla, ...x));
  return {norma, obra, muro: m, capas, cimiento: cim, acciones: a, combinaciones, avisos: avisos(m, capas, cim, a, combinaciones, ec7), cumple: combinaciones.every(c => c.cumple)};
}
/* Combinación con menos margen en un modo de fallo */
const critica = (r, modo) => r.combinaciones.reduce((m, c) => { const f = x => x.comprobaciones[modo].F / x.comprobaciones[modo].exigido; return f(c) < f(m) ? c : m; });

function combinacion(m, capas, cim, a, tabla, nombre, grupo, psi, agua, kh, corto) {
  const t = trasdos(m, capas, a.talud, agua), q = psi * a.sobrecarga, planos = planosDe(m, t), estatico = empujeEn(t, planos, q, a.delta), zona = m.talon > 0 ? m.B - m.x_coronacion : 0;
  const opciones = q > 0 && zona > 0 ? [false, true] : [false], hipotesis = [];
  for (const signo of kh && a.kv ? [1, -1] : [0]) {
    const kv = signo * a.kv, sismico = kh ? empujeEn(t, planos, q, a.delta, kh, kv) : null;
    for (const conQ of opciones) {
      const h = hipotesisDe(m, t, cim, a, estatico, sismico, planos, q, conQ, zona, kh, kv, corto, tabla, grupo), txt = [];
      if (opciones.length > 1) txt.push(conQ ? 'sobrecarga también sobre el talón' : 'sobrecarga solo detrás del muro');
      if (kv) txt.push('sismo vertical hacia ' + (kv > 0 ? 'arriba' : 'abajo'));
      h.texto = txt.join(' y '); hipotesis.push(h);
    }
  }
  const peor = modo => hipotesis.reduce((x, h) => h.F[modo] < x.F[modo] ? h : x), comprobaciones = {};
  for (const modo in NOMBRES) { const h = peor(modo), F = h.F[modo], exigido = tabla[modo][grupo]; comprobaciones[modo] = {modo, F, exigido, hipotesis: h.texto, cumple: F >= exigido - 1e-9}; }
  const mayor = f => hipotesis.reduce((x, h) => abs(f(h)) > abs(f(x)) ? h : x), pie = h => h.esfuerzos.ley.at(-1).M;
  const esfuerzos = {puntera: mayor(h => h.esfuerzos.puntera.M).esfuerzos.puntera, talon: mayor(h => h.esfuerzos.talon.M).esfuerzos.talon, alzado: mayor(pie).esfuerzos.alzado, ley: mayor(pie).esfuerzos.ley};
  return {nombre, grupo, psi, agua, kh, corto, comprobaciones, base: peor('hundimiento'), esfuerzos, tramos: estatico, hipotesis, cumple: Object.values(comprobaciones).every(c => c.cumple)};
}

function hipotesisDe(m, t, cim, a, estatico, sismico, planos, q, conQ, zona, kh, kv, corto, tabla, grupo) {
  const fs = [...pesosMuro(m), ...t.tierras(0)].map(([W, x, y]) => [kh * W, (1 - kv) * W, x, y]);
  if (conQ) fs.push([0, q * zona / cos(rad(a.talud)), m.x_coronacion + zona / 2, 0]);
  const empujes = estatico.flatMap(fuerzas);
  if (sismico) empujes.push(incremento(estatico, sismico, 0, planos[0][0], m.talon > 0 ? m.B : m.x_coronacion + m.trasera / 2));
  const uTalon = t.u(0), U = uTalon * m.B / 2; let [H, V, Mh, Mv] = total([...fs, ...empujes]); V -= U; Mv -= U * 2 * m.B / 3;
  const E = total(empujes), F = {deslizamiento: 0, vuelco_rigido: 0, vuelco_plastico: 0, hundimiento: 0}, out = {H, V, Mv, Mh, U, E: [E[0], E[1]], conQ, F};
  if (V <= 0) return Object.assign(out, {x: null, e: null, B: 0, tanD: INF, sigma: null, contacto: 0, hundimiento: null, p: INF, d: null, R: 0, esfuerzos: esfuerzosDe(m, t, a, q, conQ, kh, kv, null, uTalon, 0)});
  const x = (Mv - Mh) / V, Be = max(0, 2 * min(x, m.B - x)), tanD = H / V;
  let fc, cc, R = 0;
  if (corto) { fc = 0; cc = cim.su; } else {
    fc = .8 * tan(rad(cim.phi)); cc = cim.c; if (cim.prefabricado) { fc = min(fc, .6); cc = 0; }
    fc = cim.tan_contacto ?? fc; cc = cim.c_contacto ?? cc;
  }
  if (a.pasivo) { const g = cim.agua === null || cim.agua >= m.tacon ? cim.gamma : cim.gamma_sat - GAMMA_W; R = min(tan(rad(45 + (corto ? 0 : cim.phi) / 2)) ** 2 * g * (cim.D + m.tacon) ** 2 / 2, a.limite_pasivo * H); }
  F.deslizamiento = H > 0 ? (V * fc + Be * cc + R) / H : INF;
  F.vuelco_rigido = Mh > 0 ? Mv / Mh : INF;
  const hw = uTalon > 0 ? 0 : cim.agua; let hundimiento = null, dg = null;
  if (Be > 1e-6) {
    hundimiento = presionHundimiento(cim, Be, tanD, H, m.largo, corto, hw); F.hundimiento = hundimiento.p / (V / Be);
    const fd = tabla.deslizamiento[grupo], p = presionHundimiento(cim, Be, fd * tanD, fd * H, m.largo, corto, hw).p;
    dg = p > 0 ? V / (2 * p) : INF; F.vuelco_plastico = Mh > 0 ? max(0, V * (Mv / V - dg) / Mh) : INF;
  }
  const e = m.B / 2 - x; let sigma = null, contacto = 0;
  if (x > 0 && x < m.B) {
    if (abs(e) <= m.B / 6 + 1e-12) { sigma = [V / m.B * (1 + 6 * e / m.B), V / m.B * (1 - 6 * e / m.B)]; contacto = m.B; }
    else { contacto = 1.5 * Be; sigma = e > 0 ? [2 * V / contacto, 0] : [0, 2 * V / contacto]; }
  }
  return Object.assign(out, {x, e, B: Be, tanD, sigma, contacto, hundimiento, p: Be > 1e-6 ? V / Be : INF, d: dg, R, esfuerzos: esfuerzosDe(m, t, a, q, conQ, kh, kv, sigma, uTalon, contacto)});
}

/* Eurocódigo 7, enfoque 2: acciones mayoradas desde el principio, cada una según empuje o sujete. Los esfuerzos y los empujes que se
   dibujan siguen siendo los característicos. F: resistencia de cálculo entre la acción de cálculo */
function combinacionEC7(m, capas, cim, a, obra, nombre, grupo, psi, agua, kh, corto) {
  const c = combinacion(m, capas, cim, a, EXIGIDOS.normales, nombre, grupo, psi, agua, kh, corto), t = trasdos(m, capas, a.talud, agua), q = psi * a.sobrecarga, planos = planosDe(m, t), zona = m.talon > 0 ? m.B - m.x_coronacion : 0, acc = grupo === 2;
  const conq = c.tramos.flatMap(fuerzas), sinq = q > 0 ? empujeEn(t, planos, 0, a.delta).flatMap(fuerzas) : conq, hipotesis = [];
  for (const [nom, f] of acc ? [['', EC7.accidental]] : [['vertical desfavorable', EC7.desfavorable], ['vertical favorable', EC7.favorable]]) for (const signo of kh && a.kv ? [1, -1] : [0]) for (const conQ of q > 0 && zona > 0 && f.Q > 0 ? [false, true] : [false]) {
    const kv = signo * a.kv, fs = [...pesosMuro(m), ...t.tierras(0)].map(([W, x, y]) => [kh * W, f.P * (1 - kv) * W, x, y]); if (conQ) fs.push([0, f.Q * q * zona / cos(rad(a.talud)), m.x_coronacion + zona / 2, 0]);
    const ev = []; for (const [H, V, x, y] of sinq) ev.push([f.Eh * H, f.Ev * V, x, y]); if (q > 0) { for (const [H, V, x, y] of conq) ev.push([f.EQh * H, f.EQv * V, x, y]); for (const [H, V, x, y] of sinq) ev.push([-f.EQh * H, -f.EQv * V, x, y]); }
    if (kh) ev.push(incremento(c.tramos, empujeEn(t, planos, q, a.delta, kh, kv), 0, planos[0][0], m.talon > 0 ? m.B : m.x_coronacion + m.trasera / 2));
    const h = hipotesisEC7(m, t, cim, a, [...fs, ...ev], total(ev), f, conQ, corto, obra), txt = [nom]; if (q > 0 && zona > 0) txt.push(conQ ? 'sobrecarga también sobre el talón' : 'sobrecarga solo detrás del muro'); if (kv) txt.push('sismo vertical hacia ' + (kv > 0 ? 'arriba' : 'abajo')); h.texto = txt.filter(Boolean).join(', '); hipotesis.push(h);
  }
  const peor = modo => hipotesis.reduce((x, h) => h.F[modo] < x.F[modo] ? h : x), comprobaciones = {}; for (const modo of MODOS.ec7) { const h = peor(modo); comprobaciones[modo] = {modo, F: h.F[modo], exigido: 1, hipotesis: h.texto, cumple: h.F[modo] >= 1 - 1e-9}; }
  return {...c, comprobaciones, caracteristica: c.base, base: peor('hundimiento'), desliza: peor('deslizamiento'), hipotesis, psi_global: acc ? psi : EC7.sobrecarga_global, exigido_global: obra.global[acc ? 1 : 0], cumple: Object.values(comprobaciones).every(x => x.cumple)};
}
function hipotesisEC7(m, t, cim, a, fs, E, f, conQ, corto, obra) {
  const U = f.U * t.u(0) * m.B / 2, [H, Vt, Mh, Mt] = total(fs), F = {deslizamiento: 0, hundimiento: 0};
  const apoyo = (V, Mv) => { const x = V > 0 ? (Mv - Mh) / V : null; return [x, x === null ? 0 : max(0, 2 * min(x, m.B - x))]; }, V = Vt - U, Mv = Mt - U * 2 * m.B / 3, [xe, Be] = apoyo(V, Mv);
  // Sin drenaje el hundimiento va en tensiones totales: no se descuenta la subpresión
  const Vh = corto ? Vt : V, Mvh = corto ? Mt : Mv, [x, B] = corto ? apoyo(Vt, Mt) : [xe, Be], out = {H, V: Vh, Vd: V, Mv: Mvh, Mh, U, E: [E[0], E[1]], conQ, F, x, e: x === null ? null : m.B / 2 - x, B, tanD: Vh > 0 ? H / Vh : INF, sigma: null, contacto: 0, hundimiento: null, p: INF, d: null, R: 0, Rv: 0, Rh: 0};
  if (V > 0) {
    if (a.pasivo) { const g = cim.agua === null || cim.agua >= m.tacon ? cim.gamma : cim.gamma_sat - GAMMA_W; out.R = min(tan(rad(45 + (corto ? 0 : cim.phi) / 2)) ** 2 * g * (cim.D + m.tacon) ** 2 / 2 / EC7.pasivo, a.limite_pasivo * H); }
    const tc = cim.tan_contacto ?? min(.8 * tan(rad(cim.phi)), cim.prefabricado ? tan(rad(2 * cim.phi / 3)) : INF); out.Rh = (corto ? min(Be * cim.su / obra.deslizamiento, .4 * V) : V * tc / obra.deslizamiento) + out.R; F.deslizamiento = H > 0 ? out.Rh / H : INF;
  }
  if (B > 1e-6) { out.hundimiento = presionEC7(cim, B, H, Vh, m.largo, corto, t.u(0) > 0 ? 0 : cim.agua); out.p = Vh / B; out.Rv = out.hundimiento.p * B / obra.hundimiento; F.hundimiento = out.Rv / Vh; }
  return out;
}

/* Esfuerzos característicos. M positivo tracciona el trasdós, la cara inferior de la puntera y la superior del talón */
function esfuerzosDe(m, t, a, q, conQ, kh, kv, sigma, uTalon, contacto) {
  const delta = a.delta ?? (m.talon > 0 ? a.talud : null), plano = [m.H, m.canto, m.x_coronacion, m.x_coronacion + m.trasera, q, delta], est = t.tramos(...plano), sis = kh ? t.tramos(...plano, kh, kv) : null, ley = [], n = 40;
  for (let i = 0; i <= n; i++) {
    const z = m.altura * i / n, y = m.H - z, r = z / m.altura, xi = m.puntera + m.desplome * (m.altura - z) / m.altura, xt = m.x_coronacion + m.trasera * r, xc = (xi + xt) / 2, fs = encima(est, y).flatMap(fuerzas);
    if (sis && z > 0) fs.push(incremento(encima(est, y), encima(sis, y), y, z, xt - m.trasera * .6 * r));
    for (const [W, x, yy] of [[m.desplome * r * z / 2, xi + 2 * m.desplome * r / 3, y + z / 3], [m.coronacion * z, m.puntera + m.desplome + m.coronacion / 2, y + z / 2], [m.trasera * r * z / 2, m.x_coronacion + m.trasera * r / 3, y + z / 3]]) fs.push([kh * W * m.gamma, (1 - kv) * W * m.gamma, x, yy]);
    ley.push({z, espesor: xt - xi, N: suma(fs.map(f => f[1])), V: suma(fs.map(f => f[0])), M: suma(fs.map(f => f[0] * (f[3] - y) - f[1] * (f[2] - xc)))});
  }
  const pie = ley.at(-1), out = {ley, alzado: {N: pie.N, V: pie.V, M: pie.M}, puntera: {M: 0, V: 0}, talon: {M: 0, V: 0}}; if (!sigma) return out;
  const [s1, s2] = sigma, reaccion = x => (contacto >= m.B ? s1 + (s2 - s1) * x / m.B : max(0, s1 > 0 ? s1 * (1 - x / contacto) : s2 * (1 - (m.B - x) / contacto))) + uTalon * x / m.B;
  const integra = (x0, x1, brazo) => {
    const c = s1 > 0 ? contacto : m.B - contacto, xs = x0 < c && c < x1 ? [x0, c, x1] : [x0, x1]; let f = 0, mo = 0;
    for (let i = 0; i + 1 < xs.length; i++) { const p = xs[i], b = xs[i + 1], c2 = (p + b) / 2, r = [reaccion(p + 1e-12), reaccion(c2), reaccion(b - 1e-12)]; f += (b - p) * (r[0] + 4 * r[1] + r[2]) / 6; mo += (b - p) * (r[0] * brazo(p) + 4 * r[1] * brazo(c2) + r[2] * brazo(b)) / 6; }
    return [f, mo];
  };
  if (m.puntera > 0) { const [f, mo] = integra(0, m.puntera, x => m.puntera - x), w = m.puntera * m.canto * m.gamma * (1 - kv); out.puntera = {V: f - w, M: mo - w * m.puntera / 2}; }
  if (m.talon > 0) {
    const xb = m.B - m.talon, [f, mo] = integra(xb, m.B, x => x - xb), cargas = [...t.tierras(xb).map(([W, x]) => [(1 - kv) * W, x]), [(1 - kv) * m.talon * m.canto * m.gamma, xb + m.talon / 2]];
    if (conQ) cargas.push([q * m.talon / cos(rad(a.talud)), xb + m.talon / 2]);
    const pl = planosDe(m, t), e0 = empujeEn(t, pl, q, a.delta), ev = e0.flatMap(fuerzas); if (kh) ev.push(incremento(e0, empujeEn(t, pl, q, a.delta, kh, kv), 0, pl[0][0], m.B));
    cargas.push([suma(ev.map(x => x[1])), m.B]);
    out.talon = {V: suma(cargas.map(c => c[0])) - f, M: suma(cargas.map(([w, x]) => w * (x - xb))) - mo};
  }
  return out;
}
function avisos(m, capas, cim, a, cs, ec7 = false) {
  const out = [], b = cs[0].base, diez = atan(.1) * 180 / PI;
  if (ec7) { if (cs.some(c => c.hipotesis.some(h => h.e === null || abs(h.e) > m.B / 3))) out.push('Con las acciones mayoradas la excentricidad pasa de un tercio del ancho: el Eurocódigo 7 pide precauciones especiales, como contar con 10 cm de tolerancia en las dimensiones'); }
  else if (b.e !== null && abs(b.e) > m.B / 6 + 1e-9) out.push('En la combinación casi permanente la resultante sale del núcleo central: la Guía recomienda que quede dentro');
  if (cs.some(c => c.base.x === null || !(c.base.x > 0 && c.base.x < m.B))) out.push('En alguna combinación la resultante cae fuera de la zapata: el muro vuelca');
  if (cs.some(c => (c.base.hundimiento?.psi ?? 0) > rad(30))) out.push('Con esta pendiente delante del muro el estudio de la estabilidad global es inexcusable');
  if (a.agua_fallo === null) out.push(ec7 ? 'No se estudia el fallo del drenaje. Conviene hacerlo, salvo que se justifique que no puede fallar' : 'No se estudia el fallo del drenaje: la Guía lo pide como situación accidental, salvo que se justifique otra cosa');
  if (ec7 && a.kh > 0) out.push('Con Eurocódigos, el sismo se comprueba con el Eurocódigo 8-5, que aquí no se aplica. Esta combinación, con acciones sin mayorar y las resistencias del Eurocódigo 7, es solo orientativa');
  if (capas.some(c => c.c > 0)) {
    const t = trasdos(m, capas.map(c => ({...c, c: 0})), a.talud, cs[0].agua), [con, sin_c] = [cs[0].tramos, empujeEn(t, planosDe(m, t), cs[0].psi * a.sobrecarga, a.delta)].map(ts => suma(ts.flatMap(fuerzas).map(f => f[0])));
    if (con < .8 * sin_c) out.push('La cohesión del trasdós baja el empuje un ' + (100 * (1 - con / sin_c)).toFixed(0) + ' %, de ' + sin_c.toFixed(0) + ' a ' + con.toFixed(0) + ' kN/m. Puede perderse con el agua o las grietas, y la Guía supone sin cohesión los rellenos artificiales: comprueba también con c = 0');
  }
  if (cim.talud > diez || a.talud > diez) out.push('Terreno con pendiente mayor del 10 %: hay que comprobar además la estabilidad global');
  if (a.kh > 0 && capas.some(c => rad(a.talud) + atan(a.kh / (1 - a.kv)) > rad(c.phi))) out.push('Con este sismo el talud del terreno no es estable: Mononobe-Okabe se calcula con el criterio del Eurocódigo 8');
  return out;
}

const API = {GAMMA_W, EXIGIDOS, EC7, MODOS, NOMBRES, presionEC7, ka, factoresN, sobrecargaTalud, presionHundimiento, comprobar, critica};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.MUROS = API;
})(typeof window === 'undefined' ? globalThis : window);
