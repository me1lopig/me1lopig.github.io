/* Interfaz de Taludes en roca. Los cálculos están en motor.js */
(() => {
'use strict';
const $ = id => document.getElementById(id), P = window.ROCA, CLAVE = 'taludes-roca-datos-1', G = Math.PI / 180, {sin, cos, tan, abs, min, max, hypot, PI} = Math;
const fmt = (x, n = 1) => { if (x === Infinity) return '∞'; if (!Number.isFinite(x)) return '—'; const s = x.toFixed(n); return (+s === 0 ? s.replace('-', '') : s).replace('.', ',').replace('-', '−'); };
const corto = x => fmt(x, x % 1 ? (abs(x * 10 - Math.round(x * 10)) > 1e-6 ? 2 : 1) : 0), coef = x => x === Infinity ? 'no desliza' : Number.isFinite(x) ? x > 99 ? '> 99' : fmt(Math.floor(x * 100 + 1e-7) / 100, 2) : '—', miles = x => fmt(x, 0).replace(/\B(?=(\d{3})+$)/g, '.');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), COLOR = ['#a44717', '#404fb0', '#66740a', '#8b3a7c', '#5d5145', '#17758a'], marca = i => '<i class="marca" style="background:' + COLOR[i] + '"></i>';
const listar = v => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' y ' + v.at(-1), mayus = s => s.charAt(0).toUpperCase() + s.slice(1), mas = (a, b, k = 1) => a.map((v, i) => v + k * b[i]), pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* ---------- Datos ---------- */
const JUNTA = {nombre: 'J1', buz: 45, dir: 180, modelo: 'mc', c: 20, phi: 32, jrc: 8, jcs: 60, phir: 28};
const BASE = {H: 15, beta: 65, alfa: 180, sup: 0, supDir: null, gamma: 26, q: 0, agua: 50, grieta: 'no', b: 3, kh: 0, kv: 0, T1: 0, T2: 0, inm: 15, dirT: null, pasivo: false, lateral: 20, lateral_vuelco: 30, exigido: 1.5};
const EJEMPLOS = {
  'Estratos': {H: 18, beta: 65, alfa: 180, sup: 5, grieta: 'critica', juntas: [{nombre: 'Estratificación', buz: 38, dir: 172, c: 30, phi: 32}, {nombre: 'J1', buz: 78, dir: 95, phi: 35}, {nombre: 'J2', buz: 82, dir: 268, phi: 35}]},
  'Cuña': {H: 20, beta: 70, alfa: 185, sup: 8, gamma: 25, juntas: [{nombre: 'J1', buz: 45, dir: 120, c: 20, phi: 30}, {nombre: 'J2', buz: 65, dir: 238, c: 30, phi: 32}, {nombre: 'J3', buz: 75, dir: 20, c: 10, phi: 30}]},
  'Barton y vuelco': {H: 25, beta: 75, alfa: 90, gamma: 27, agua: 40, grieta: 'distancia', b: 4, juntas: [{nombre: 'Foliación', buz: 72, dir: 275, c: 0, phi: 30}, {nombre: 'J1', buz: 48, dir: 98, modelo: 'bb', jrc: 8, jcs: 50, phir: 27}, {nombre: 'J2', buz: 80, dir: 175, modelo: 'bb', jrc: 6, jcs: 50, phir: 28}]}
};
/* Casos publicados: título, fuente, datos, apartado y [magnitud, publicado, cómo se lee, decimales] */
const uno = v => [['Coeficiente', v, r => r.F, String(v).split('.')[1].length]], plano = (buz, c, phi, x) => [{nombre: 'J1', buz, dir: 180, c, phi, ...x}], P51 = {H: 12, beta: 60, grieta: 'distancia', b: 4}, HB = [{nombre: 'A', buz: 45, dir: 105, c: 24, phi: 30}, {nombre: 'B', buz: 70, dir: 235, c: 48, phi: 20}], THB = {H: 31.944, beta: 65, alfa: 185, sup: 12, supDir: 195, gamma: 25};
const CASOS = [
  ['Ejemplo 5-1: 3 m de agua en la grieta', 'FHWA', {...P51, agua: 69, juntas: plano(35, 25, 37)}, 1, [['Coeficiente', 1.25, r => r.F, 2], ['Peso (kN/m)', 1241.7, r => r.W, 1]]],
  ['Ejemplo 5-1: drenado', 'FHWA', {...P51, agua: 0, juntas: plano(35, 25, 37)}, 1, uno(1.54)],
  ['Ejemplo 5-1: sin cohesión, anclajes de 400 kN/m a 20°', 'FHWA', {...P51, agua: 0, T1: 400, inm: 20, juntas: plano(35, 0, 37)}, 1, [['Coeficiente', 2.10, r => r.F, 2]]],
  ['Junta rugosa con Barton, grieta llena', 'FHWA, 5.2.8', {H: 30.5, beta: 60, gamma: 25.1, agua: 100, grieta: 'distancia', b: 8.891, juntas: plano(30, 0, 30, {modelo: 'bb', jrc: 10, jcs: 34.5, phir: 30})}, 1, uno(1.17)],
  ['Cuña de Hoek y Bray, con agua', 'FHWA, tabla 6-1', {...THB, agua: 100, juntas: HB}, 2, uno(1.35)],
  ['Cuña de Hoek y Bray, drenada', 'FHWA, tabla 6-1', {...THB, agua: 0, juntas: HB}, 2, uno(1.98)],
  ['Problema 2: solo rozamiento', 'SWedge', {H: 10, beta: 70, agua: 0, juntas: [{nombre: 'J1', buz: 50, dir: 119, c: 0, phi: 35}, {nombre: 'J2', buz: 50, dir: 241, c: 0, phi: 35}]}, 2, uno(1.6325)],
  ['Problema 3.3: con cohesión', 'SWedge', {H: 10, beta: 60, alfa: 0, sup: 20, agua: 0, juntas: [{nombre: 'J1', buz: 55, dir: 320, c: 20, phi: 35}, {nombre: 'J2', buz: 50, dir: 50, c: 20, phi: 35}]}, 2, uno(2.1388)]
];
/* Completa y limpia unos datos: solo pasan las claves conocidas, con su tipo. Sirve también para archivos abiertos */
const numero = v => typeof v === 'number' && Number.isFinite(v);
function limpiar(d, base) { const o = {}; for (const k in base) { const v = d?.[k], b = base[k]; o[k] = typeof b === 'string' ? typeof v === 'string' ? v.slice(0, 40) : b : typeof b === 'boolean' ? typeof v === 'boolean' ? v : b : numero(v) || v === null && b === null ? v : b; } return o; }
function normal(d) {
  const o = limpiar(d, BASE); if (!['no', 'distancia', 'critica'].includes(o.grieta)) o.grieta = 'no';
  o.juntas = (Array.isArray(d.juntas) && d.juntas.length ? d.juntas : [{}]).slice(0, 6).map(j => limpiar(j, JUNTA)); for (const j of o.juntas) if (j.modelo !== 'bb') j.modelo = 'mc'; return o;
}
const talud = d => ({H: d.H, beta: d.beta, alfa: d.alfa, sup: d.sup, supDir: d.supDir ?? undefined, gamma: d.gamma, q: d.q, agua: d.agua / 100, kh: d.kh, kv: d.kv, grieta: {tipo: d.grieta, b: d.b}});
const eP = (d, i) => ({...talud(d), junta: d.juntas[i], ancla: {T: d.T1, delta: d.inm, pasivo: d.pasivo}}), eC = (d, a, b) => ({...talud(d), j1: d.juntas[a], j2: d.juntas[b], ancla: {T: d.T2, dir: d.dirT ?? P.norma360(d.alfa + 180), inm: d.inm, pasivo: d.pasivo}});
let D, CIN = null, PL = [], CU = [], ap = 0, sp = 0, sc = 0, valido = false, espera = 0, tanda = 0, ejemplo = '', vista = {az: -32, el: 24}, que = {1: 'agua', 2: 'agua'}, REF = {};

/* ---------- Formulario ---------- */
const leer = p => p.split('.').reduce((o, k) => o[k], D);
function escribir(p, v) { const k = p.split('.'), u = k.pop(); k.reduce((o, x) => o[x], D)[u] = v; }
const num = (t, p, mn, mx, {opt = false, ph = ''} = {}) => { const v = leer(p); return '<label><span>' + t + '</span><input type="number" step="any" min="' + mn + '" max="' + mx + '" data-p="' + p + '"' + (opt ? ' data-opt placeholder="' + ph + '"' : '') + ' value="' + (v === null ? '' : +v.toFixed(4)) + '"></label>'; };
const txt = (t, p) => '<label><span>' + t + '</span><input type="text" maxlength="40" data-p="' + p + '" value="' + esc(leer(p)) + '"></label>';
const sele = (t, p, op, x = '') => '<label><span>' + t + '</span><select data-p="' + p + '" data-rehacer' + x + '>' + op.map(([v, n]) => '<option value="' + v + '"' + (String(leer(p)) === String(v) ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>';
const dos = (...x) => '<div class="two">' + x.join('') + '</div>', ficha = (id, t, s, c) => '<details class="ficha" data-id="' + id + '"><summary><span>' + t + '</span><small>' + s + '</small></summary>' + c + '</details>';
const resumenJ = j => corto(j.buz) + '° hacia ' + corto(j.dir) + '°' + (j.modelo === 'bb' ? ' · JRC ' + corto(j.jrc) + ' · φᵣ ' + corto(j.phir) + '°' : ' · c ' + corto(j.c) + ' · φ ' + corto(j.phi) + '°');
const resumenS = () => D.kh || D.kv ? 'k<sub>h</sub> ' + corto(D.kh) + ' · k<sub>v</sub> ' + corto(D.kv) : 'Sin sismo', resumenT = () => [D.sup ? 'Parte alta a ' + corto(D.sup) + '°' : 'Parte alta llana', D.q ? corto(D.q) + ' kPa' : 'sin sobrecarga'].join(' · '), resumenL = () => 'Plana ' + corto(D.lateral) + '° · vuelco ' + corto(D.lateral_vuelco) + '°';
const resumenA = () => D.T1 || D.T2 ? [D.T1 && 'plana ' + corto(D.T1) + ' kN/m', D.T2 && 'cuña ' + miles(D.T2) + ' kN'].filter(Boolean).join(' · ') : 'Sin anclajes';
function fichaJunta(j, i) {
  const p = 'juntas.' + i + '.';
  return ficha('j' + i, marca(i) + esc(j.nombre), resumenJ(j), txt('Nombre', p + 'nombre') + dos(num('Buzamiento (°)', p + 'buz', 0, 90), num('Dirección de buz. (°)', p + 'dir', 0, 360)) + sele('Resistencia', p + 'modelo', [['mc', 'Mohr-Coulomb: c y φ'], ['bb', 'Barton-Bandis: JRC y JCS']]) +
    (j.modelo === 'bb' ? dos(num('JRC', p + 'jrc', 0, 20), num('JCS (MPa)', p + 'jcs', .5, 400)) + num('φ<sub>r</sub>, residual (°)', p + 'phir', 1, 59) : dos(num('c (kPa)', p + 'c', 0, 5000), num('φ (°)', p + 'phi', 0, 79))) + (D.juntas.length > 1 ? '<button type="button" class="quitar" data-quitar="' + i + '">Quitar familia</button>' : ''));
}
function formulario(abrir) {
  const abiertas = new Set([...document.querySelectorAll('#form details[open]')].map(d => d.dataset.id)); if (abrir) abiertas.add(abrir);
  $('form').innerHTML =
    '<section><h2>Talud</h2>' + dos(num('Altura (m)', 'H', .5, 1000), num('Ángulo de la cara (°)', 'beta', 5, 90)) + dos(num('Dirección hacia la que mira (°)', 'alfa', 0, 360), num('Peso de la roca (kN/m³)', 'gamma', 10, 40)) +
    ficha('t', 'Parte alta y sobrecarga', resumenT(), dos(num('Pendiente (°)', 'sup', 0, 60), num('Dirección (°)', 'supDir', 0, 360, {opt: true, ph: 'la del talud'})) + num('Sobrecarga (kPa)', 'q', 0, 5000)) + '</section>' +
    '<section><h2>Familias de juntas</h2>' + D.juntas.map(fichaJunta).join('') + (D.juntas.length < 6 ? '<button type="button" data-mas>Añadir familia</button>' : '') + '</section>' +
    '<section><h2>Grieta y agua</h2>' + sele('Grieta de tracción', 'grieta', [['no', 'Sin grieta'], ['critica', 'En el sitio más desfavorable'], ['distancia', 'A una distancia dada']]) + (D.grieta === 'distancia' ? num('Distancia a la coronación (m)', 'b', 0, 1000) : '') + num(D.grieta === 'no' ? 'Agua (% de la altura del bloque)' : 'Agua en la grieta (% de su profundidad)', 'agua', 0, 100) + '</section>' +
    '<section><h2>Sismo y anclajes</h2>' + ficha('s', 'Sismo', resumenS(), dos(num('k<sub>h</sub>, horizontal', 'kh', 0, .99), num('k<sub>v</sub>, vertical', 'kv', 0, .99)) + '<p class="sub">Aceleración de cálculo entre g, ya con la reducción que admita tu norma.</p>') +
    ficha('a', 'Anclajes', resumenA(), dos(num('Rotura plana (kN/m)', 'T1', 0, 1e6), num('Cuña, en total (kN)', 'T2', 0, 1e8)) + dos(num('Inclinación hacia abajo (°)', 'inm', 0, 90), num('Dirección, en la cuña (°)', 'dirT', 0, 360, {opt: true, ph: 'perpendicular'})) + sele('Tipo', 'pasivo', [['false', 'Activos, tensados'], ['true', 'Pasivos, sin tensar']], ' data-bool') + '<p class="sub">La dirección es hacia donde entra el anclaje en el macizo.</p>') + '</section>' +
    '<section><h2>Coeficiente exigido</h2>' + num('Mínimo', 'exigido', 1, 5) + '<div class="rapidos">' + [[1.5, 'Permanente'], [1.3, 'Característica'], [1.1, 'Accidental']].map(([v, t]) => '<button type="button" data-exige="' + v + '">' + fmt(v, 2) + '<br>' + t + '</button>').join('') + '</div><p class="sub">Valores orientativos. Usa los de la norma de tu proyecto.</p>' +
    ficha('l', 'Límites laterales', resumenL(), dos(num('Rotura plana (°)', 'lateral', 1, 90), num('Vuelco (°)', 'lateral_vuelco', 1, 90)) + '<p class="sub">Cuánto puede apartarse la dirección de la junta de la del talud.</p>') + '</section>' +
    '<section class="no-imprimir"><h2>Archivo</h2><button type="button" id="guardar">Guardar datos</button><button type="button" id="abrir">Abrir datos</button><input id="archivo" type="file" accept=".json,application/json" hidden></section>';
  for (const d of document.querySelectorAll('#form details')) d.open = abiertas.has(d.dataset.id);
}
function titulos() {     // actualiza los resúmenes sin rehacer el formulario, para no perder el cursor
  const pon = (id, s, t) => { const d = document.querySelector('[data-id="' + id + '"] summary'); if (!d) return; if (t !== undefined) d.firstChild.innerHTML = t; d.querySelector('small').innerHTML = s; };
  D.juntas.forEach((j, i) => pon('j' + i, resumenJ(j), marca(i) + esc(j.nombre))); pon('t', resumenT()); pon('s', resumenS()); pon('a', resumenA()); pon('l', resumenL());
}

/* ---------- Cálculo ---------- */
const intenta = f => { try { return [f(), null]; } catch (e) { return [null, e.message]; } }, nom = i => D.juntas[i].nombre, nomC = p => nom(p.a) + ' y ' + nom(p.b);
function calcular() {
  const mal = document.querySelector('#form [data-p]:invalid, #form input[type=number][data-p]:not([data-opt]):placeholder-shown, #form input[aria-invalid=true]'); clearTimeout(espera); tanda++; $('warn').textContent = ''; let c = null;
  if (mal) $('warn').textContent = 'Revisa «' + mal.closest('label').querySelector('span').textContent + '»: ' + (mal.value === '' && !mal.validity.badInput ? 'falta el valor.' : mal.type === 'text' ? 'no es válido.' : 'debe ser un número entre ' + corto(+mal.min) + ' y ' + corto(+mal.max) + '.');
  else { const [x, e] = intenta(() => { if (D.sup >= D.beta) throw new Error('La parte alta debe tener menos pendiente que la cara del talud'); return P.cinematica({...talud(D), juntas: D.juntas, lateral: D.lateral, lateral_vuelco: D.lateral_vuelco}); }); c = x; if (e) $('warn').textContent = e + '.'; }
  valido = !!c; document.body.classList.toggle('sin-datos', !valido); if (!valido) return; CIN = c;
  PL = c.juntas.map((j, i) => { if (j.desvio > 90) return {e: 'Buza hacia dentro del talud, así que no puede deslizar hacia fuera'}; if (j.desvio > D.lateral) return {e: 'Su dirección se aparta ' + fmt(j.desvio, 0) + '° de la del talud, y el límite lateral es de ' + corto(D.lateral) + '°: la rotura plana no puede abrirse paso por los lados'}; const [r, e] = intenta(() => P.plana(eP(D, i))); return r ?? {e}; });
  CU = c.pares.map(p => { const [r, e] = intenta(() => P.cuna(eC(D, p.a, p.b))); return r ?? {e}; });
  if (!PL[sp]?.F && !(PL[sp]?.F === 0)) sp = peor(PL); if (!CU[sc]?.F && !(CU[sc]?.F === 0)) sc = peor(CU); pintar();
  try { localStorage.setItem(CLAVE, JSON.stringify({ejemplo, D, ap})); } catch (e) { /* sin almacenamiento: no pasa nada */ }
}
const peor = v => v.reduce((m, r, i) => r.F !== undefined && (v[m]?.F === undefined || r.F < v[m].F) ? i : m, 0), pronto = () => { clearTimeout(espera); espera = setTimeout(calcular, 180); }, minimo = v => { const f = v.filter(r => r.F !== undefined).map(r => r.F); return f.length ? min(...f) : null; };

/* ---------- Dibujo común ---------- */
const paso = (r, n = 5) => { const p = 10 ** Math.floor(Math.log10(r / n)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => r / s <= n + 1e-9); };
const pts = v => v.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '), linea = (v, c, w = 2.4, x = '') => '<polyline points="' + pts(v) + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" ' + x + '/>', area = (v, c, x = '') => '<polygon points="' + pts(v) + '" fill="' + c + '" ' + x + '/>';
const texto = (x, y, s, a = 'start', cl = '') => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + a + '" class="' + cl + '">' + s + '</text>', ancho = id => max(280, Math.round($(id).parentNode.clientWidth)), pinta = (id, w, h, s) => { $(id).setAttribute('viewBox', '0 0 ' + w + ' ' + h); $(id).innerHTML = s; };
const mancha = (c, t) => '<span><i style="background:' + c + '"></i>' + t + '</span>', raya = (c, t) => '<span><i class="l" style="border-color:' + c + '"></i>' + t + '</span>';

/* ---------- Proyección estereográfica ---------- */
function estereo() {
  const movil = matchMedia('(max-width:600px)').matches, W = 560, H = movil ? 540 : 520, R = movil ? 212 : 222, cx = W / 2, cy = H / 2, X = (dir, inm) => { const r = R * Math.SQRT2 * sin((90 - inm) / 2 * G); return [cx + r * sin(dir * G), cy - r * cos(dir * G)]; };
  const circ = (buz, dir) => { const n = P.normal(buz, dir), v = []; for (let a = -90; a <= 90; a += 3) { const t = dir + a, inm = buz >= 89.999 ? null : P.aparente(buz, dir, t); if (inm === null) break; v.push(X(t, max(0, inm))); } if (!v.length) v.push(X(dir - 90, 0), X(dir + 90, 0)); return v; };
  let s = '<style>#estereo text{font-size:' + (movil ? 21 : 14) + 'px}</style><circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#fff"/>'; const phi = CIN.phi_min, z = [], w = [];
  for (let a = -90; a <= 90; a += 1) { const i = D.beta >= 89.99 ? abs(a) < 90 ? 90 : 0 : P.aparente(D.beta, D.alfa, D.alfa + a); if (i > phi) { z.push(X(D.alfa + a, phi)); w.push(X(D.alfa + a, i)); } } if (z.length) s += area([...z, ...w.reverse()], '#f0a35e', 'opacity=".5"');
  const v = D.beta - phi; if (v > 0) { const a = [], b = []; for (let q = -D.lateral_vuelco; q <= D.lateral_vuelco + 1e-9; q += D.lateral_vuelco / 20) { a.push(X(D.alfa + q, 0)); b.push(X(D.alfa + q, min(90, v))); } s += area([...a, ...b.reverse()], '#6c7f87', 'opacity=".28"'); }
  for (const q of [30, 60]) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R * Math.SQRT2 * sin((90 - q) / 2 * G) + '" fill="none" stroke="var(--rejilla)"/>'; s += '<path d="M' + (cx - R) + ' ' + cy + 'H' + (cx + R) + 'M' + cx + ' ' + (cy - R) + 'V' + (cy + R) + '" stroke="var(--rejilla)"/>';
  for (let a = 0; a < 360; a += 10) { const l = a % 30 ? 5 : 9; s += '<path d="M' + (cx + R * sin(a * G)) + ' ' + (cy - R * cos(a * G)) + 'L' + (cx + (R + l) * sin(a * G)) + ' ' + (cy - (R + l) * cos(a * G)) + '" stroke="var(--gris)"/>'; }
  for (const [a, n] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'O']]) s += texto(cx + (R + 21) * sin(a * G), cy - (R + 21) * cos(a * G) + 6, n, 'middle', 'val');
  s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R * Math.SQRT2 * sin((90 - phi) / 2 * G) + '" fill="none" stroke="var(--tinta)" stroke-dasharray="6 5"/><circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="var(--tinta)" stroke-width="1.6"/>';
  s += linea(circ(D.beta, D.alfa), 'var(--tinta)', 4); let rot = ''; const r = (p, t, c, dx = 11, dy = 5) => { const izq = p[0] > cx + 90; rot += '<text x="' + (p[0] + (izq ? -dx : dx)) + '" y="' + (p[1] + dy) + '" text-anchor="' + (izq ? 'end' : 'start') + '" style="fill:' + c + ';font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round">' + t + '</text>'; };
  D.juntas.forEach((j, i) => { const c = COLOR[i]; s += linea(circ(j.buz, j.dir), c, 2.4); });
  D.juntas.forEach((j, i) => { const c = COLOR[i], p = X(j.dir, j.buz), q = X(j.dir + 180, 90 - j.buz); s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6.5" fill="' + c + '" stroke="#fff" stroke-width="2"/><path d="M' + q[0] + ' ' + (q[1] - 8) + 'l8 14h-16z" fill="#fff" stroke="' + c + '" stroke-width="2.4"/>'; r(p, esc(j.nombre), c, 11, -7); });
  CIN.pares.forEach(p => { if (p.inm === undefined) return; const [x, y] = X(p.dir, p.inm); s += '<path d="M' + x + ' ' + (y - 9) + 'l9 9l-9 9l-9 -9z" fill="' + (p.posible ? 'var(--aviso)' : '#fff') + '" stroke="' + (p.posible ? '#fff' : 'var(--gris)') + '" stroke-width="2"/>'; if (p.posible) r([x, y], esc(nom(p.a) + '–' + nom(p.b)), 'var(--aviso)', 13, 18); });
  pinta('estereo', W, H, s + rot);
  $('l0').innerHTML = raya('var(--tinta)', 'Talud') + '<span><svg style="display:inline;width:16px;height:14px;vertical-align:-2px;margin-right:5px" viewBox="0 0 16 14"><circle cx="8" cy="7" r="5" fill="var(--gris)"/></svg>Línea de máxima pendiente</span><span><svg style="display:inline;width:16px;height:14px;vertical-align:-2px;margin-right:5px" viewBox="0 0 16 14"><path d="M8 1l6 11H2z" fill="#fff" stroke="var(--gris)" stroke-width="2"/></svg>Polo</span><span><svg style="display:inline;width:16px;height:14px;vertical-align:-2px;margin-right:5px" viewBox="0 0 16 14"><path d="M8 1l6 6l-6 6l-6 -6z" fill="var(--aviso)"/></svg>Arista de una cuña posible</span>' + mancha('#f6c899', 'Puede deslizar') + mancha('#d2d8db', 'Puede volcar') + '<span>Círculo a trazos: rozamiento de ' + fmt(phi, 0) + '°' + (new Set(CIN.juntas.map(j => Math.round(j.phi_ref))).size > 1 ? ', el menor' : '') + '</span>';
}

/* ---------- Sección de la rotura plana ---------- */
function seccion(r) {
  const W = ancho('seccion'), alto = r.prueba(r.x), x1 = max(r.x + .35 * D.H, r.xc + .8 * D.H), x0 = -.35 * D.H, y1 = max(alto, r.prueba(x1)) + .14 * D.H, y0 = -.2 * D.H, k = min((W - 8) / (x1 - x0), 520 / (y1 - y0)), H = Math.round(k * (y1 - y0)), ox = (W - k * (x1 - x0)) / 2, X = x => ox + k * (x1 - x), Y = y => k * (y1 - y), T = v => v.map(p => [X(p[0]), Y(p[1])]), c = COLOR[sp], tp = tan(r.psi * G);
  let s = '<defs><marker id="fa" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4 0 8z" fill="var(--accion)"/></marker><marker id="fq" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4 0 8z" fill="var(--terreno)"/></marker></defs>';
  const suelo = [[x0, 0], [0, 0], [r.xc, D.H], [x1, r.prueba(x1)]]; s += area(T([...suelo, [x1, y0], [x0, y0]]), '#e4dccb') + area(T(r.contorno), '#d79a63', 'opacity=".55"');
  // Presiones de agua, perpendiculares a la junta y a la grieta
  const pw = max(r.zw, r.hw / 2, 1e-9) * 9.81, e = .16 * D.H / pw; if (r.U > 0) { const n = [-sin(r.psi * G), cos(r.psi * G)], d = [cos(r.psi * G), sin(r.psi * G)], L = r.b !== null ? r.A : r.hw / sin(r.psi * G), m = r.b !== null ? L : L / 2, q = pw * e; s += area(T([[0, 0], [d[0] * m - n[0] * q, d[1] * m - n[1] * q], [d[0] * L, d[1] * L]]), 'var(--celda)', 'opacity=".45"'); }
  if (r.V > 0) { const yb = r.x * tp; s += area(T([[r.x, yb], [r.x, yb + r.zw], [r.x + pw * e, yb]]), 'var(--celda)', 'opacity=".45"'); }
  s += linea(T(suelo), 'var(--tinta)', 2) + linea(T([[r.x, r.x * tp], [x1, x1 * tp > r.prueba(x1) ? r.prueba(x1) : x1 * tp]]), c, 1.6, 'stroke-dasharray="7 6" opacity="' + (r.b !== null ? 1 : 0) + '"') + linea(T([[0, 0], [r.x, r.x * tp]]), c, 4); if (r.b !== null) s += linea(T([[r.x, r.x * tp], [r.x, r.x * tp + r.z]]), 'var(--tinta)', 2.6, 'stroke-dasharray="3 4"');
  if (D.q > 0) { const n = max(2, Math.round(k * (x1 - r.xc) / 26)); for (let i = 0; i <= n; i++) { const x = r.xc + (x1 - r.xc) * i / n; s += '<path d="M' + X(x) + ' ' + (Y(r.prueba(x)) - 20) + 'v18" stroke="var(--terreno)" stroke-width="1.6" marker-end="url(#fq)"/>'; } }
  if (D.T1 > 0) for (const f of [.25, .5, .75]) { const y = f * D.H, x = y / tan(D.beta * G), a = D.inm * G, t = max(0, (y - x * tp) / (sin(a) + cos(a) * tp)), p = [x, y], q = [x + cos(a) * (t + .22 * D.H), y - sin(a) * (t + .22 * D.H)]; s += '<path d="M' + X(p[0]) + ' ' + Y(p[1]) + 'L' + X(q[0]) + ' ' + Y(q[1]) + '" stroke="#fff" stroke-width="5" opacity=".7"/><path d="M' + X(p[0]) + ' ' + Y(p[1]) + 'L' + X(q[0]) + ' ' + Y(q[1]) + '" stroke="var(--accion)" stroke-width="2.6" marker-end="url(#fa)"/><rect x="' + (X(p[0]) - 4) + '" y="' + (Y(p[1]) - 6) + '" width="7" height="12" fill="var(--accion)"/>'; }
  const m = [r.x * .42, r.x * .42 * tp]; s += texto(X(m[0]) - 10, Y(m[1]) + 22, esc(nom(sp)) + ', ' + corto(r.psi) + '°', 'end', 'val'); if (r.b !== null) s += texto(X(r.x) - 7, Y(r.x * tp + r.z * .55), 'z = ' + fmt(r.z) + ' m', 'end', 'val');
  const g = r.contorno.reduce((a, p) => [a[0] + p[0] / r.contorno.length, a[1] + p[1] / r.contorno.length], [0, 0]); s += texto(X(g[0]), Y(g[1]) + (W < 500 ? 0 : 5), miles(r.W) + ' kN/m', 'middle', 'val');
  const xh = X(-.17 * D.H); s += '<path d="M' + xh + ' ' + Y(0) + 'V' + Y(D.H) + 'm-4 0h8M' + (xh - 4) + ' ' + Y(0) + 'h8" stroke="var(--gris)"/>' + texto(xh + (W < 500 ? -4 : 7), Y(D.H) - 6, 'H = ' + corto(D.H) + ' m', W < 500 ? 'end' : 'start', 'nom').replace('text-anchor="end"', W < 500 ? 'text-anchor="middle"' : 'text-anchor="end"');
  pinta('seccion', W, H, s); $('l1').innerHTML = mancha('#d79a63', 'Bloque') + raya(c, 'Junta') + (r.U > 0 ? mancha('#84b5cb', 'Presión de agua') : '') + (D.T1 > 0 ? raya('var(--accion)', 'Anclajes') : '');
}

/* ---------- Cuña en tres dimensiones ---------- */
function bloque(r) {
  const W = ancho('bloque'), f = r.forma, F = f.fuera, L = [-F[1], F[0], 0], loc = p => [pun(p, L), pun(p, F), p[2]], az = vista.az * G, el = vista.el * G, der = [cos(az), -sin(az), 0], ojo = [sin(az) * cos(el), cos(az) * cos(el), sin(el)], arr = [-sin(az) * sin(el), -cos(az) * sin(el), cos(el)], pr = p => { const q = loc(p); return [pun(q, der), pun(q, arr)]; };      // der, arr y ojo: ejes de quien mira el talud de frente
  const cuerpo = f.cuerpo, V = cuerpo.flatMap(c => c.v.map(loc)), u0 = min(...V.map(p => p[0])), u1 = max(...V.map(p => p[0])), atras = max(...V.map(p => -p[1])), hc = D.H, m = .35 * hc, ua = u0 - m, ub = u1 + m, vb = -(atras + .45 * hc), pie = .4 * hc, glob = p => [L[0] * p[0] + F[0] * p[1], L[1] * p[0] + F[1] * p[1], p[2]];
  const zs = q => (pun(f.ns, f.cor) - pun(f.ns, glob([q[0], q[1], 0]))) / f.ns[2], corona = u => { const t = tan(D.beta * G); if (D.beta >= 89.99) return [u, 0, zs([u, 0])]; let v = -hc / t; for (let i = 0; i < 60; i++) v = -zs([u, v]) / t; return [u, v, zs([u, v])]; }, ca = corona(ua), cb = corona(ub), G2 = v => v.map(p => pr(glob(p)));
  const cara = G2([[ua, 0, 0], [ub, 0, 0], cb, ca]), techo = G2([ca, cb, [ub, vb, zs([ub, vb])], [ua, vb, zs([ua, vb])]]), piso = G2([[ua, 0, 0], [ub, 0, 0], [ub, pie, 0], [ua, pie, 0]]), hueco = t => cuerpo.filter(c => c.cara === t).map(c => c.v.map(pr)), sep = +$('separa').value / 100 * .75 * hc, mov = v => v.map(p => pr(mas(p, r.dir, sep)));
  const lado = (a, b) => G2([[a[0], pie, 0], [a[0], 0, 0], a, [a[0], vb, zs([a[0], vb])], [a[0], vb, -.12 * hc], [a[0], pie, -.12 * hc]]), izq = lado(ca), dch = lado(cb), frente = G2([[ua, pie, 0], [ub, pie, 0], [ub, pie, -.12 * hc], [ua, pie, -.12 * hc]]), todo = [...cara, ...techo, ...piso, ...frente, ...izq, ...dch, ...cuerpo.flatMap(c => mov(c.v))];
  const X0 = min(...todo.map(p => p[0])), X1 = max(...todo.map(p => p[0])), Y0 = min(...todo.map(p => p[1])), Y1 = max(...todo.map(p => p[1])), k = min((W - 12) / (X1 - X0), (W < 500 ? 340 : 480) / (Y1 - Y0)), H = Math.round(k * (Y1 - Y0)) + 16, ox = (W - k * (X1 - X0)) / 2, S = v => v.map(p => [ox + k * (p[0] - X0), 8 + k * (Y1 - p[1])]);
  const cam = c => { const a = P.areaV(c.v); return pun(loc(a), ojo) / hypot(...a); }, via = (v, h, col, x = '') => '<path fill-rule="evenodd" d="' + [v, ...h].map(q => 'M' + pts(S(q)).split(' ').join('L') + 'Z').join('') + '" fill="' + col + '" stroke="var(--tinta)" stroke-width="1" stroke-linejoin="round" ' + x + '/>', tono = {j1: COLOR[CIN.pares[sc].a], j2: COLOR[CIN.pares[sc].b], grieta: '#6b7a80', talud: '#d79a63', sup: '#e9bf90'};
  let s = ''; if (vista.az > 0) s += via(dch, [], '#cbbb9d'); else s += via(izq, [], '#cbbb9d');
  s += via(piso, [], '#e6e1d6') + via(frente, [], '#d5cebd'); for (const c of cuerpo) if (c.cara !== 'talud' && c.cara !== 'sup' && cam(c) < 0) s += via(c.v.map(pr), [], '#fff') + via(c.v.map(pr), [], tono[c.cara], 'fill-opacity=".5"');
  s += via(techo, hueco('sup'), '#efe6d3') + via(cara, hueco('talud'), '#ddccab');
  for (const c of cuerpo) if (cam(c) > 0) { const n = cam(c); s += via(mov(c.v), [], tono[c.cara]) + via(mov(c.v), [], '#fff', 'fill-opacity="' + (.05 + .22 * n).toFixed(2) + '"'); }
  if (sep > .05 * hc) { const o = S([pr([0, 0, 0]), pr(mas([0, 0, 0], r.dir, sep))]); s += linea(o, 'var(--accion)', 2.6, 'stroke-dasharray="5 4"'); }
  if (D.T2 > 0) { const c = cuerpo.find(q => q.cara === 'talud').v, a = c.reduce((q, p) => mas(q, p, 1 / c.length), [0, 0, 0]), t = P.recta(D.inm, D.dirT ?? D.alfa + 180), o = mas(a, r.dir, sep), q = S([pr(mas(o, t, -.12 * hc)), pr(o)]); s += linea(q, '#fff', 8) + linea(q, 'var(--accion)', 4.5) + '<circle cx="' + q[1][0] + '" cy="' + q[1][1] + '" r="6" fill="var(--accion)" stroke="#fff" stroke-width="2"/>'; }
  pinta('bloque', W, H, s); const p = CIN.pares[sc]; $('l2').innerHTML = mancha(COLOR[p.a], esc(nom(p.a))) + mancha(COLOR[p.b], esc(nom(p.b))) + (r.areas.grieta ? mancha('#6b7a80', 'Grieta') : '') + mancha('#d79a63', 'Cara del talud') + (D.T2 > 0 ? raya('var(--accion)', 'Anclaje') : '');
}

/* ---------- Curva al variar un dato ---------- */
const FICHA = {agua: ['Agua (%)', () => [0, 100], (d, v) => { d.agua = v; }, () => D.agua], beta: ['Ángulo del talud (°)', () => [max(20, D.sup + 5), 90], (d, v) => { d.beta = v; }, () => D.beta], H: ['Altura (m)', () => [D.H * .3, D.H * 2], (d, v) => { d.H = v; }, () => D.H],
  phi: ['Rozamiento de las juntas, cambio (°)', () => [-10, 10], (d, v) => { for (const j of d.juntas) { j.phi = min(75, max(1, j.phi + v)); j.phir = min(58, max(1, j.phir + v)); } }, () => 0], c: ['Cohesión de las juntas (kPa)', () => [0, max(50, 2 * max(...D.juntas.map(j => j.c)))], (d, v) => { for (const j of d.juntas) j.c = v; }, null], kh: ['Sismo horizontal, kₕ', () => [0, .3], (d, v) => { d.kh = v; }, () => D.kh], T: ['Fuerza de anclaje', null, null, null]};
function curva(n) {
  const id = 'g' + n, W = ancho(id), H = 250, x0 = 40, y0 = 14, y1 = H - 44, p = CIN.pares[sc], f = FICHA[que[n]], T = que[n] === 'T', act = n === 1 ? PL[sp] : CU[sc], cl = n === 1 ? 'T1' : 'T2', nec = REF[n]?.T || (n === 1 ? .3 * act.W : .2 * act.W), [a, b] = T ? [0, max(1.5 * nec, 1.3 * D[cl], 10)] : f[1](), v = [];
  for (let i = 0; i <= 40; i++) { const x = a + (b - a) * i / 40, d = JSON.parse(JSON.stringify(D)); if (T) d[cl] = x; else f[2](d, x); const [r] = intenta(() => n === 1 ? P.plana(eP(d, sp)) : P.cuna(eC(d, p.a, p.b))); v.push([x, r ? r.F : NaN]); }
  const ok = v.filter(q => Number.isFinite(q[1])), top = min(max(2 * D.exigido, 1.6 * min(act.F, 4)), max(D.exigido * 1.25, ...ok.map(q => q[1])) * 1.06), X = x => x0 + (W - x0 - 12) * (x - a) / (b - a), Y = y => y1 - (y1 - y0) * min(y, top) / top, sy = paso(top, 5), sx = paso(b - a, W < 500 ? 4 : 8); let s = '';
  for (let y = 0; y <= top; y += sy) s += '<path d="M' + x0 + ' ' + Y(y) + 'H' + (W - 12) + '" stroke="var(--rejilla)"/>' + texto(x0 - 7, Y(y) + 4.5, corto(+y.toFixed(3)), 'end'); for (let x = Math.ceil(a / sx - 1e-9) * sx; x <= b + 1e-9; x += sx) s += '<path d="M' + X(x) + ' ' + y1 + 'v4" stroke="var(--gris)"/>' + texto(X(x), y1 + 18, T && b > 9999 ? miles(x) : corto(+x.toFixed(3)), 'middle');
  s += '<path d="M' + x0 + ' ' + y1 + 'H' + (W - 12) + '" stroke="var(--gris)"/><path d="M' + x0 + ' ' + Y(D.exigido) + 'H' + (W - 12) + '" stroke="var(--aviso)" stroke-width="1.6" stroke-dasharray="6 4"/>'; let tr = []; const suelta = () => { if (tr.length > 1) s += linea(tr, 'var(--petroleo)', 2.6); tr = []; }; for (const q of v) { if (!Number.isFinite(q[1]) || q[1] > top) { if (tr.length && q[1] > top) tr.push([X(q[0]), Y(top)]); suelta(); } else tr.push([X(q[0]), Y(q[1])]); } suelta();
  s += texto(W - 14, Y(D.exigido) - 6, 'exigido ' + fmt(D.exigido, 2), 'end', 'val'); const x = T ? D[cl] : f[3]?.(); if (x !== undefined && act.F <= top) s += '<circle cx="' + X(x) + '" cy="' + Y(act.F) + '" r="6" fill="var(--petroleo)" stroke="#fff" stroke-width="2"/>'; s += texto((x0 + W) / 2, H - 6, (T ? 'Fuerza de anclaje (' + (n === 1 ? 'kN/m' : 'kN') + ')' : f[0]), 'middle');
  pinta(id, W, H, s);
}

/* ---------- Resultados ---------- */
const tabla = (cols, filas) => '<table><thead><tr>' + cols.map(c => '<th scope="col"' + (c[0] === '<' ? '' : '') + '>' + c + '</th>').join('') + '</tr></thead><tbody>' + filas.join('') + '</tbody></table>', fila = v => '<tr>' + v.map(x => '<td>' + x + '</td>').join('') + '</tr>', u2 = (t, u) => t + '<small>' + u + '</small>';
const Fcelda = r => r.F === undefined ? '—' : '<b class="' + (r.F >= D.exigido ? 'bien' : 'mal') + '">' + (r.F >= D.exigido ? '✓' : '✗') + '</b> ' + coef(r.F), sino = (ok, t) => ok ? '<b class="mal">Posible</b>' : 'No<small>' + t + '</small>';
function pintar() {
  const m1 = minimo(PL), m2 = minimo(CU), n = CIN.juntas.filter(j => j.plana).length + CIN.pares.filter(p => p.posible).length + CIN.juntas.filter(j => j.vuelco).length;
  const foco = document.activeElement?.dataset?.ap; $('apartados').innerHTML = [['Qué puede romper', n ? n + (n > 1 ? ' posibles' : ' posible') : 'nada'], ['Rotura plana', m1 === null ? '—' : coef(m1)], ['Cuña', m2 === null ? '—' : coef(m2)]].map(([t, v], i) => '<button type="button" data-ap="' + i + '" class="' + (i === ap ? 'on' : '') + '" aria-pressed="' + (i === ap) + '">' + t + ' <strong>' + v + '</strong></button>').join(''); if (foco) document.querySelector('[data-ap="' + foco + '"]')?.focus({preventScroll: true});
  const t = $('apartados'), on = t.querySelector('.on'); t.scrollLeft = on.offsetLeft - t.offsetLeft - (t.clientWidth - on.offsetWidth) / 2; for (const i of [0, 1, 2]) $('ap' + i).hidden = i !== ap; [verCinematica, verPlana, verCuna][ap]();
}
function verCinematica() {
  const pl = CIN.juntas.map((j, i) => j.plana && 'rotura plana por ' + nom(i)).filter(Boolean), cu = CIN.pares.filter(p => p.posible).map(p => 'cuña entre ' + nomC(p)), vu = CIN.juntas.map((j, i) => j.vuelco && 'vuelco por ' + nom(i)).filter(Boolean), todo = [...pl, ...cu, ...vu];
  $('v0').textContent = todo.length ? 'Puede haber ' + listar(todo) : 'Ninguna familia puede romper el talud por sí sola ni en cuña'; const cand = [...PL.map((r, i) => [r.F, 'la rotura plana por ' + nom(i)]), ...CU.map((r, i) => [r.F, 'la cuña entre ' + nomC(CIN.pares[i])])].filter(q => q[0] !== undefined).sort((a, b) => a[0] - b[0]);
  $('m0').textContent = cand.length ? 'Lo más desfavorable de lo calculado es ' + cand[0][1] + ', con un coeficiente de ' + coef(cand[0][0]) + '. Se exige ' + fmt(D.exigido, 2) + '.' : 'No hay ningún bloque que calcular con estas familias.'; const v = [];
  if (vu.length) v.push('El vuelco solo se detecta: esta versión no calcula su coeficiente'); CIN.juntas.forEach((j, i) => { if (!j.plana && PL[i].F < D.exigido) v.push('La rotura plana por ' + nom(i) + ' no sale como posible porque ' + j.no.join(' y ') + ', pero con el agua y las cargas su coeficiente es ' + coef(PL[i].F)); }); CIN.pares.forEach((p, i) => { if (!p.posible && CU[i].F < D.exigido) v.push('La cuña entre ' + nomC(p) + ' no sale como posible porque ' + p.no + ', pero con el agua y las cargas su coeficiente es ' + coef(CU[i].F)); });
  $('a0').textContent = v.map(x => x + '.').join('\n'); estereo();
  $('juntas').innerHTML = tabla(['Familia', u2('Buzamiento', 'y dirección'), u2('φ', D.juntas.some(j => j.modelo === 'bb') ? 'con σ = ' + fmt(CIN.tension, 0) + ' kPa' : 'grados'), 'Rotura plana', u2('Coeficiente', 'rotura plana'), 'Vuelco'], CIN.juntas.map((j, i) => fila([marca(i) + esc(j.nombre), corto(j.buz) + '° / ' + corto(j.dir) + '°', fmt(j.phi_ref, 0) + '°', sino(j.plana, mayus(j.no.join(' y '))), PL[i].F === undefined ? '—' : '<button type="button" data-ir="1,' + i + '">' + Fcelda(PL[i]) + '</button>', sino(j.vuelco, mayus(j.noV.join(' y ')))])));
  $('pares').innerHTML = CIN.pares.length ? tabla(['Familias', u2('Arista', 'inmersión y dirección'), 'Cuña', u2('Coeficiente', 'con todo'), u2('Coeficiente', 'solo rozamiento, en seco')], CIN.pares.map((p, i) => { const f = CU[i].F === undefined ? null : P.cunaRozamiento(eC(D, p.a, p.b)); return fila([marca(p.a) + marca(p.b) + esc(nomC(p)), p.inm === undefined ? '—' : fmt(p.inm, 0) + '° / ' + fmt(p.dir, 0) + '°', p.posible && CU[i].F === undefined ? 'No<small>Aflora, pero no se cierra arriba</small>' : sino(p.posible, mayus(p.no ?? '')), CU[i].F === undefined ? '—' : '<button type="button" data-ir="2,' + i + '">' + Fcelda(CU[i]) + '</button>', f === null ? '—' : coef(f)]); })) : '<p class="sub">Hacen falta al menos dos familias.</p>';
}
function cabecera(n, r, titulo, sub, avisos) {
  const hay = r?.F !== undefined; for (const e of $('ap' + n).querySelectorAll('.con')) e.hidden = !hay; if (!hay) { $('v' + n).className = ''; $('v' + n).textContent = titulo; $('m' + n).textContent = sub; $('a' + n).textContent = ''; return false; }
  const ok = r.F >= D.exigido; $('v' + n).textContent = (ok ? '✓ Cumple: ' : '✗ No cumple: ') + (r.F === Infinity ? 'el bloque no desliza' : 'coeficiente ' + coef(r.F)) + ', se exige ' + fmt(D.exigido, 2); $('v' + n).className = ok ? '' : 'mal'; $('m' + n).textContent = sub; $('a' + n).textContent = avisos.map(a => a + '.').join('\n'); return true;
}
const selector = (id, v, nombre, cual, attr, color) => { $(id).innerHTML = v.map((r, i) => '<button type="button" data-' + attr + '="' + i + '" class="' + (i === cual ? 'on' : '') + '" aria-pressed="' + (i === cual) + '">' + color(i) + esc(nombre(i)) + ' <b>' + (r.F === undefined ? '—' : coef(r.F)) + '</b></button>').join(''); };
function verPlana() {
  selector('elige1', PL, nom, sp, 'sp', marca); const r = PL[sp], v = [], j = D.juntas[sp];
  if (r.F !== undefined) { if (r.despega) v.push('El agua y las demás fuerzas levantan el bloque: la junta queda sin rozamiento'); if (D.grieta === 'no' && r.sigma > 0 && D.agua > 0) v.push('Sin grieta, el agua solo entra por la junta. Si hay o puede abrirse una grieta en la coronación, el coeficiente baja: prueba con la más desfavorable'); if (j.modelo === 'bb' && r.phi >= P.TOPE - .01) v.push('El criterio de Barton da un ángulo por encima de 70° con tan poca tensión, y se ha limitado a ese valor'); if (CIN.juntas[sp].desvio > 5 && CIN.juntas[sp].desvio <= D.lateral) v.push('La junta se aparta ' + fmt(CIN.juntas[sp].desvio, 0) + '° de la dirección del talud. Se calcula con su buzamiento real, sin contar la ayuda de los lados'); if (CIN.juntas[sp].buz <= CIN.juntas[sp].phi_ref && r.F < D.exigido) v.push('La junta buza menos que su rozamiento: lo que la mueve es el agua o las cargas'); }
  const hay = cabecera(1, r, 'No hay rotura plana por ' + nom(sp), (r.e ?? '') + '.', v); if (!hay) return; $('m1').textContent = 'Por metro de talud. ' + (r.b !== null ? (abs(r.b) < .05 ? 'Grieta en la misma coronación, de ' : 'Grieta a ' + fmt(r.b) + ' m de la coronación, de ') + fmt(r.z) + ' m de profundidad' + (r.zw > 0 ? ', con ' + fmt(r.zw) + ' m de agua' : ', seca') + '.' : 'Sin grieta' + (r.hw > 0 ? ', con ' + fmt(r.hw) + ' m de agua en la junta' : ', en seco') + '.');
  seccion(r); $('c1').innerHTML = '<div><h3>Fuerzas <small>kN/m</small></h3>' + tabla(['Magnitud', 'Valor'], [['Peso del bloque W', miles(r.W)], ...(r.Q ? [['Sobrecarga', fmt(r.Q)]] : []), ['Agua en la junta U', fmt(r.U)], ['Agua en la grieta V', fmt(r.V)], ['Normal efectiva N′', fmt(max(0, r.Nt))], [D.pasivo ? 'Resistencia, con el anclaje' : 'Resistencia', fmt(r.R)], [D.pasivo || !D.T1 ? 'Fuerza que empuja' : 'Fuerza que empuja, menos el anclaje', fmt(r.E)]].map(fila)) + '</div><div><h3>Junta</h3>' + tabla(['Magnitud', 'Valor'], [['Superficie', fmt(r.A) + ' m²/m'], ['Tensión normal efectiva', fmt(r.sigma) + ' kPa'], ['Rozamiento usado', fmt(r.phi) + '°'], ['Cohesión', fmt(j.modelo === 'bb' ? 0 : j.c) + ' kPa'], ...(r.b !== null ? [['Grieta: distancia y profundidad', fmt(r.b, 2) + ' y ' + fmt(r.z, 2) + ' m']] : [])].map(fila)) + '</div>'; tarde(1);
}
const MODO = {arista: 'Desliza por la arista, sobre las dos juntas', levanta: 'El agua levanta la cuña de las dos juntas'};
function verCuna() {
  const n = CIN.pares.length; if (!n) { $('elige2').innerHTML = ''; cabecera(2, null, 'Hacen falta dos familias', 'Añade otra familia de juntas para formar una cuña.', []); return; } selector('elige2', CU, i => nomC(CIN.pares[i]), sc, 'sc', i => marca(CIN.pares[i].a) + marca(CIN.pares[i].b)); const p = CIN.pares[sc], r = CU[sc], v = [], J = [D.juntas[p.a], D.juntas[p.b]];
  if (r.F !== undefined) { if (r.modo === 'levanta') v.push('El agua y las demás fuerzas separan la cuña de las dos juntas'); if (D.grieta === 'no' && D.agua > 0) v.push('Sin grieta, el agua solo entra por las juntas. Si puede abrirse una grieta en la coronación, prueba con la más desfavorable'); if (D.grieta === 'critica' && r.b === null) v.push('Ninguna grieta paralela al talud da un coeficiente menor que la cuña entera'); if (J.some((j, i) => j.modelo === 'bb' && r.N[i] > 0 && r.phi[i] >= P.TOPE - .01)) v.push('El criterio de Barton da un ángulo por encima de 70° con tan poca tensión, y se ha limitado a ese valor'); if (!p.posible && r.F < D.exigido) v.push('Aunque ' + p.no + ', el agua o las cargas pueden moverla'); }
  if (!cabecera(2, r, 'No hay cuña entre ' + nomC(p), (r.e ?? '') + '.', v)) return; const mm = r.movimiento; $('m2').textContent = (MODO[r.modo] ?? 'Se despega de una junta y desliza solo sobre ' + (r.modo === 'j1' ? nom(p.a) : nom(p.b))) + ', hacia ' + fmt(mm.dir, 0) + '° con ' + fmt(mm.inm, 0) + '° de inmersión. Volumen de ' + miles(r.V) + ' m³' + (r.b !== null ? (abs(r.b) < .05 ? ', con la grieta en la misma coronación' : ', con la grieta a ' + fmt(r.b) + ' m de la coronación') : '') + '.';
  bloque(r); $('c2').innerHTML = '<div><h3>Fuerzas <small>kN</small></h3>' + tabla(['Magnitud', 'Valor'], [['Peso de la cuña W', miles(r.W)], ['Agua en ' + esc(nom(p.a)), miles(r.U[0])], ['Agua en ' + esc(nom(p.b)), miles(r.U[1])], ...(r.U5 ? [['Agua en la grieta', miles(r.U5)]] : []), [D.pasivo && D.T2 ? 'Resistencia, con el anclaje' : 'Resistencia', miles(r.R)], [D.pasivo || !D.T2 ? 'Fuerza que empuja' : 'Fuerza que empuja, menos el anclaje', miles(r.S)]].map(fila)) + '</div><div><h3>Juntas</h3>' + tabla(['Magnitud', esc(nom(p.a)), esc(nom(p.b))], [['Superficie (m²)', ...r.A.map(x => fmt(x))], ['Normal efectiva (kN)', ...r.N.map(miles)], ['Tensión media (kPa)', ...r.sigma.map(x => fmt(x))], ['Rozamiento usado (°)', ...r.phi.map(x => fmt(x))], ['Cohesión (kPa)', ...J.map(j => fmt(j.modelo === 'bb' ? 0 : j.c))]].map(fila)) + '</div>'; tarde(2);
}
/* Lo que cuesta más, después de pintar: fuerza de anclaje y curva */
function tarde(n) {
  const ops = Object.keys(FICHA); $('q' + n).innerHTML = '<label><span>Dato que varía</span><select data-que="' + n + '">' + ops.map(k => '<option value="' + k + '"' + (que[n] === k ? ' selected' : '') + '>' + FICHA[k][0] + '</option>').join('') + '</select></label>'; const t = tanda; $('t' + n).innerHTML = '<p class="sub">Calculando…</p>';
  setTimeout(() => {
    if (t !== tanda || ap !== n) return; const p = CIN.pares[sc], [a] = intenta(() => n === 1 ? P.anclarPlana(eP(D, sp), D.exigido) : P.anclarCuna(eC(D, p.a, p.b), D.exigido)), u = n === 1 ? ' kN/m' : ' kN', W = (n === 1 ? PL[sp] : CU[sc]).W; REF[n] = a; let h;
    if (!a) h = '<p>No se ha podido calcular.</p>'; else if (a.T === 0) h = '<p>No hace falta: sin anclajes ya se llega a ' + fmt(D.exigido, 2) + '.</p>'; else {
      const F = [['Con la inclinación' + (n === 2 ? ' y la dirección dadas' : ' dada'), a.T, (n === 2 ? 'hacia ' + fmt(D.dirT ?? P.norma360(D.alfa + 180), 0) + '°, ' : '') + corto(D.inm) + '° hacia abajo', 'dada'], ...(a.mejor ? [['Con la mejor orientación', a.mejor.T, (n === 2 ? 'hacia ' + fmt(a.mejor.dir, 0) + '°, ' : '') + ((n === 1 ? a.mejor.delta : a.mejor.inm) ? fmt(n === 1 ? a.mejor.delta : a.mejor.inm, 0) + '° hacia abajo' : 'en horizontal'), 'mejor']] : [])];
      h = '<p class="sub">Fuerza ' + (D.pasivo ? 'pasiva' : 'activa') + ' para llegar a ' + fmt(D.exigido, 2) + (n === 1 ? ', por metro de talud' : ', en total sobre la cuña') + '. En la práctica conviene inclinarlos algo hacia abajo, para poder inyectarlos.</p><div class="scroll">' + tabla(['Orientación', 'Fuerza', u2('Parte del peso', '%'), ''], F.map(([q, T, o, id]) => fila([q + '<small>' + o + '</small>', T === null ? 'No se alcanza' : miles(T) + u, T === null ? '—' : fmt(100 * T / W, 0), T === null ? '' : '<button type="button" data-poner="' + n + ',' + id + '">Usar</button>']))) + '</div>'; }
    $('t' + n).innerHTML = h; curva(n);
  }, 20);
}

/* Contraste con casos publicados. Se calcula al abrir el apartado */
function contraste() {
  $('contraste').innerHTML = tabla(['Caso', 'Magnitud', 'Publicado', 'Esta app', 'Diferencia'], CASOS.flatMap(([t, fuente, d, a, v], i) => { const n = normal(d), [r, e] = intenta(() => a === 1 ? P.plana(eP(n, 0)) : P.cuna(eC(n, 0, 1))); return v.map(([m, pub, lee, dec], k) => { const x = r ? lee(r) : NaN, dif = 100 * (x / pub - 1); return '<tr>' + (k ? '' : '<td rowspan="' + v.length + '"><b>' + t + '</b><small>' + fuente + '</small><button type="button" data-caso="' + i + '">Cargar este caso</button></td>') + '<td class="fijo mag">' + m + '</td><td class="fijo">' + fmt(pub, dec) + '</td><td class="fijo">' + (e || fmt(x, max(3, dec) - (pub > 100 ? 2 : 0))) + '</td><td class="fijo">' + (dif >= .05 ? '+' : '') + fmt(dif, 1) + ' %</td></tr>'; }); }));
}

/* ---------- Mandos ---------- */
function cargar(d, nombre = '', a = ap) {
  D = normal(d); ejemplo = nombre; ap = a; PL = []; CU = []; REF = {}; sp = sc = 0;
  $('ejemplos').innerHTML = Object.keys(EJEMPLOS).map(k => '<button type="button" data-ejemplo="' + k + '" class="' + (k === ejemplo ? 'on' : '') + '" aria-pressed="' + (k === ejemplo) + '">' + k + '</button>').join(''); for (const x of document.querySelectorAll('#form details')) x.open = false; formulario(); calcular();
}
function propio() { if (ejemplo) { ejemplo = ''; for (const b of $('ejemplos').children) { b.className = ''; b.setAttribute('aria-pressed', false); } } }
$('form').addEventListener('input', e => {
  const c = e.target, p = c.dataset.p; if (!p) return; propio();
  if (c.tagName === 'SELECT') escribir(p, 'bool' in c.dataset ? c.value === 'true' : c.value);
  else if (c.type === 'text') { const v = c.value.trim(); c.setAttribute('aria-invalid', !v); if (!v) { $('warn').textContent = 'El nombre no puede quedar vacío.'; return; } escribir(p, v); }
  else { const vacio = c.value === '', mal = c.validity.badInput || !c.validity.valid || vacio && !('opt' in c.dataset); c.setAttribute('aria-invalid', mal); if (!mal) escribir(p, vacio ? null : +c.value); }
  if ('rehacer' in c.dataset) { formulario(); document.querySelector('[data-p="' + p + '"]').focus(); return calcular(); } titulos(); pronto();
});
$('form').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if ('mas' in s) { const v = D.juntas; propio(); let n = v.length + 1; while (v.some(j => j.nombre === 'J' + n)) n++; v.push({...JUNTA, nombre: 'J' + n, dir: P.norma360(v.at(-1).dir + 90)}); formulario('j' + (v.length - 1)); document.querySelector('[data-id="j' + (v.length - 1) + '"] input')?.focus(); return calcular(); }
  if (s.quitar) { D.juntas.splice(+s.quitar, 1); propio(); sp = sc = 0; PL = []; CU = []; for (const x of document.querySelectorAll('#form details')) x.open = false; formulario(); return calcular(); }
  if (s.exige) { D.exigido = +s.exige; propio(); formulario(); return calcular(); }
  if (b.id === 'guardar') descargar('talud-roca.json', JSON.stringify({aplicacion: 'taludes_roca', version: 1, datos: D}, null, 1), 'application/json'); if (b.id === 'abrir') $('archivo').click();
});
$('form').addEventListener('change', async e => {
  if (e.target.id !== 'archivo' || !e.target.files[0]) return;
  try { const j = JSON.parse(await e.target.files[0].text()); if (j.aplicacion !== 'taludes_roca' || !j.datos) throw 0; cargar(j.datos); } catch (x) { $('warn').textContent = 'Ese archivo no es de esta aplicación.'; e.target.value = ''; }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
  if (s.ejemplo) { cargar(EJEMPLOS[s.ejemplo], s.ejemplo); document.querySelector('[data-ejemplo="' + s.ejemplo + '"]').focus(); } if (s.caso) { const c = CASOS[+s.caso]; cargar(c[2], '', c[3]); scrollTo({top: 0, behavior: 'smooth'}); } if (!valido) return;
  if (s.ap) { ap = +s.ap; tanda++; pintar(); document.querySelector('[data-ap="' + ap + '"]').focus({preventScroll: true}); }
  if (s.ir) { const [a, i] = s.ir.split(',').map(Number); ap = a; if (a === 1) sp = i; else sc = i; tanda++; pintar(); document.querySelector('[data-ap="' + ap + '"]').focus({preventScroll: true}); $('controls').scrollIntoView({block: 'start'}); }
  for (const [k, f] of [['sp', v => { sp = v; }], ['sc', v => { sc = v; }]]) if (s[k] !== undefined) { f(+s[k]); tanda++; pintar(); document.querySelector('[data-' + k + '="' + s[k] + '"]').focus({preventScroll: true}); }
  if (s.poner) { const [n, id] = s.poner.split(','), a = REF[n]; if (!a) return; const m = id === 'mejor' ? a.mejor : {T: a.T}; propio(); D[n === '1' ? 'T1' : 'T2'] = Math.ceil(m.T); if (id === 'mejor') { D.inm = n === '1' ? m.delta : m.inm; if (n === '2') D.dirT = Math.round(m.dir); } formulario('a'); calcular(); }
});
document.addEventListener('input', e => { if (e.target.dataset?.que) { que[e.target.dataset.que] = e.target.value; curva(+e.target.dataset.que); } if (e.target.id === 'separa' && valido) bloque(CU[sc]); });
{ let a = null; const g = $('bloque'), gira = (x, y) => { vista.az = max(-75, min(75, vista.az - x)); vista.el = max(8, min(80, vista.el + y)); if (CU[sc]?.F !== undefined) bloque(CU[sc]); };
  g.addEventListener('pointerdown', e => { a = [e.clientX, e.clientY]; g.setPointerCapture(e.pointerId); }); g.addEventListener('pointermove', e => { if (!a) return; gira((e.clientX - a[0]) * .4, (e.clientY - a[1]) * .4); a = [e.clientX, e.clientY]; }); for (const q of ['pointerup', 'pointercancel']) g.addEventListener(q, () => { a = null; });
  g.addEventListener('keydown', e => { const k = {ArrowLeft: [6, 0], ArrowRight: [-6, 0], ArrowUp: [0, -5], ArrowDown: [0, 5]}[e.key]; if (k) { e.preventDefault(); gira(...k); } }); }
const PLEGADO = 'taludes-roca-saber'; try { if (localStorage.getItem(PLEGADO) === '1') $('saber').open = false; } catch (e) { /* sin almacenamiento */ }
$('saber').ontoggle = () => { try { localStorage.setItem(PLEGADO, $('saber').open ? '0' : '1'); } catch (e) { /* sin almacenamiento */ } }; $('validacion').ontoggle = () => { if ($('validacion').open && !$('contraste').innerHTML) contraste(); };
let previa = 0; new ResizeObserver(() => { const w = $('experiment').clientWidth; if (!valido || !w || abs(w - previa) < 2) return; previa = w; if (ap === 0) estereo(); if (ap === 1 && PL[sp].F !== undefined) { seccion(PL[sp]); curva(1); } if (ap === 2 && CU[sc]?.F !== undefined) { bloque(CU[sc]); curva(2); } }).observe($('experiment'));
function descargar(nombre, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], {type: tipo})); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
$('csv').onclick = () => {
  if (!valido) return; const n = (v, d = 3) => Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '', q = s => '"' + String(s).replace(/"/g, '""') + '"', sn = v => q(v ? 'posible' : 'no');
  const F = [[q('Taludes en roca. Altura ' + corto(D.H) + ' m, cara ' + corto(D.beta) + '° / ' + corto(D.alfa) + '°')], [q('Coeficiente exigido'), n(D.exigido, 2)], [], ['Familia', 'Buzamiento (°)', 'Dirección (°)', 'Rotura plana', 'Vuelco', 'Coeficiente', 'W (kN/m)', 'U (kN/m)', 'V (kN/m)', 'Tensión normal (kPa)', 'Rozamiento (°)', 'Grieta: distancia (m)', 'Grieta: profundidad (m)'].map(q),
    ...CIN.juntas.map((j, i) => { const r = PL[i]; return [q(j.nombre), n(j.buz, 1), n(j.dir, 1), sn(j.plana), sn(j.vuelco), ...(r.F === undefined ? [] : [r.F, r.W, r.U, r.V, r.sigma, r.phi, r.b ?? NaN, r.b === null ? NaN : r.z].map(v => n(v)))]; }), [], ['Cuña', 'Inmersión de la arista (°)', 'Dirección (°)', 'Cuña', 'Coeficiente', 'Volumen (m³)', 'W (kN)', 'Agua 1 (kN)', 'Agua 2 (kN)', 'Agua en la grieta (kN)', 'N 1 (kN)', 'N 2 (kN)', 'Deslizamiento'].map(q),
    ...CIN.pares.map((p, i) => { const r = CU[i]; return [q(nomC(p)), n(p.inm ?? NaN, 1), n(p.dir ?? NaN, 1), sn(p.posible), ...(r.F === undefined ? [] : [...[r.F, r.V, r.W, ...r.U, r.U5, ...r.N].map(v => n(v)), q({arista: 'por la arista', j1: 'solo por ' + nom(p.a), j2: 'solo por ' + nom(p.b), levanta: 'se levanta'}[r.modo])])]; })];
  descargar('talud-roca.csv', '\ufeff' + F.map(f => f.join(';')).join('\r\n'), 'text/csv;charset=utf-8');
};

let previo = null; try { previo = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* datos guardados ilegibles */ }
if (previo?.D?.juntas) cargar(previo.D, EJEMPLOS[previo.ejemplo] ? previo.ejemplo : '', [0, 1, 2].includes(previo.ap) ? previo.ap : 0); else cargar(EJEMPLOS['Cuña'], 'Cuña', 0);
})();
