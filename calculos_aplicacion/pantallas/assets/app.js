/* Interfaz de Cálculo de pantallas. Los cálculos están en motor.js */
(() => {
'use strict';
const $ = id => document.getElementById(id), P = window.PANTALLAS, CLAVE = 'pantallas-datos-1';
const fmt = (x, n = 1) => { if (!Number.isFinite(x)) return '—'; const s = x.toFixed(n); return (+s === 0 ? s.replace('-', '') : s).replace('.', ',').replace('-', '−'); };
const corto = x => fmt(x, x % 1 ? (x * 10 % 1 ? 2 : 1) : 0);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const amax = v => v.reduce((m, x) => Math.max(m, Math.abs(x)), 0), maxi = v => Math.max(...v), mini = v => Math.min(...v);

/* ---------- Datos ---------- */
const ESTRATO = {nombre: 'Arena', techo: 0, gamma: 18, gamma_sat: 20, phi: 32, c: 0, kh: 20000, delta_a: 10, delta_p: 10, k0: null, ka: null, kp: null, k_min: 0, drenado: true, Ed: 80, kz: 10000, tau: 40};
const FASE = {excavacion: 3, sobrecarga: null, agua_trasdos: null, agua_excavacion: null, filtracion: false};
const APOYO = {nombre: 'Puntal', tipo: 'puntal', z: 1, k: 100000, separacion: 1, pretension: 0, inclinacion: 0, pone: 0, quita: -1};
const BASE = {tipo: 'continua', longitud: 12, canto: 0.45, diametro: 0.65, separacion: 0.8, EI: 150000, area: 0.45, E: 20, agua: null, estratos: [ESTRATO], fases: [FASE], apoyos: [],
  mov: {relacion: 1, ancho: 20, largo: null, base: null, kpunta: 60000, qpunta: 2500, gamma: 25, carga: 0}};
const EJEMPLOS = {
  'Voladizo': {longitud: 9, estratos: [{}], fases: [{excavacion: 3.5, sobrecarga: 5}]},
  'Un puntal': {longitud: 12, agua: 7, estratos: [{nombre: 'Relleno', phi: 28, kh: 8000, delta_a: 9, delta_p: 0, Ed: 25, kz: 5000, tau: 15}, {nombre: 'Arena densa', techo: 2.5, gamma: 19, gamma_sat: 21, phi: 35, kh: 40000, delta_a: 11, delta_p: 11, Ed: 120, kz: 15000, tau: 60}],
    fases: [{excavacion: 2, sobrecarga: 10}, {excavacion: 6.5}], apoyos: [{nombre: 'Puntal', z: 1.5, k: 300000, separacion: 4}]},
  'Anclaje y puntal': {longitud: 18, canto: .6, agua: 5, estratos: [{nombre: 'Relleno', phi: 28, kh: 8000, delta_a: 9, delta_p: 0, Ed: 25, kz: 5000, tau: 15}, {nombre: 'Arcilla arenosa', techo: 3, gamma: 19.5, gamma_sat: 20.5, phi: 26, c: 10, delta_a: 8, delta_p: 8, Ed: 60}, {nombre: 'Grava', techo: 10, gamma: 20, gamma_sat: 21.5, phi: 36, kh: 60000, delta_a: 12, delta_p: 12, Ed: 200, kz: 20000, tau: 80}],
    fases: [{excavacion: 3, sobrecarga: 10}, {excavacion: 6.5}, {excavacion: 9}], apoyos: [{nombre: 'Anclaje', tipo: 'anclaje', z: 2.5, k: 25000, pretension: 450, inclinacion: 20, separacion: 2.5}, {nombre: 'Puntal', z: 6, k: 400000, separacion: 4, pone: 1}],
    mov: {ancho: 25, largo: 50}}
};
/* Casos publicados: datos, y valores para comparar [magnitud, publicado, cómo se lee en el resultado, decimales] */
const RIGIDA = {tipo: 'EI', EI: 1280000, area: .8, E: 30}, SEV = {delta_a: 0, delta_p: 0}, ult = r => r.fases.at(-1), mm = r => 1000 * maxi(ult(r).u);
const tirante = (longitud, EI, k, agua) => ({tipo: 'EI', longitud, EI, area: .6, E: 30, agua, estratos: [{nombre: 'Arena', gamma: 20, phi: 32, kh: 40000, delta_a: 0, delta_p: 0, ka: .259, kp: 5.8}], fases: [{excavacion: 2.5}, {excavacion: 8}], apoyos: [{nombre: 'Tirante', tipo: 'anclaje', z: 2, k, inclinacion: 20}]});
const FUENTES = {upm: ['Sanhueza (2008), tesis UPM, con Rido', 'https://oa.upm.es/1167/1/CAROLA_XIMENA_SANHUEZA_PLAZA.pdf'], kranz: ['Cuira y Simon (2014), Terrasol', 'https://www.cfmr-roches.org/sites/default/files/jngg/175.pdf'], metro: ['Metro de Sevilla (2015), con Rido', 'https://informesdelaconstruccion.revistas.csic.es/index.php/informesdelaconstruccion/article/download/4224/4878'], upct: ['Navarro (2022), UPCT, equilibrio límite', 'https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5']};
const rankine = (gamma, gamma_sat, ka, kp, phi) => ({nombre: 'Arena', gamma, gamma_sat, phi, kh: 40000, ka, kp, ...SEV});
const CASOS = [
  ['Voladizo de 5 m en arena', 'upm', {...RIGIDA, longitud: 11, estratos: [{nombre: 'Suelo', gamma: 21, gamma_sat: 21, phi: 30, kh: 50000, k0: .5, ...SEV}], fases: [{excavacion: 5}]}, [['Movimiento en cabeza (mm)', 22.09, mm, 1], ['Flector (kNm/m)', 326.8, r => -mini(ult(r).M), 0], ['Pasivo movilizado (%)', 47, r => 100 * ult(r).pasivo_movilizado, 0]]],
  ['Un apoyo a 0,5 m', 'upm', {...RIGIDA, longitud: 7.1, estratos: [{nombre: 'Suelo', gamma: 20, phi: 35, kh: 150000, k0: .426, ...SEV}], fases: [{excavacion: 1}, {excavacion: 5}], apoyos: [{nombre: 'Apoyo', z: .5, k: 4800000}]}, [['Movimiento máx. (mm)', .396, mm, 2], ['Flector (kNm/m)', 68.63, r => maxi(ult(r).M), 1], ['Pasivo movilizado (%)', 62, r => 100 * ult(r).pasivo_movilizado, 0], ['Carga del apoyo (kN/m)', 35.79, r => ult(r).apoyos.Apoyo, 1]]],
  ['Tirante, sin agua', 'kranz', tirante(10, 100000, 6500, null), [['Movimiento máx. (mm)', 21, mm, 0], ['Flector (kNm/m)', 176, r => maxi(ult(r).M), 0], ['Tirante (kN/m)', 97, r => ult(r).axiles.Tirante, 0]]],
  ['Tirante, con agua', 'kranz', tirante(13, 400000, 10000, 3), [['Movimiento máx. (mm)', 22, mm, 0], ['Flector (kNm/m)', 440, r => maxi(ult(r).M), 0], ['Tirante (kN/m)', 175, r => ult(r).axiles.Tirante, 0]]],
  ['Rampa de Blas Infante, seis fases', 'metro', {longitud: 20, canto: .8, E: 30, agua: 5, estratos: [['Relleno', 0, 19, 10, 25, 22000], ['Arena', 3, 21, 5, 34, 40000], ['Grava', 17, 21, 0, 37, 46000]].map(([nombre, techo, g, c, phi, kh]) => ({nombre, techo, gamma: g, gamma_sat: g, c, phi, kh, delta_a: phi / 3, delta_p: phi / 3})), fases: [3.5, 4.2, 4.9, 5.6, 6.3, 7].map(excavacion => ({excavacion}))},
    [[3, 4.6], [4, 9], [5, 16.9]].map(([i, v]) => ['Cabeza con ' + ['3,5', '4,2', '4,9', '5,6', '6,3', '7'][i] + ' m (mm)', v, r => 1000 * r.fases[i].u[0], 1])],
  ['Problema 23a: voladizo de 4 m', 'upct', {...RIGIDA, EI: 540000, longitud: 13, estratos: [rankine(18, 18, .4059, 1.4783, 25)], fases: [{excavacion: 4}]}, [['Flector (kNm/m)', 343.87, r => -mini(ult(r).M), 1]]],
  ['Problema 23b: anclaje a 1 m, base libre', 'upct', {...RIGIDA, EI: 540000, longitud: 7.3, estratos: [rankine(18, 18, .4059, 1.4783, 25)], fases: [{excavacion: 1.2}, {excavacion: 4}], apoyos: [{nombre: 'Anclaje', tipo: 'anclaje', z: 1, k: 20000}]}, [['Flector (kNm/m)', 73.02, r => maxi(ult(r).M), 1], ['Anclaje (kN/m)', 49.89, r => ult(r).apoyos.Anclaje, 1]]],
  ['Problema 26: anclaje a 1,5 m, con agua y sobrecarga', 'upct', {...RIGIDA, EI: 540000, longitud: 14, agua: 7.5, estratos: [rankine(19.65, 21.96, .3333, 1.8, 30)], fases: [{excavacion: 1.7, sobrecarga: 10}, {excavacion: 7.5}], apoyos: [{nombre: 'Anclaje', tipo: 'anclaje', z: 1.5, k: 20000}]}, [['Anclaje (kN/m)', 176.29, r => ult(r).apoyos.Anclaje, 1]]]
];
/* Completa y limpia unos datos: solo pasan las claves conocidas, con su tipo. Sirve también para archivos abiertos */
function limpiar(d, base) {
  const o = {};
  for (const k in base) {
    const v = d?.[k], b = base[k];
    if (Array.isArray(b)) continue;
    if (b && typeof b === 'object') o[k] = limpiar(v, b);
    else if (typeof b === 'string') o[k] = typeof v === 'string' ? v.slice(0, 40) : b;
    else if (typeof b === 'boolean') o[k] = typeof v === 'boolean' ? v : b;
    else o[k] = typeof v === 'number' && Number.isFinite(v) || v === null && b === null ? v : b;
  }
  return o;
}
function normal(d) {
  const o = limpiar(d, BASE), lista = (v, b, n) => (Array.isArray(v) ? v : []).slice(0, n).map(x => limpiar(x, b));
  o.estratos = lista(d.estratos, ESTRATO, 12); o.fases = lista(d.fases, FASE, 15); o.apoyos = lista(d.apoyos, APOYO, 15);
  if (!o.estratos.length) o.estratos = [{...ESTRATO}];
  if (!o.fases.length) o.fases = [{...FASE}];
  o.estratos[0].techo = 0;
  if (!['continua', 'pilotes', 'EI'].includes(o.tipo)) o.tipo = 'continua';
  for (const a of o.apoyos) { if (!['puntal', 'anclaje', 'forjado'].includes(a.tipo)) a.tipo = 'puntal'; a.pone = Math.max(0, Math.min(o.fases.length - 1, Math.trunc(a.pone))); a.quita = a.quita > a.pone && a.quita < o.fases.length ? Math.trunc(a.quita) : -1; }
  return o;
}
let D, R = null, A = null, F = null, W = null, sel = 0, vista = 0, valido = false, espera = 0, ejemplo = '';
const nombreFase = i => 'Fase ' + (i + 1) + ' · ' + corto(D.fases[i].excavacion) + ' m';

/* ---------- Formulario ---------- */
const leer = p => p.split('.').reduce((o, k) => o[k], D);
function escribir(p, v) { const k = p.split('.'), u = k.pop(); k.reduce((o, x) => o[x], D)[u] = v; }
const num = (t, p, min, max, {opt = false, ph = '', cl = ''} = {}) => { const v = leer(p); return '<label class="' + cl + '"><span>' + t + '</span><input type="number" step="any" min="' + min + '" max="' + max + '" data-p="' + p + '"' + (opt ? ' data-opt placeholder="' + ph + '"' : '') + ' value="' + (v ?? '') + '"></label>'; };
const txt = (t, p) => '<label><span>' + t + '</span><input type="text" maxlength="40" data-p="' + p + '" value="' + esc(leer(p)) + '"></label>';
const si = (t, p) => '<label class="si"><input type="checkbox" data-p="' + p + '"' + (leer(p) ? ' checked' : '') + '><span>' + t + '</span></label>';
const sele = (t, p, op) => '<label><span>' + t + '</span><select data-p="' + p + '">' + op.map(([v, n]) => '<option value="' + v + '"' + (String(leer(p)) === String(v) ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></label>';
const dos = (...x) => '<div class="two">' + x.join('') + '</div>', tres = (...x) => '<div class="tres">' + x.join('') + '</div>';
const quitar = (que, i, t) => '<button type="button" class="quitar" data-quitar="' + que + '.' + i + '">' + t + '</button>';

const resumenEstrato = e => 'Desde ' + corto(e.techo) + ' m · ' + (e.drenado ? 'φ ' + corto(e.phi) + '° · c ' + corto(e.c) : 'cᵤ ' + corto(e.c)) + ' kPa · k<sub>h</sub> ' + corto(e.kh / 1000) + ' MN/m³';
const resumenFase = (f, i) => { const p = D.apoyos.filter(a => a.pone === i).map(a => a.nombre), q = D.apoyos.filter(a => a.quita === i).map(a => a.nombre); return (p.length ? 'Coloca ' + esc(p.join(', ')) : q.length ? '' : 'Sin apoyos nuevos') + (q.length ? (p.length ? '. ' : '') + 'Retira ' + esc(q.join(', ')) : ''); };
const resumenApoyo = a => 'A ' + corto(a.z) + ' m · desde la fase ' + (a.pone + 1) + (a.quita > 0 ? ' hasta la ' + a.quita : '');

function fichaEstrato(e, i) {
  const p = 'estratos.' + i + '.';
  return '<details class="ficha" data-id="e' + i + '"><summary>' + esc(e.nombre) + '<small>' + resumenEstrato(e) + '</small></summary>' +
    (i ? '<div class="two">' + txt('Nombre', p + 'nombre') + num('Empieza a (m)', p + 'techo', 0, 100) + '</div>' : txt('Nombre', p + 'nombre')) +
    dos(num('γ (kN/m³)', p + 'gamma', 5, 30), num('γ saturado (kN/m³)', p + 'gamma_sat', 5, 30)) +
    si('Con drenaje, en tensiones efectivas', p + 'drenado') +
    (e.drenado ? dos(num('φ (°)', p + 'phi', 0, 49), num('c (kPa)', p + 'c', 0, 5000)) + dos(num('δ activo (°)', p + 'delta_a', 0, 49), num('δ pasivo (°)', p + 'delta_p', 0, 49)) + dos(num('K<sub>a</sub> horizontal', p + 'ka', .01, 1, {opt: true, ph: 'Coulomb'}), num('K<sub>p</sub> horizontal', p + 'kp', 1, 50, {opt: true, ph: 'Coulomb'})) : num('c<sub>u</sub> (kPa)', p + 'c', 0, 5000)) +
    num('Balasto horizontal k<sub>h</sub> (kN/m³)', p + 'kh', 1, 1e7) +
    dos(num('K₀', p + 'k0', 0, 5, {opt: true, ph: 'automático'}), num('Empuje mínimo / σ<sub>v</sub>', p + 'k_min', 0, 1)) +
    '<h3>Para los movimientos</h3>' + num('Módulo de descarga (MPa)', p + 'Ed', .1, 1e5) + dos(num('Rigidez del fuste (kN/m³)', p + 'kz', 1, 1e7), num('Resistencia del fuste (kPa)', p + 'tau', 0, 5000)) +
    (D.estratos.length > 1 && i ? quitar('estratos', i, 'Quitar estrato') : '') + '</details>';
}
function fichaFase(f, i) {
  const p = 'fases.' + i + '.';
  return '<details class="ficha" data-id="f' + i + '"><summary>' + nombreFase(i) + '<small>' + resumenFase(f, i) + '</small></summary>' +
    dos(num('Excavar hasta (m)', p + 'excavacion', 0, 100), num('Sobrecarga (kPa)', p + 'sobrecarga', 0, 1000, {opt: true, ph: i ? 'igual' : '0'})) +
    dos(num('Agua en el trasdós, prof. (m)', p + 'agua_trasdos', 0, 200, {opt: true, ph: 'igual'}), num('Agua en la excavación, prof. (m)', p + 'agua_excavacion', 0, 200, {opt: true, ph: 'en el fondo'})) +
    si('Filtración bajo el pie', p + 'filtracion') + (D.fases.length > 1 ? quitar('fases', i, 'Quitar fase') : '') + '</details>';
}
function fichaApoyo(a, i) {
  const p = 'apoyos.' + i + '.', f = D.fases.map((_, j) => [j, nombreFase(j)]);
  return '<details class="ficha" data-id="a' + i + '"><summary>' + esc(a.nombre) + '<small>' + resumenApoyo(a) + '</small></summary>' +
    dos(txt('Nombre', p + 'nombre'), sele('Tipo', p + 'tipo', [['puntal', 'Puntal'], ['anclaje', 'Anclaje'], ['forjado', 'Forjado']])) +
    dos(num('Profundidad (m)', p + 'z', 0, 100), num('Separación (m)', p + 'separacion', .1, 50)) +
    num('Rigidez EA/L de cada unidad (kN/m)', p + 'k', 1, 1e9) +
    (a.tipo === 'forjado' ? '' : a.tipo === 'anclaje' ? dos(num('Tesado (kN)', p + 'pretension', 0, 1e5), num('Inclinación (°)', p + 'inclinacion', 0, 60)) : num('Precarga (kN)', p + 'pretension', 0, 1e5)) +
    dos(sele('Se coloca tras', p + 'pone', f), sele('Se retira en', p + 'quita', [[-1, 'No se retira'], ...f.slice(a.pone + 1)])) + quitar('apoyos', i, 'Quitar apoyo') + '</details>';
}
function formulario(abrir) {
  const abiertas = new Set([...document.querySelectorAll('#form details[open]')].map(d => d.dataset.id)); if (abrir) abiertas.add(abrir);
  $('form').innerHTML =
    '<section><h2>Pantalla</h2>' + dos(sele('Tipo', 'tipo', [['continua', 'Muro continuo'], ['pilotes', 'Pilotes'], ['EI', 'Rigidez EI']]), num('Longitud (m)', 'longitud', 1, 100)) +
    (D.tipo === 'continua' ? dos(num('Canto (m)', 'canto', .05, 3), num('E (GPa)', 'E', .1, 300)) : D.tipo === 'pilotes' ? tres(num('Diámetro (m)', 'diametro', .1, 4), num('Entre ejes (m)', 'separacion', .1, 10), num('E (GPa)', 'E', .1, 300)) : tres(num('EI (kNm²/m)', 'EI', 1, 1e9), num('Área (m²/m)', 'area', .0001, 5), num('E (GPa)', 'E', .1, 300))) +
    '<p class="sub">En hormigón, reduce E para tener en cuenta la fisuración.</p></section>' +
    '<section><h2>Terreno</h2>' + num('Nivel freático inicial, profundidad (m)', 'agua', 0, 200, {opt: true, ph: 'sin agua'}) + D.estratos.map(fichaEstrato).join('') + '<button type="button" data-mas="estratos">Añadir estrato</button></section>' +
    '<section><h2>Fases</h2><p class="sub">En cada fase primero se excava y después se colocan los apoyos.</p>' + D.fases.map(fichaFase).join('') + '<button type="button" data-mas="fases">Añadir fase</button></section>' +
    '<section><h2>Apoyos</h2>' + (D.apoyos.length ? D.apoyos.map(fichaApoyo).join('') : '<p class="sub">Pantalla en voladizo.</p>') + '<button type="button" data-mas="apoyos">Añadir apoyo</button></section>' +
    '<section><h2>Movimientos</h2>' + num('Asiento máx. / movimiento horizontal máx.', 'mov.relacion', .05, 5) + '<p class="sub">Lo habitual está entre 0,5 y 1.</p>' +
    dos(num('Ancho de la excavación (m)', 'mov.ancho', .5, 1000), num('Largo de la excavación (m)', 'mov.largo', .5, 10000, {opt: true, ph: 'indefinido'})) + num('Base rígida, profundidad (m)', 'mov.base', .1, 1000, {opt: true, ph: 'automática'}) +
    dos(num('Rigidez de la punta (kN/m³)', 'mov.kpunta', 1, 1e8), num('Resistencia de la punta (kPa)', 'mov.qpunta', 0, 1e6)) + dos(num('Peso de la pantalla (kN/m³)', 'mov.gamma', 0, 100), num('Carga final en cabeza (kN/m)', 'mov.carga', 0, 1e5)) + '</section>' +
    '<section class="no-imprimir"><h2>Archivo</h2><button type="button" id="guardar">Guardar datos</button><button type="button" id="abrir">Abrir datos</button><input id="archivo" type="file" accept=".json,application/json" hidden></section>';
  for (const d of document.querySelectorAll('#form details')) d.open = abiertas.has(d.dataset.id);
}
function titulos() {     // actualiza los resúmenes sin rehacer el formulario, para no perder el cursor
  const pon = (id, t, s) => { const d = document.querySelector('[data-id="' + id + '"] summary'); if (d) d.innerHTML = t + '<small>' + s + '</small>'; };
  D.estratos.forEach((e, i) => pon('e' + i, esc(e.nombre), resumenEstrato(e))); D.fases.forEach((f, i) => pon('f' + i, nombreFase(i), resumenFase(f, i))); D.apoyos.forEach((a, i) => pon('a' + i, esc(a.nombre), resumenApoyo(a)));
}

/* ---------- Cálculo ---------- */
const conDatos = (d, f) => { const antes = D; D = normal(d); try { return f(); } finally { D = antes; } };
const eiArea = () => { const E = D.E * 1e6; return D.tipo === 'continua' ? [P.EI.continua(D.canto, E), D.canto] : D.tipo === 'pilotes' ? [P.EI.pilotes(D.diametro, D.separacion, E), Math.PI * D.diametro ** 2 / 4 / D.separacion] : [D.EI, D.area]; };
const capas = () => [...D.estratos].sort((a, b) => a.techo - b.techo);
function entrada(factor = 1) {
  const estratos = capas().map(e => ({nombre: e.nombre, techo: e.techo, gamma: e.gamma, gamma_sat: e.gamma_sat, phi: e.drenado ? e.phi : 0, c: e.c, kh: e.kh * factor, delta_a: e.drenado ? e.delta_a : 0, delta_p: e.drenado ? e.delta_p : 0, k_min: e.k_min, drenado: e.drenado, ...(e.k0 === null ? {} : {k0: e.k0}), ...(e.drenado && e.ka !== null ? {ka: e.ka} : {}), ...(e.drenado && e.kp !== null ? {kp: e.kp} : {})}));
  const fases = D.fases.map((f, i) => ({nombre: nombreFase(i), ...f, retirar: D.apoyos.filter(a => a.quita === i).map(a => a.nombre),
    instalar: D.apoyos.filter(a => a.pone === i).map(a => ({nombre: a.nombre, z: a.z, k: a.k, separacion: a.separacion, pretension: a.tipo === 'forjado' ? 0 : a.pretension, inclinacion: a.tipo === 'anclaje' ? a.inclinacion : 0, bilateral: a.tipo === 'forjado'}))}));
  return {longitud: D.longitud, EI: eiArea()[0], estratos, fases, agua: D.agua ?? Infinity, dz: Math.max(.1, D.longitud / 300)};
}
const intenta = f => { try { return [f(), null]; } catch (e) { return [null, e.message.replace(/^Fase '(Fase [^']*)'/, '$1')]; } };
function calcular() {
  const mal = document.querySelector('#form [data-p]:invalid, #form input[type=number]:not([data-opt]):placeholder-shown, #form input[aria-invalid=true]');
  $('warn').textContent = ''; let r = null;
  if (mal) $('warn').textContent = 'Revisa «' + mal.closest('label').textContent.trim() + '»' + (mal.closest('.ficha') ? ' en ' + mal.closest('.ficha').querySelector('summary').firstChild.textContent : '') + '. Valores admitidos: de ' + mal.min.replace('.', ',') + ' a ' + (+mal.max).toLocaleString('es-ES') + '.';
  else { const [x, e] = intenta(() => P.calcular(entrada())); r = x; if (e) $('warn').textContent = e + '.'; }
  const era = valido; valido = !!r;
  document.body.classList.toggle('sin-datos', !valido); $('experiment').inert = !valido; $('fases').inert = !valido;
  if (!valido) return;
  const antes = R; R = r; R.justa = intenta(() => P.clavaJusta(entrada()))[0] === true;
  if (!antes || !era && sel >= R.fases.length || antes.fases.length !== R.fases.length) sel = R.fases.length - 1;
  const m = D.mov, c = capas(), [, area] = eiArea();
  A = intenta(() => P.asientosTrasdos(R, m.relacion));
  F = intenta(() => P.levantamientoFondo(R, {ancho: m.ancho, largo: m.largo, base: m.base, modulos: c.map(e => e.Ed * 1000)}));
  W = intenta(() => P.movimientoVertical(R, {area, E: D.E * 1e6, gamma: m.gamma, fuste: c.map(e => [e.kz, e.tau]), punta: [m.kpunta, m.qpunta], cargas: {[R.fases.at(-1).nombre]: m.carga}}));
  pintar(); movimientos(); sensibilidad();
  try { localStorage.setItem(CLAVE, JSON.stringify({ejemplo, D})); } catch (e) { /* sin almacenamiento: no pasa nada */ }
}
const pronto = () => { clearTimeout(espera); espera = setTimeout(calcular, 160); };

/* ---------- Dibujo ---------- */
const TIERRAS = ['#ecdcc3', '#dcc4a0', '#d9cfc0', '#c9b08c', '#e3d3ae', '#cdbfae'];
const paso = (r, n = 5) => { const p = 10 ** Math.floor(Math.log10(r / n)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => r / s <= n + 1e-9); };
const dec = s => (String(+s.toPrecision(3)).split('.')[1] || '').length;
const linea = (pts, c, w = 2.4, x = '') => '<polyline points="' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" ' + x + '/>';
const area = (pts, c, x = '') => '<polygon points="' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="' + c + '" ' + x + '/>';
const texto = (x, y, s, a = 'start', cl = '') => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + a + '" class="' + cl + '">' + s + '</text>';
const alto = {seccion: [380, 30, 26], empujes: [380, 30, 26], dU: [340, 12, 26], dV: [340, 12, 26], dM: [340, 12, 26]};   // alto, margen superior e inferior
const ez = id => { const [h, a, b] = alto[id], H = R.modelo.H; return {py: z => a + (h - a - b) * z / H, z: y => (y - a) * H / (h - a - b)}; };
function ejeZ(id, x0, x1, etiquetas = true) {
  const H = R.modelo.H, s = paso(H, 7), {py} = ez(id); let o = '';
  for (let z = 0; z <= H * (1 + 1e-9); z += s) o += '<path d="M' + x0 + ' ' + py(z).toFixed(1) + 'H' + x1 + '" stroke="var(--rejilla)"/>' + (etiquetas ? texto(x0 - 6, py(z) + 4.5, corto(+z.toFixed(3)), 'end') : '');
  return o;
}
const guia = '<path class="guia" stroke="var(--tinta)" stroke-width="1" stroke-dasharray="3 3" d=""/>';

function seccion(f) {
  const m = R.modelo, {py} = ez('seccion'), H = m.H, xw = 218, g = 9, izq = 34, der = 420, yb = py(H), ye = py(f.excavacion), um = amax(f.u), k = um > 1e-9 ? 24 / um : 0;
  let s = '<defs><marker id="fl" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4 0 8z" fill="var(--terreno)"/></marker></defs>';
  m.capas.forEach((e, i) => {
    const a = py(Math.min(e.techo, H)), b = i + 1 < m.capas.length ? py(Math.min(m.capas[i + 1].techo, H)) : yb + 14; if (b <= a) return;
    const c = TIERRAS[i % TIERRAS.length]; s += '<rect x="' + izq + '" y="' + a + '" width="' + (xw - izq) + '" height="' + (b - a) + '" fill="' + c + '"/>';
    if (b > ye) s += '<rect x="' + xw + '" y="' + Math.max(a, ye) + '" width="' + (der - xw) + '" height="' + (b - Math.max(a, ye)) + '" fill="' + c + '"/>';
  });
  const agua = (z, x0, x1) => { if (!(z < H)) return ''; const y = py(z); return '<rect x="' + x0 + '" y="' + y + '" width="' + (x1 - x0) + '" height="' + (yb + 14 - y) + '" fill="var(--celda)" opacity=".17"/><path d="M' + x0 + ' ' + y + 'H' + x1 + '" stroke="var(--celda)" stroke-width="1.6"/><path d="M' + (x1 - 26) + ' ' + (y - 1) + 'l-6 -9h12z" fill="var(--celda)"/>'; };
  s += agua(f.agua_t, izq, xw) + agua(f.agua_e, xw, der);
  s += '<path d="M' + izq + ' ' + py(0) + 'H' + xw + 'M' + xw + ' ' + ye + 'H' + der + '" stroke="var(--tinta)" stroke-width="1.8"/>';
  if (f.sobrecarga > 0) { for (let x = izq + 12; x < xw - 6; x += 24) s += '<path d="M' + x + ' 12V' + (py(0) - 2) + '" stroke="var(--terreno)" stroke-width="1.6" marker-end="url(#fl)"/>'; s += texto(der, 18, 'q = ' + corto(f.sobrecarga) + ' kPa', 'end', 'nom'); }
  m.capas.forEach((e, i) => { const a = py(Math.min(e.techo, H)), b = i + 1 < m.capas.length ? py(Math.min(m.capas[i + 1].techo, H)) : yb; if (b - a > 17) s += texto(izq + 8, a + 15, esc(e.nombre), 'start', 'nom'); });
  for (const [n, t] of Object.entries(f.apoyos)) {
    const a = D.apoyos.find(a => a.nombre === n), i = m.nudo(a.z), y = py(a.z), x = xw + f.u[i] * k;
    if (a.tipo === 'anclaje') { const c = Math.cos(a.inclinacion * Math.PI / 180), q = Math.sin(a.inclinacion * Math.PI / 180), L = 165; s += '<path d="M' + x + ' ' + y + 'L' + (x - L * c) + ' ' + (y + L * q) + '" stroke="var(--petroleo)" stroke-width="2"/><path d="M' + (x - L * .6 * c) + ' ' + (y + L * .6 * q) + 'L' + (x - L * c) + ' ' + (y + L * q) + '" stroke="var(--acero)" stroke-width="8" stroke-linecap="round" opacity=".75"/><path d="M' + (x + g / 2) + ' ' + (y - 7) + 'l8 3v8l-8 3z" fill="var(--petroleo)"/>'; }
    else s += '<path d="M' + (x + g / 2) + ' ' + y + 'H' + der + '" stroke="var(--' + (a.tipo === 'forjado' ? 'acero-2' : 'petroleo') + ')" stroke-width="' + (a.tipo === 'forjado' ? 9 : 4) + '"/>';
    s += texto(der - 4, y - 8, esc(n) + ' · ' + fmt(t, 0) + ' kN/m', 'end', 'nom');
  }
  const eje = R.z.map((z, i) => [xw + f.u[i] * k, py(z)]);
  s += '<path d="M' + xw + ' ' + py(0) + 'V' + yb + '" stroke="var(--tinta)" stroke-dasharray="3 4" opacity=".55"/>' + linea(eje, 'var(--petroleo)', g, 'stroke-linecap="butt"');
  s += texto(der - 4, Math.min(ye + 16, yb + 8), 'Fondo a ' + corto(f.excavacion) + ' m', 'end', 'nom');
  const pz = paso(H, 7); for (let z = 0; z <= H * (1 + 1e-9); z += pz) s += texto(izq - 6, py(z) + 4.5, corto(+z.toFixed(3)), 'end');
  $('seccion').innerHTML = s + texto(izq - 6, 14, 'm', 'end') + guia;
  const esc_ = H / (ez('seccion').py(H) - ez('seccion').py(0)); $('escala').textContent = k ? 'deformada × ' + Math.round(k * esc_ / 10 ** Math.floor(Math.log10(k * esc_))) * 10 ** Math.floor(Math.log10(k * esc_)) : 'sin deformar';
}

function empujes(f) {
  const {py} = ez('empujes'), x0 = 34, x1 = 416, xc = (x0 + x1) / 2, z = R.zg, n = z.length;
  const T = z.map((_, i) => f.empuje_trasdos[i] + f.agua_trasdos[i]), X = z.map((_, i) => f.empuje_excavacion[i] + f.agua_excavacion[i]), top = 1.12 * Math.max(maxi(T), maxi(X), 1), k = (x1 - xc) / top;
  let s = ejeZ('empujes', x0, x1); const p = paso(top, 3);
  for (let v = p; v <= top; v += p) for (const q of [-1, 1]) s += '<path d="M' + (xc + q * v * k) + ' ' + py(0) + 'V' + py(R.modelo.H) + '" stroke="var(--rejilla)"/>' + texto(xc + q * v * k, 372, corto(+v.toPrecision(6)), 'middle');
  const lado = (q, a, b, c) => area([...z.map((v, i) => [xc + q * k * a[i], py(v)]), ...z.map((v, i) => [xc + q * k * b[n - 1 - i], py(z[n - 1 - i])])], c), cero = z.map(() => 0);
  s += lado(-1, cero, f.agua_trasdos, '#a9d3e4') + lado(-1, f.agua_trasdos, T, '#e3b592') + lado(1, cero, f.agua_excavacion, '#a9d3e4') + lado(1, f.agua_excavacion, X, '#e3b592');
  const lp = []; z.forEach((v, i) => { if (v > f.excavacion) lp.push([xc + k * Math.min(top, f.pasivo_excavacion[i] + f.agua_excavacion[i]), py(v)]); });
  const fin = lp.findIndex(q => q[0] >= x1 - .01); s += linea(fin < 0 ? lp : lp.slice(0, fin + 1), 'var(--gris)', 1.8, 'stroke-dasharray="5 4"');
  s += '<path d="M' + xc + ' ' + py(0) + 'V' + py(R.modelo.H) + '" stroke="var(--petroleo)" stroke-width="4"/><path d="M' + xc + ' ' + py(f.excavacion) + 'H' + x1 + '" stroke="var(--tinta)" stroke-width="1.6"/>';
  $('empujes').innerHTML = s + texto(x0, 16, 'Trasdós', 'start', 'nom') + texto(x1, 16, 'Excavación', 'end', 'nom') + texto(xc, 372, '0', 'middle') + guia;
}

const serie = (f, q) => q === 'V' ? R.z.flatMap((z, i) => [[f.V[i], z], [f.V_inf[i], z]]) : R.z.map((z, i) => [f[q][i] * (q === 'u' ? 1000 : 1), z]);
function diagrama(id, q, f) {
  const {py} = ez(id), x0 = 30, x1 = 264, env = vista === 1, todas = env ? R.fases.map(g => serie(g, q)) : [serie(f, q)], vals = todas.flat().map(p => p[0]);
  let a = Math.min(0, mini(vals)), b = Math.max(0, maxi(vals)); if (b - a < 1e-6) b = a + 1; const r = b - a; a -= a < 0 ? .16 * r : .03 * r; b += b > 0 ? .16 * r : .03 * r;
  const px = v => x0 + (x1 - x0) * (v - a) / (b - a), p = paso(b - a, 4), H = R.modelo.H, pts = v => v.map(([x, z]) => [px(x), py(z)]);
  let s = ejeZ(id, x0, x1);
  for (let v = Math.ceil(a / p) * p; v <= b; v += p) s += '<path d="M' + px(v) + ' ' + py(0) + 'V' + py(H) + '" stroke="var(--rejilla)"/>' + texto(px(v), 332, fmt(v, dec(p)), 'middle');
  s += '<path d="M' + px(0) + ' ' + py(0) + 'V' + py(H) + '" stroke="var(--gris)"/><path d="M' + x0 + ' ' + py(env ? R.fases.at(-1).excavacion : f.excavacion) + 'H' + x1 + '" stroke="var(--gris)" stroke-width="1.5" stroke-dasharray="6 4"/>';
  let marcas;
  if (env) {
    const [lo, hi] = P.envolvente(R, q).map(e => e.map((v, i) => [v * (q === 'u' ? 1000 : 1), R.z[i]]));
    s += area(pts([...lo, ...[...hi].reverse()]), 'var(--petroleo-2)', 'opacity=".14"') + todas.map(t => linea(pts(t), 'var(--gris)', .9, 'opacity=".55"')).join('') + linea(pts(lo), 'var(--petroleo)') + linea(pts(hi), 'var(--petroleo)'); marcas = [...lo, ...hi];
  } else { const t = todas[0]; s += area([[px(0), py(0)], ...pts(t), [px(0), py(H)]], 'var(--petroleo-2)', 'opacity=".12"') + linea(pts(t), 'var(--petroleo)'); marcas = t; }
  const M = amax(marcas.map(p => p[0]));
  for (const e of new Set([marcas.reduce((m, p) => p[0] > m[0] ? p : m), marcas.reduce((m, p) => p[0] < m[0] ? p : m)])) if (Math.abs(e[0]) > .08 * M && M > 1e-6) {
    const x = px(e[0]), y = py(e[1]); s += '<circle cx="' + x + '" cy="' + y + '" r="4.5" fill="var(--petroleo)" stroke="#fff" stroke-width="1.5"/>' + texto(Math.max(x0 + 18, Math.min(x1 - 16, x)), y < 34 ? y + 20 : y - 9, fmt(e[0], q === 'u' ? 1 : 0), 'middle', 'val');
  }
  $(id).innerHTML = s + guia;
}

/* Gráfica con distancia en horizontal. Lienzo de 420 × 270 */
function perfil(id, X, y0, y1, xt, abajo) {
  const px = v => 46 + 366 * v / X, py = v => abajo ? 14 + 206 * v / y1 : 220 - 206 * (v - y0) / (y1 - y0), sx = paso(X, 6), sy = paso(y1 - y0, 5); let s = '';
  for (let v = 0; v <= y1 * (1 + 1e-9); v += sy) s += '<path d="M46 ' + py(v) + 'H412" stroke="var(--' + (v ? 'rejilla' : 'gris') + ')"/>' + texto(40, py(v) + 4.5, fmt(v, dec(sy)), 'end');
  for (let v = 0; v <= X * (1 + 1e-9); v += sx) s += '<path d="M' + px(v) + ' 14V220" stroke="var(--' + (v ? 'rejilla' : 'gris') + ')"/>' + texto(px(v), 238, corto(+v.toPrecision(6)), 'middle');
  return {s: s + texto(412, 260, xt, 'end'), px, py};
}
function movimientos() {
  const [a, ea] = A, [l, el] = F, [w, ew] = W, um = 1000 * maxi(R.fases.map(f => maxi(f.u)));
  const am = a ? 1000 * maxi(a.envolvente) : NaN, lm = l ? 1000 * maxi(l.fases.map(f => maxi(f.h))) : NaN, wm = w ? 1000 * maxi(w.map(x => x.w[0])) : NaN;
  $('cifras').innerHTML = [['Asiento máximo en el trasdós', fmt(am) + ' mm', fmt(D.mov.relacion, 2) + ' × ' + fmt(um) + ' mm de movimiento horizontal'], ['Levantamiento máximo del fondo', fmt(lm) + ' mm', l ? 'Calculado hasta ' + fmt(l.fases.at(-1).profundidad) + ' m de profundidad' : ''],
    ['Descenso de la pantalla', fmt(wm, wm < 10 ? 2 : 1) + ' mm', w ? 'Carga vertical: ' + fmt(100 * maxi(w.map(x => x.utilizacion)), 0) + ' % de la resistencia' : '']].map(([t, v, n]) => '<div>' + t + '<strong>' + v + '</strong>' + n + '</div>').join('');
  $('avisosMov').textContent = [ea, el, ew].filter(Boolean).map(e => e + '.').join('\n');
  $('gAsientos').innerHTML = $('gFondo').innerHTML = '';
  if (a) {
    const X = a.x.at(-1), Y = Math.max(am, .1) * 1.15, {s, px, py} = perfil('gAsientos', X, 0, Y, 'Distancia a la pantalla (m)', true), pt = v => v.map((y, i) => [px(a.x[i]), py(1000 * y)]), x1 = +$('x1').value, x2 = +$('x2').value; let g = s;
    if (x1 >= 0 && x2 > x1 && x1 < X) g += '<rect x="' + px(x1) + '" y="14" width="' + (px(Math.min(x2, X)) - px(x1)) + '" height="206" fill="var(--acero)" opacity=".13"/>' + texto((px(x1) + px(Math.min(x2, X))) / 2, 212, 'Edificio', 'middle', 'nom');
    $('gAsientos').innerHTML = g + a.fases.map(f => linea(pt(f.s), 'var(--gris)', .9, 'opacity=".55"')).join('') + linea(pt(a.envolvente), 'var(--petroleo)');
    const [e, err] = intenta(() => a.edificio(x1, x2));
    $('edificio').textContent = err ? err + '.' : 'Asientos de ' + fmt(1000 * e.s1) + ' y ' + fmt(1000 * e.s2) + ' mm. Distorsión angular ' + (e.distorsion > 1e-7 ? 'de 1/' + Math.round(1 / e.distorsion).toLocaleString('es-ES') : 'nula') + ', la peor de todas las fases.';
  }
  if (l) {
    const X = l.x.at(-1), {s, px, py} = perfil('gFondo', X, 0, Math.max(lm, .1) * 1.15, 'Posición a lo ancho de la excavación (m)'), n = l.fases.length;
    let g = s; const rotulos = [];
    l.fases.forEach((f, i) => { const y = py(1000 * maxi(f.h)); g += linea(f.h.map((v, j) => [px(l.x[j]), py(1000 * v)]), i === n - 1 ? 'var(--petroleo)' : 'var(--gris)', i === n - 1 ? 2.4 : 1.2); if (maxi(f.h) > 0) rotulos.push([y, i]); });
    let ult = -99; for (const [y, i] of rotulos.sort((a, b) => a[0] - b[0])) { const v = Math.max(y + 17, ult + 17); if (v < 214) { g += texto(px(X / 2), v, 'Fase ' + (i + 1) + ': ' + fmt(1000 * maxi(l.fases[i].h)), 'middle', 'val'); ult = v; } }
    $('gFondo').innerHTML = g;
  }
}

/* ---------- Tablas ---------- */
const tabla = (cols, filas) => '<table><thead><tr>' + cols.map(c => '<th scope="col">' + c + '</th>').join('') + '</tr></thead><tbody>' + filas.join('') + '</tbody></table>';
const cortante = f => Math.max(amax(f.V), amax(f.V_inf));
const cifras = f => [fmt(1000 * maxi(f.u)), fmt(Math.max(0, maxi(f.M)), 0), fmt(Math.min(0, mini(f.M)), 0), fmt(cortante(f), 0)];
const u2 = (t, u) => t + '<small>' + u + '</small>', COL = [u2('Mov. máx.', 'mm'), u2('M intradós', 'kNm/m'), u2('M trasdós', 'kNm/m'), u2('V máx.', 'kN/m')];
const COEF = [['fondo', 'Rotura del fondo'], ['sifonamiento', 'Sifonamiento']], coef = x => x === null ? '—' : x > 99 ? '> 99' : fmt(Math.floor(x * 100 + 1e-7) / 100, 2);
function pintar() {
  const f = R.fases[sel], CO = COEF.filter(([k]) => R.fases.some(g => g[k] !== null));
  $('fases').innerHTML = R.fases.map((x, i) => '<button type="button" data-fase="' + i + '" class="' + (i === sel ? 'on' : '') + '" aria-pressed="' + (i === sel) + '">' + esc(x.nombre) + '</button>').join('');
  const t = $('fases'), b = t.querySelector('.on'); t.scrollLeft = b.offsetLeft - t.offsetLeft - (t.clientWidth - b.offsetWidth) / 2;
  $('vistas').innerHTML = ['Fase seleccionada', 'Envolvente de todas las fases'].map((v, i) => '<button type="button" data-vista="' + i + '" class="' + (i === vista ? 'on' : '') + '" aria-pressed="' + (i === vista) + '">' + v + '</button>').join('');
  seccion(f); empujes(f); diagrama('dU', 'u', f); diagrama('dV', 'V', f); diagrama('dM', 'M', f); lectura(null);
  const c = cifras(f), ap = Object.entries(f.apoyos).sort((a, b) => b[1] - a[1])[0];
  $('meters').innerHTML = [['Movimiento máx.', c[0], 'mm'], ['Flector intradós', c[1], 'kNm/m'], ['Flector trasdós', c[2], 'kNm/m'], ['Cortante máx.', c[3], 'kN/m'], ['Pasivo movilizado', fmt(100 * f.pasivo_movilizado, 0), '%'], ap ? [esc(ap[0]), fmt(ap[1], 0), 'kN/m'] : ['Apoyos', '—', ''], ...COEF.filter(([k]) => f[k] !== null).map(([k, t]) => [t, coef(f[k]), ''])].map(([l, v, u]) => '<article>' + l + '<strong>' + v + ' <small>' + u + '</small></strong></article>').join('');
  $('meters').style.setProperty('--n', $('meters').children.length > 6 ? 4 : 6);
  $('avisos').textContent = [...(R.justa ? ['La clava es justa: dividida por 1,2, alguna fase se queda sin equilibrio'] : []), ...f.avisos].map(a => a + '.').join('\n');
  const nom = D.apoyos.map(a => a.nombre), mx = P.cargaMaximaApoyos(R), celdas = v => v.map(x => '<td class="fijo">' + x + '</td>').join('');
  const carga = (g, n) => { const a = D.apoyos.find(a => a.nombre === n), t = g.apoyos[n]; return t === undefined ? '—' : fmt(t, 0) + (a.separacion !== 1 || a.tipo === 'anclaje' ? '<small>' + fmt(g.axiles[n], 0) + ' kN por unidad</small>' : ''); };
  const env = q => P.envolvente(R, q);
  $('tabla').innerHTML = tabla(['Fase', ...COL, u2('Pasivo', 'movilizado'), ...CO.map(([, t]) => u2(t, 'coeficiente')), ...nom.map(n => u2(esc(n), 'kN/m'))], [...R.fases.map((g, i) => '<tr' + (i === sel ? ' aria-current="true"' : '') + '><td class="fijo"><button type="button" data-fase="' + i + '">' + esc(g.nombre) + '</button></td>' + celdas([...cifras(g), fmt(100 * g.pasivo_movilizado, 0) + ' %', ...CO.map(([k]) => coef(g[k])), ...nom.map(n => carga(g, n))]) + '</tr>'),
    '<tr><td class="fijo"><b>Envolvente</b></td>' + celdas([fmt(1000 * maxi(env('u')[1])), fmt(Math.max(0, maxi(env('M')[1])), 0), fmt(Math.min(0, mini(env('M')[0])), 0), fmt(maxi(R.fases.map(cortante)), 0), fmt(100 * maxi(R.fases.map(g => g.pasivo_movilizado)), 0) + ' %', ...CO.map(([k]) => coef(mini(R.fases.map(g => g[k]).filter(x => x !== null)))), ...nom.map(n => mx[n] === undefined ? '—' : fmt(mx[n], 0))].map(x => '<b>' + x + '</b>')) + '</tr>']);
  if ($('detalle').open) valores();
}
function sensibilidad() {
  const nom = D.apoyos.map(a => a.nombre), filas = [.5, 1, 2].map(k => {
    const [r, e] = k === 1 ? [R, null] : intenta(() => P.calcular(entrada(k))), t = '<td class="fijo">k<sub>h</sub> × ' + corto(k) + '</td>';
    if (e) return '<tr>' + t + '<td colspan="' + (4 + nom.length) + '">' + esc(e) + '</td></tr>';
    const [lo, hi] = P.envolvente(r, 'M'), mx = P.cargaMaximaApoyos(r);
    return '<tr>' + t + [fmt(1000 * maxi(r.fases.map(f => maxi(f.u)))), fmt(Math.max(0, maxi(hi)), 0), fmt(Math.min(0, mini(lo)), 0), fmt(maxi(r.fases.map(cortante)), 0), ...nom.map(n => mx[n] === undefined ? '—' : fmt(mx[n], 0))].map(x => '<td class="fijo">' + x + '</td>').join('') + '</tr>';
  });
  $('sensibilidad').innerHTML = tabla(['Balasto', ...COL, ...nom.map(n => u2(esc(n), 'kN/m'))], filas);
}
function valores() {
  const f = R.fases[sel], n = Math.max(1, Math.round(.5 / (R.modelo.H / R.z.length))), clave = new Set([0, R.z.length - 1, R.modelo.nudo(f.excavacion), ...Object.keys(f.apoyos).map(a => R.modelo.nudo(D.apoyos.find(x => x.nombre === a).z)), f.M.indexOf(maxi(f.M)), f.M.indexOf(mini(f.M)), f.u.indexOf(maxi(f.u))]);
  $('valores').innerHTML = tabla(['z (m)', 'u (mm)', 'V encima (kN/m)', 'V debajo (kN/m)', 'M (kNm/m)'], R.z.map((z, i) => i % n && !clave.has(i) ? '' : '<tr><td>' + fmt(z, 2) + '</td>' + [fmt(1000 * f.u[i], 2), fmt(f.V[i]), fmt(f.V_inf[i]), fmt(f.M[i])].map(v => '<td>' + v + '</td>').join('') + '</tr>'));
}

/* Contraste con casos publicados. Se calcula al abrir el apartado */
function contraste() {
  $('contraste').innerHTML = tabla(['Caso', 'Magnitud', 'Publicado', 'Esta app', 'Diferencia'], CASOS.flatMap(([t, f, d, v], i) => {
    const [r, e] = intenta(() => conDatos(d, () => P.calcular(entrada())));
    return v.map(([m, pub, lee, n], j) => { const x = r ? lee(r) : NaN; return '<tr>' + (j ? '' : '<td rowspan="' + v.length + '"><b>' + t + '</b><small><a href="' + FUENTES[f][1] + '" target="_blank" rel="noopener">' + FUENTES[f][0] + '</a></small><button type="button" data-caso="' + i + '">Cargar este caso</button></td>') + '<td class="fijo mag">' + m + '</td><td class="fijo">' + fmt(pub, n) + '</td><td class="fijo">' + (e || fmt(x, n)) + '</td><td class="fijo">' + (100 * (x / pub - 1) >= .5 ? '+' : '') + fmt(100 * (x / pub - 1), 0) + ' %</td></tr>'; });
  }));
}

/* Lectura a una profundidad, al pasar por los dibujos */
function lectura(z) {
  if (z === null || !valido) { $('lectura').textContent = 'Pasa por los dibujos, o tócalos, para leer los valores a cada profundidad.'; for (const p of document.querySelectorAll('.guia')) p.setAttribute('d', ''); return; }
  z = Math.max(0, Math.min(R.modelo.H, z)); const f = R.fases[sel], de = v => P.interp(z, R.z, v), dg = v => P.interp(z, R.zg, v), i = R.modelo.nudo(z);
  for (const id in alto) { const y = ez(id).py(z); $(id).querySelector('.guia')?.setAttribute('d', 'M' + (id[0] === 'd' ? 30 : 34) + ' ' + y + 'H' + (id[0] === 'd' ? 264 : 416)); }
  $('lectura').innerHTML = '<b>z = ' + fmt(z, 2) + ' m</b> · u ' + fmt(1000 * de(f.u)) + ' mm · V ' + fmt(R.z[i] < z ? f.V_inf[i] + (z - R.z[i]) / Math.max(1e-9, (R.z[i + 1] ?? z) - R.z[i]) * ((f.V[i + 1] ?? 0) - f.V_inf[i]) : i ? f.V_inf[i - 1] + (z - R.z[i - 1]) / (R.z[i] - R.z[i - 1]) * (f.V[i] - f.V_inf[i - 1]) : f.V[0], 0) + ' kN/m · M ' + fmt(de(f.M), 0) + ' kNm/m · empujes ' + fmt(dg(f.empuje_trasdos) + dg(f.agua_trasdos), 0) + ' y ' + fmt(z > f.excavacion ? dg(f.empuje_excavacion) + dg(f.agua_excavacion) : 0, 0) + ' kPa';
}
for (const id in alto) { const s = $(id), ver = e => { if (!valido) return; const b = s.getBoundingClientRect(); lectura(ez(id).z((e.clientY - b.top) * alto[id][0] / b.height)); }; s.addEventListener('pointermove', ver); s.addEventListener('pointerdown', ver); s.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') lectura(null); }); }

/* ---------- Mandos ---------- */
function cargar(d, nombre = '') {
  D = normal(d); ejemplo = nombre; R = null; sel = 99;
  $('ejemplos').innerHTML = Object.keys(EJEMPLOS).map(k => '<button type="button" data-ejemplo="' + k + '" class="' + (k === ejemplo ? 'on' : '') + '" aria-pressed="' + (k === ejemplo) + '">' + k + '</button>').join('');
  for (const x of document.querySelectorAll('#form details')) x.open = false;
  formulario(); calcular();
}
function propio() { if (ejemplo) { ejemplo = ''; for (const b of $('ejemplos').children) { b.className = ''; b.setAttribute('aria-pressed', false); } } }
$('form').addEventListener('input', e => {
  const c = e.target, p = c.dataset.p; if (!p) return; propio();
  if (c.type === 'checkbox') { escribir(p, c.checked); formulario(); return pronto(); }
  if (c.tagName === 'SELECT') { escribir(p, /pone|quita/.test(p) ? +c.value : c.value); D = normal(D); formulario(); document.querySelector('[data-p="' + p + '"]')?.focus(); return pronto(); }
  if (c.type === 'text') { const [l, i] = p.split('.'), v = c.value.trim(), rep = !v || l === 'apoyos' && D.apoyos.some((a, j) => j !== +i && a.nombre === v); c.setAttribute('aria-invalid', rep); if (rep) { $('warn').textContent = v ? 'Ya hay otro apoyo con ese nombre.' : 'El nombre no puede quedar vacío.'; return; } escribir(p, v); }
  else { const vacio = c.value === '', opt = 'opt' in c.dataset, mal = c.validity.badInput || !c.validity.valid || vacio && !opt; c.setAttribute('aria-invalid', mal); if (!mal) escribir(p, vacio ? null : +c.value); }
  titulos(); pronto();
});
$('form').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.mas) {
    const q = b.dataset.mas, v = D[q], u = v.at(-1); propio();
    if (q === 'estratos') v.push({...u, nombre: 'Estrato ' + (v.length + 1), techo: +(u.techo + 3).toFixed(2)});
    if (q === 'fases') v.push({...FASE, excavacion: +Math.min(u.excavacion + 2, (u.excavacion + D.longitud) / 2).toFixed(1), filtracion: u.filtracion});
    if (q === 'apoyos') { let n = v.length + 1; while (v.some(a => a.nombre === 'Puntal ' + n)) n++; const i = Math.max(0, D.fases.length - 2); v.push({...APOYO, nombre: 'Puntal ' + n, z: +Math.max(0, D.fases[i].excavacion - .5).toFixed(2), pone: i}); }
    formulario(q[0] + (v.length - 1)); document.querySelector('[data-id="' + q[0] + (v.length - 1) + '"] input')?.focus(); return calcular();
  }
  if (b.dataset.quitar) {
    const [q, i] = b.dataset.quitar.split('.'); D[q].splice(+i, 1); propio();
    if (q === 'fases') for (const a of D.apoyos) { if (a.pone >= +i && a.pone > 0) a.pone--; if (a.quita > +i) a.quita--; else if (a.quita === +i) a.quita = -1; }
    D = normal(D); for (const x of document.querySelectorAll('#form details')) x.open = false; formulario(); return calcular();
  }
  if (b.id === 'guardar') descargar('pantalla.json', JSON.stringify({aplicacion: 'pantallas', version: 1, datos: D}, null, 1), 'application/json');
  if (b.id === 'abrir') $('archivo').click();
});
$('form').addEventListener('change', async e => {
  if (e.target.id !== 'archivo' || !e.target.files[0]) return;
  try { const j = JSON.parse(await e.target.files[0].text()); if (j.aplicacion !== 'pantallas' || !j.datos) throw 0; cargar(j.datos); } catch (x) { $('warn').textContent = 'Ese archivo no es de esta aplicación.'; e.target.value = ''; }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.fase !== undefined) { sel = +b.dataset.fase; const enTabla = !!b.closest('#tabla'); pintar(); document.querySelector((enTabla ? '#tabla' : '#fases') + ' [data-fase="' + sel + '"]').focus({preventScroll: true}); }
  if (b.dataset.vista !== undefined) { vista = +b.dataset.vista; pintar(); document.querySelector('[data-vista="' + vista + '"]').focus({preventScroll: true}); }
  if (b.dataset.caso) { cargar(CASOS[+b.dataset.caso][2]); scrollTo({top: 0, behavior: 'smooth'}); }
  if (b.dataset.ejemplo) { cargar(EJEMPLOS[b.dataset.ejemplo], b.dataset.ejemplo); document.querySelector('[data-ejemplo="' + b.dataset.ejemplo + '"]').focus(); }
});
$('x1').oninput = $('x2').oninput = () => { if (valido) movimientos(); };
$('validacion').ontoggle = () => { if ($('validacion').open && !$('contraste').innerHTML) contraste(); };
$('detalle').ontoggle = () => { if (valido && $('detalle').open) valores(); };
function descargar(nombre, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], {type: tipo})); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
$('csv').onclick = () => {
  const n = (v, d) => v.toFixed(d).replace('.', ','), limpio = s => /^[=+\-@\t]/.test(s) ? "'" + s : s, q = s => '"' + limpio(s).replace(/"/g, '""') + '"', filas = [['Cálculo de pantallas. Valores característicos por metro de pantalla'].map(q), [], ['Fase', 'Apoyo', 'Carga horizontal (kN/m)', 'Axil de cada unidad (kN)'].map(q)];
  for (const f of R.fases) for (const a in f.apoyos) filas.push([q(f.nombre), q(a), n(f.apoyos[a], 2), n(f.axiles[a], 2)]);
  filas.push([], ['Fase', 'Pasivo movilizado (%)', 'Coeficiente, rotura del fondo', 'Coeficiente, sifonamiento'].map(q));
  for (const f of R.fases) filas.push([q(f.nombre), n(100 * f.pasivo_movilizado, 1), ...COEF.map(([k]) => f[k] === null ? '' : n(f[k], 3))]);
  filas.push([], ['Fase', 'z (m)', 'u (mm)', 'V encima (kN/m)', 'V debajo (kN/m)', 'M (kNm/m)'].map(q));
  for (const f of R.fases) R.z.forEach((z, i) => filas.push([q(f.nombre), n(z, 3), n(1000 * f.u[i], 4), n(f.V[i], 3), n(f.V_inf[i], 3), n(f.M[i], 3)]));
  descargar('pantalla.csv', '\ufeff"App académica en desarrollo. No debe usarse en cálculos profesionales"\r\n' + filas.map(f => f.join(';')).join('\r\n'), 'text/csv;charset=utf-8');
};

let previo = null; try { previo = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* datos guardados ilegibles */ }
if (previo?.D) cargar(previo.D, previo.ejemplo in EJEMPLOS ? previo.ejemplo : ''); else cargar(EJEMPLOS['Anclaje y puntal'], 'Anclaje y puntal');
})();
