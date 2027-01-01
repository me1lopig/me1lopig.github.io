/* Interfaz de Estabilidad de taludes. Los cálculos están en motor.js */
(() => {
'use strict';
const $ = id => document.getElementById(id), P = window.TALUDES, CLAVE = 'taludes-datos-1', NOM = P.METODOS, MET = Object.keys(NOM);
const CORTO = {fellenius: 'Fellenius', bishop: 'Bishop', janbu: 'Janbu', spencer: 'Spencer', mp: 'Morgenstern-Price'};
const CUMPLE = {fellenius: 'Momentos, sin fuerzas entre rebanadas', bishop: 'Momentos', janbu: 'Fuerzas, con f₀', spencer: 'Fuerzas y momentos', mp: 'Fuerzas y momentos'};
const fmt = (x, n = 1) => { if (x === Infinity) return '∞'; if (!Number.isFinite(x)) return '—'; const s = x.toFixed(n); return (+s === 0 ? s.replace('-', '') : s).replace('.', ',').replace('-', '−'); };
const corto = x => fmt(x, x % 1 ? (Math.abs(x * 10 - Math.round(x * 10)) > 1e-6 ? 2 : 1) : 0), coef = x => Number.isFinite(x) ? x > 99 ? '> 99' : fmt(Math.floor(x * 100 + 1e-7) / 100, 2) : '—';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), miles = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

/* ---------- Datos ---------- */
const CAPA = {nombre: 'Suelo', gamma: 20, gamma_sat: 21, drenada: true, c: 10, phi: 28, agua: 'freatico', ru: .2, techo: null};
const BASE = {terreno: [[0, 10], [20, 10], [40, 20], [65, 20]], capas: [CAPA], hay_agua: false, agua: [[0, 10], [65, 12]], sobrecargas: [], kh: 0, kv: 0, grieta: 0, agua_grieta: 0, desde: null, hasta: null, fondo: null, espesor: null, rebanadas: 30, exigido: 1.5};
const EJEMPLOS = {
  'Desmonte': {terreno: [[0, 10], [20, 10], [42, 21], [70, 21]], capas: [{nombre: 'Arcilla arenosa', gamma: 19.5, gamma_sat: 20.5, c: 14, phi: 26}, {nombre: 'Arcilla margosa', gamma: 20.5, gamma_sat: 21.5, c: 35, phi: 28, techo: [[0, 5], [70, 8]]}], hay_agua: true, agua: [[0, 10], [20, 10], [42, 15.5], [70, 17]], fondo: 0},
  'Terraplén': {terreno: [[0, 10], [25, 10], [40, 18], [60, 18]], capas: [{nombre: 'Terraplén', gamma: 20, gamma_sat: 21, c: 5, phi: 34}, {nombre: 'Arcilla blanda', gamma: 17, gamma_sat: 17, c: 38, phi: 0, drenada: false, techo: [[0, 10], [60, 10]]}, {nombre: 'Grava', gamma: 20, gamma_sat: 22, c: 0, phi: 38, techo: [[0, 4], [60, 4]]}], hay_agua: true, agua: [[0, 9], [60, 9]], sobrecargas: [{x1: 42, x2: 52, q: 10}], fondo: 0, exigido: 1.3},
  'Embalse y sismo': {terreno: [[0, 10], [25, 10], [61, 28], [85, 28]], capas: [{nombre: 'Ladera', gamma: 19, gamma_sat: 20.5, c: 12, phi: 29}, {nombre: 'Roca alterada', gamma: 22, gamma_sat: 23, c: 80, phi: 35, techo: [[0, 4], [85, 12]]}], hay_agua: true, agua: [[0, 16], [37, 16], [61, 20], [85, 21]], kh: .08, kv: .04, fondo: 0, exigido: 1.1}
};
/* Casos publicados: título, fuente, datos, círculo dado o null si se busca el crítico, y [método, valor publicado] */
const seco = (gamma, c, phi, x) => ({nombre: 'Suelo', gamma, gamma_sat: gamma, c, phi, agua: 'no', ...x}), FK = [[0, 18.288], [18.288, 18.288], [42.672, 6.096], [54.864, 6.096]], ACADS = [[0, 25], [30, 25], [50, 35], [90, 35]], FKC = [36.576, 27.432, 24.384];
const TRES = [seco(19.5, 0, 38, {nombre: 'Suelo 1'}), seco(19.5, 5.3, 23, {nombre: 'Suelo 2', techo: [[0, 25], [30, 25], [50, 29], [54, 31], [90, 31]]}), seco(19.5, 7.2, 20, {nombre: 'Suelo 3', techo: [[0, 25], [30, 25], [40, 27], [52, 24], [90, 24]]})];
const CASOS = [
  ['Talud seco, círculo dado', 'Fredlund y Krahn (1977)', {terreno: FK, capas: [seco(18.85, 28.73, 20)], fondo: 0}, FKC, [['fellenius', 1.928], ['bishop', 2.080], ['spencer', 2.073], ['mp', 2.076]]],
  ['Con rᵤ = 0,25, círculo dado', 'Fredlund y Krahn (1977)', {terreno: FK, capas: [seco(18.85, 28.73, 20, {agua: 'ru', ru: .25})], fondo: 0}, FKC, [['fellenius', 1.607], ['bishop', 1.766], ['spencer', 1.761], ['mp', 1.764]]],
  ['Con nivel freático, círculo dado', 'Fredlund y Krahn (1977)', {terreno: FK, capas: [seco(18.85, 28.73, 20, {agua: 'freatico'})], hay_agua: true, agua: [[0, 12.192], [42.672, 6.096], [54.864, 6.096]], fondo: 0}, FKC, [['fellenius', 1.693], ['bishop', 1.834], ['spencer', 1.830], ['mp', 1.832]]],
  ['ACADS 1(a), homogéneo', 'Giam y Donald (1989)', {terreno: ACADS, capas: [seco(20, 3, 19.6)], fondo: 20, espesor: .2}, null, [['bishop', 1.00], ['spencer', 1.00]]],
  ['ACADS 1(c), tres capas', 'Giam y Donald (1989)', {terreno: ACADS, capas: TRES, fondo: 20, espesor: .2}, null, [['bishop', 1.39], ['spencer', 1.39]]],
  ['ACADS 1(d), tres capas y sismo', 'Giam y Donald (1989)', {terreno: ACADS, capas: TRES, kh: .15, fondo: 20, espesor: .2, exigido: 1.1}, null, [['bishop', 1.00], ['spencer', 1.00]]],
  ['Talud de arcilla', 'Arai y Tagyo (1985)', {terreno: [[-30, 15], [18, 15], [48, 35], [100, 35]], capas: [seco(18.82, 41.65, 15)], fondo: 0}, null, [['bishop', 1.451]]],
  ['Talud homogéneo', 'Yamagami y Ueta (1988)', {terreno: [[0, 5], [5, 5], [15, 10], [25, 10]], capas: [seco(17.64, 9.8, 10)], fondo: 0}, null, [['fellenius', 1.282], ['bishop', 1.348]]]
];
/* Completa y limpia unos datos: solo pasan las claves conocidas, con su tipo. Sirve también para archivos abiertos */
const numero = v => typeof v === 'number' && Number.isFinite(v), puntos = (v, b) => { const p = (Array.isArray(v) ? v : []).filter(p => Array.isArray(p) && p.length === 2 && p.every(numero)).slice(0, 40).map(p => [...p]); return p.length > 1 ? p : b && b.map(p => [...p]); };
function limpiar(d, base) {
  const o = {};
  for (const k in base) { const v = d?.[k], b = base[k]; if (Array.isArray(b) || k === 'techo') continue; o[k] = typeof b === 'string' ? typeof v === 'string' ? v.slice(0, 40) : b : typeof b === 'boolean' ? typeof v === 'boolean' ? v : b : numero(v) || v === null && b === null ? v : b; }
  return o;
}
function normal(d) {
  const o = limpiar(d, BASE); o.terreno = puntos(d.terreno, BASE.terreno); const [a, b] = [o.terreno[0], o.terreno.at(-1)]; o.agua = puntos(d.agua, [[a[0], a[1]], [b[0], a[1]]]);
  o.capas = (Array.isArray(d.capas) && d.capas.length ? d.capas : [{}]).slice(0, 12).map((x, i) => ({...limpiar(x, CAPA), techo: i ? puntos(x?.techo, [[a[0], a[1] - 2 * i], [b[0], a[1] - 2 * i]]) : null}));
  for (const c of o.capas) if (!['freatico', 'ru', 'no'].includes(c.agua)) c.agua = 'freatico';
  o.sobrecargas = (Array.isArray(d.sobrecargas) ? d.sobrecargas : []).slice(0, 10).map(x => limpiar(x, {x1: a[0], x2: b[0], q: 10})); return o;
}
const entrada = d => ({terreno: d.terreno, capas: d.capas.map(c => ({nombre: c.nombre, gamma: c.gamma, gamma_sat: c.gamma_sat, c: c.c, phi: c.phi, drenada: c.drenada, ru: c.agua === 'ru' ? c.ru : null, poros: c.agua !== 'no', techo: c.techo ?? undefined})), agua: d.hay_agua ? d.agua : null, sobrecargas: d.sobrecargas,
  kh: d.kh, kv: d.kv, grieta: d.grieta, agua_grieta: d.agua_grieta, zona: [d.desde, d.hasta], fondo: d.fondo ?? undefined, espesor_min: d.espesor ?? undefined, rebanadas: d.rebanadas});
/* M: modelo · RES: resultado de la búsqueda por método · propio: círculo elegido a mano, o null para ver el crítico */
let D, M = null, RES = {}, MAPA = null, sel = 'bishop', propio = null, reb = null, relevo = null, valido = false, espera = 0, tanda = 0, ejemplo = '', facil = {H: 10, grados: 30};

/* ---------- Formulario ---------- */
const leer = p => p.split('.').reduce((o, k) => o[k], D);
function escribir(p, v) { const k = p.split('.'), u = k.pop(); k.reduce((o, x) => o[x], D)[u] = v; }
const cifra = v => v === null ? '' : +v.toFixed(4);
const num = (t, p, min, max, {opt = false, ph = ''} = {}) => '<label><span>' + t + '</span><input type="number" step="any" min="' + min + '" max="' + max + '" data-p="' + p + '"' + (opt ? ' data-opt placeholder="' + ph + '"' : '') + ' value="' + cifra(leer(p)) + '"></label>';
const txt = (t, p) => '<label><span>' + t + '</span><input type="text" maxlength="40" data-p="' + p + '" value="' + esc(leer(p)) + '"></label>';
const si = (t, p) => '<label class="si"><input type="checkbox" data-p="' + p + '" data-rehacer' + (leer(p) ? ' checked' : '') + '><span>' + t + '</span></label>';
const sele = (t, p, op) => '<label><span>' + t + '</span><select data-p="' + p + '" data-rehacer>' + op.map(([v, n]) => '<option value="' + v + '"' + (leer(p) === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>';
const dos = (...x) => '<div class="two">' + x.join('') + '</div>', tres = (...x) => '<div class="tres">' + x.join('') + '</div>';
const ficha = (id, t, s, c) => '<details class="ficha" data-id="' + id + '"><summary>' + t + '<small>' + s + '</small></summary>' + c + '</details>';
const celda = (p, min, max, nombre) => '<input type="number" step="any" min="' + min + '" max="' + max + '" data-p="' + p + '" aria-label="' + esc(nombre) + '" value="' + cifra(leer(p)) + '">';
const listaPuntos = (p, nombre) => '<div class="puntos"><span>x (m)</span><span>y (m)</span><span></span>' + leer(p).map((_, i, v) => celda(p + '.' + i + '.0', -5000, 5000, nombre + ', punto ' + (i + 1) + ', x') + celda(p + '.' + i + '.1', -5000, 5000, nombre + ', punto ' + (i + 1) + ', y') + (v.length > 2 ? '<button type="button" data-borra="' + p + '.' + i + '" aria-label="Quitar el punto ' + (i + 1) + ' de ' + esc(nombre) + '">×</button>' : '<span></span>')).join('') + '</div><button type="button" data-punto="' + p + '">Añadir punto</button>';
const resumenCapa = e => 'γ ' + corto(e.gamma) + (e.drenada ? ' · c′ ' + corto(e.c) + ' · φ′ ' + corto(e.phi) + '°' + (e.agua === 'ru' ? ' · rᵤ ' + corto(e.ru) : '') : ' · sᵤ ' + corto(e.c) + ' kPa');
const resumenSismo = () => D.kh || D.kv ? 'k<sub>h</sub> ' + corto(D.kh) + ' · k<sub>v</sub> ' + corto(D.kv) : 'Sin sismo', resumenGrieta = () => D.grieta ? corto(D.grieta) + ' m' + (D.agua_grieta ? ', con ' + corto(D.agua_grieta) + ' m de agua' : ', seca') : 'Sin grieta';
const resumenBusca = () => (D.desde === null && D.hasta === null ? 'Todo el perfil' : 'De ' + (D.desde === null ? 'el inicio' : corto(D.desde)) + ' a ' + (D.hasta === null ? 'el final' : corto(D.hasta))) + (D.fondo === null ? '' : ' · base a la cota ' + corto(D.fondo)), resumenCarga = () => D.sobrecargas.length ? D.sobrecargas.map(q => corto(q.q) + ' kPa').join(' · ') : 'Sin sobrecarga';

function fichaCapa(e, i) {
  const p = 'capas.' + i + '.';
  return ficha('e' + i, esc(e.nombre), resumenCapa(e), txt('Nombre', p + 'nombre') + dos(num('γ (kN/m³)', p + 'gamma', 5, 30), num('γ saturado (kN/m³)', p + 'gamma_sat', 5, 30)) +
    '<label><span>Resistencia</span><select data-p="' + p + 'drenada" data-rehacer data-bool><option value="1"' + (e.drenada ? ' selected' : '') + '>Con drenaje: c′ y φ′</option><option value="0"' + (e.drenada ? '' : ' selected') + '>Sin drenaje: sᵤ</option></select></label>' +
    (e.drenada ? dos(num('c′ (kPa)', p + 'c', 0, 5000), num('φ′ (°)', p + 'phi', 0, 59)) + sele('Presión de agua', p + 'agua', [['freatico', 'La del nivel freático'], ['ru', 'Con el coeficiente rᵤ'], ['no', 'Sin presión de agua']]) + (e.agua === 'ru' ? num('rᵤ', p + 'ru', 0, .99) : '') : num('s<sub>u</sub> (kPa)', p + 'c', .1, 5000)) +
    (i ? '<h3>Techo de la capa</h3>' + listaPuntos(p + 'techo', 'Techo de ' + e.nombre) + '<button type="button" class="quitar" data-quitar="' + i + '">Quitar capa</button>' : '<p class="sub">Su techo es el terreno.</p>'));
}
function formulario(abrir) {
  const abiertas = new Set([...document.querySelectorAll('#form details[open]')].map(d => d.dataset.id)); if (abrir) abiertas.add(abrir);
  $('form').innerHTML =
    '<section><h2>Perfil del terreno</h2>' + ficha('g', 'Dibujar un talud sencillo', 'Con su altura y su ángulo', dos('<label><span>Altura (m)</span><input type="number" id="gH" step="any" min=".5" max="500" value="' + facil.H + '"></label>', '<label><span>Ángulo (°)</span><input type="number" id="gA" step="any" min="5" max="90" value="' + facil.grados + '"></label>') + '<p class="sub">Cambia el perfil: deja la primera capa y quita las demás, el agua y las sobrecargas.</p><button type="button" id="crear">Dibujar</button>') +
    ficha('p', 'Puntos del terreno', D.terreno.length + ' puntos', listaPuntos('terreno', 'Terreno') + '<p class="sub">De izquierda a derecha; se ordenan solos. Para un corte vertical, separa las x 1 cm.</p>') + '</section>' +
    '<section><h2>Capas</h2><p class="sub">Cada capa llega desde su techo hasta el techo que tenga debajo.</p>' + D.capas.map(fichaCapa).join('') + '<button type="button" data-mas>Añadir capa</button></section>' +
    '<section><h2>Agua</h2>' + si('Hay nivel freático', 'hay_agua') + (D.hay_agua ? ficha('w', 'Puntos del nivel freático', D.agua.length + ' puntos', listaPuntos('agua', 'Nivel freático') + '<p class="sub">Por encima del terreno se cuenta como agua libre: un río, un embalse.</p>') : '') + '</section>' +
    '<section><h2>Cargas</h2>' + ficha('q', 'Sobrecargas', resumenCarga(), (D.sobrecargas.length ? '<div class="puntos" style="--n:3"><span>Desde x (m)</span><span>Hasta x (m)</span><span>kPa</span><span></span>' + D.sobrecargas.map((_, i) => celda('sobrecargas.' + i + '.x1', -5000, 5000, 'Sobrecarga ' + (i + 1) + ', desde') + celda('sobrecargas.' + i + '.x2', -5000, 5000, 'Sobrecarga ' + (i + 1) + ', hasta') + celda('sobrecargas.' + i + '.q', 0, 5000, 'Sobrecarga ' + (i + 1) + ', valor') + '<button type="button" data-borra="sobrecargas.' + i + '" aria-label="Quitar la sobrecarga ' + (i + 1) + '">×</button>').join('') + '</div>' : '') + '<button type="button" data-carga>Añadir sobrecarga</button><p class="sub">Vertical, por metro cuadrado en planta.</p>') +
    ficha('s', 'Sismo', resumenSismo(), dos(num('k<sub>h</sub>, horizontal', 'kh', 0, .99), num('k<sub>v</sub>, vertical', 'kv', 0, .99)) + '<p class="sub">Aceleración de cálculo entre g, ya con la reducción que admita tu norma.</p>') +
    ficha('t', 'Grieta de tracción', resumenGrieta(), dos(num('Profundidad (m)', 'grieta', 0, 100), num('Altura de agua en ella (m)', 'agua_grieta', 0, 100)) + '<p class="sub">El círculo acaba en el fondo de la grieta, en la coronación.</p>') + '</section>' +
    '<section><h2>Coeficiente exigido</h2>' + num('Mínimo', 'exigido', 1, 5) + '<div class="rapidos">' + [[1.5, 'Permanente'], [1.3, 'Característica'], [1.1, 'Accidental']].map(([v, t]) => '<button type="button" data-exige="' + v + '">' + fmt(v, 2) + '<br>' + t + '</button>').join('') + '</div><p class="sub">Valores de referencia de la Guía de cimentaciones en obras de carretera, retirada. Usa el de la norma de tu proyecto.</p></section>' +
    '<section><h2>Cálculo</h2>' + ficha('b', 'Búsqueda y rebanadas', resumenBusca(), dos(num('Buscar desde x (m)', 'desde', -5000, 5000, {opt: true, ph: 'todo'}), num('Hasta x (m)', 'hasta', -5000, 5000, {opt: true, ph: 'todo'})) + dos(num('Cota de la base (m)', 'fondo', -5000, 5000, {opt: true, ph: 'automática'}), num('Espesor mínimo (m)', 'espesor', .001, 500, {opt: true, ph: '5 % de la altura'})) + num('Número de rebanadas', 'rebanadas', 5, 200) + '<p class="sub">Ningún círculo baja de la cota de la base. Los que tienen menos del espesor mínimo no se cuentan, para dejar fuera las roturas de la piel del talud.</p>') + '</section>' +
    '<section class="no-imprimir"><h2>Archivo</h2><button type="button" id="guardar">Guardar datos</button><button type="button" id="abrir">Abrir datos</button><input id="archivo" type="file" accept=".json,application/json" hidden></section>';
  for (const d of document.querySelectorAll('#form details')) d.open = abiertas.has(d.dataset.id);
}
function titulos() {     // actualiza los resúmenes sin rehacer el formulario, para no perder el cursor
  const pon = (id, s, t) => { const d = document.querySelector('[data-id="' + id + '"] summary'); if (!d) return; if (t !== undefined) d.firstChild.textContent = t; d.querySelector('small').innerHTML = s; };
  D.capas.forEach((e, i) => pon('e' + i, resumenCapa(e), e.nombre)); pon('q', resumenCarga()); pon('s', resumenSismo()); pon('t', resumenGrieta()); pon('b', resumenBusca());
}

/* ---------- Cálculo ---------- */
const intenta = f => { try { return [f(), null]; } catch (e) { return [null, e.message]; } };
const circulo = () => propio ?? RES[sel]?.circulo ?? null;
/* El método elegido se calcula al momento; los demás y el mapa, después, sin parar la página */
function calcular() {
  const mal = document.querySelector('#form [data-p]:invalid, #form input[type=number][data-p]:not([data-opt]):placeholder-shown, #form input[aria-invalid=true]'), t = ++tanda; clearTimeout(espera);
  $('warn').textContent = ''; let r = null, m = null;
  if (mal) $('warn').textContent = 'Revisa «' + (mal.getAttribute('aria-label') ?? mal.closest('label').querySelector('span').textContent) + '»: ' + (mal.value === '' && !mal.validity.badInput ? 'falta el valor.' : mal.type === 'text' ? 'no es válido.' : 'debe ser un número entre ' + corto(+mal.min) + ' y ' + corto(+mal.max) + '.');
  else { let [x, e] = intenta(() => { m = P.crearModelo(entrada(D)); return P.buscar(m, sel); }); relevo = null;
    if (e && m && sel !== 'bishop') { const [y] = intenta(() => P.buscar(m, 'bishop')); if (y) { relevo = NOM[sel]; sel = 'bishop'; x = y; e = null; } }      // ese método no cierra en ningún círculo
    r = x; if (e) $('warn').textContent = e + '.'; }
  valido = !!r; document.body.classList.toggle('sin-datos', !valido); if (!valido) return;
  M = m; RES = {[sel]: r}; MAPA = null; if (sel === 'spencer' || sel === 'mp') { const [y] = intenta(() => P.buscar(M, 'bishop')); if (y) RES.bishop = y; dudas(); } reb = null; if (propio && P.evalua(M, propio, sel).F === null) propio = null; pintar();
  try { localStorage.setItem(CLAVE, JSON.stringify({ejemplo, D, sel})); } catch (e) { /* sin almacenamiento: no pasa nada */ }
  const cola = [mapa, ...MET.filter(k => !RES[k]).map(k => () => { const [x, e] = intenta(() => P.buscar(M, k)); RES[k] = x ?? {F: null, motivo: e}; dudas(); }), cruzar];
  const sigue = () => { if (t !== tanda) return; const f = cola.shift(); if (!f) return; f(); pintar(); setTimeout(sigue, 0); }; setTimeout(sigue, 30);
}
/* Spencer y Morgenstern-Price pueden no cerrar donde Bishop da el mínimo. Su mínimo, entonces, no vale como resultado */
function dudas() { const b = RES.bishop; if (b?.F) for (const k of ['spencer', 'mp']) if (RES[k]?.F) RES[k].dudoso = RES[k].F > 1.02 * b.F && P.evalua(M, b.circulo, k).F === null; }
function mapa() {
  const [xc, yc, R] = RES[sel].circulo, a = Math.max(.9 * M.H, .45 * R), alto = M.ys[1] + .02 * M.H, y0 = Math.max(alto, yc - .7 * a), nx = 22, ny = 16;
  MAPA = {metodo: sel, dx: 2 * a / nx, dy: (yc + a - y0) / ny, ...P.mapa(M, sel, [xc - a, xc + a], [y0, yc + a], nx, ny, 16)};
}
/* Si un método encuentra un círculo mejor también para otro, se le da como punto de partida */
function cruzar() {
  const C = MET.map(k => RES[k].circulo).filter(Boolean);
  for (const k of MET) { const mejor = C.filter(c => c !== RES[k].circulo).map(c => [P.evalua(M, c, k).F ?? Infinity, c]).sort((a, b) => a[0] - b[0])[0]; if (mejor && mejor[0] < (RES[k].F ?? Infinity) * .999) { const [x] = intenta(() => P.buscar(M, k, {semillas: [mejor[1]]})); if (x) { RES[k] = x; if (k === sel) mapa(); } } }
  dudas();
}
const pronto = () => { clearTimeout(espera); espera = setTimeout(calcular, 220); };

/* ---------- Dibujo ---------- */
const TIERRAS = ['#ecdcc3', '#d9bf98', '#d6d0c4', '#c7ad86', '#e6d6ae', '#c5b9a8'], TONOS = ['#0b3442', '#2b6272', '#5d8f9c', '#91b6bf', '#bed4d9', '#e2ecee'], CORTES = [.03, .08, .15, .3, .6, Infinity];
const paso = (r, n = 5) => { const p = 10 ** Math.floor(Math.log10(r / n)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => r / s <= n + 1e-9); };
const pts = v => v.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
const linea = (v, c, w = 2.4, x = '') => '<polyline points="' + pts(v) + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" ' + x + '/>';
const area = (v, c, x = '') => '<polygon points="' + pts(v) + '" fill="' + c + '" ' + x + '/>';
const texto = (x, y, s, a = 'start', cl = '') => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + a + '" class="' + cl + '">' + s + '</text>';
const trozo = (L, a, b) => { const v = L.filter(p => p[0] > a && p[0] < b), A = P.altura(L, a), B = P.altura(L, b); return [...(A === null ? [] : [[a, A]]), ...v, ...(B === null ? [] : [[b, B]])]; };
let vista = null;
function seccion(x) {
  const r = x.rebanadas, [xc, yc, R] = r.circulo, W = Math.max(280, Math.round($('seccion').parentNode.clientWidth)), verMapa = $('verMapa').checked && MAPA?.metodo === sel, marg = (W < 500 ? .45 : 1.1) * M.H;
  let xa = Math.max(M.xs[0], r.a - marg), xb = Math.min(M.xs[1], r.b + marg); const arco = v => yc - Math.sqrt(Math.max(0, R * R - (v - xc) ** 2)), hondo = Math.min(...r.map(s => s.yb));
  let alto = M.ys[1] + .12 * M.H; if (M.agua) alto = Math.max(alto, ...trozo(M.agua, xa, xb).map(p => p[1] + .03 * M.H)); if (yc < alto + 2.5 * M.H || propio) alto = Math.max(alto, yc + .06 * M.H);
  if (verMapa) { const c = MAPA.z.filter(p => p.F); if (c.length) { alto = Math.max(alto, ...c.map(p => p.y + MAPA.dy)); xa = Math.min(xa, ...c.map(p => p.x - MAPA.dx)); xb = Math.max(xb, ...c.map(p => p.x + MAPA.dx)); } }
  const bajo = Math.max(M.fondo, Math.min(hondo, M.ys[0]) - .25 * M.H) - .02 * M.H, izq = 34, pie = 24, k = Math.min((W - izq - 4) / (xb - xa), 620 / (alto - bajo)), H = Math.round(k * (alto - bajo)) + pie, ox = izq + (W - izq - 4 - k * (xb - xa)) / 2;
  const X = v => ox + k * (v - xa), Y = v => k * (alto - v), T = v => v.map(p => [X(p[0]), Y(p[1])]), ta = Math.max(xa, M.xs[0]), tb = Math.min(xb, M.xs[1]), suelo = trozo(M.terreno, ta, tb), y0 = Y(bajo); vista = {X, W, izq};
  let s = '<defs><clipPath id="ct"><polygon points="' + pts(T([[ta, bajo], ...suelo, [tb, bajo]])) + '"/></clipPath><marker id="fq" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4 0 8z" fill="var(--terreno)"/></marker></defs>';
  if (verMapa) { const Fm = RES[sel].F; for (const [i, p] of MAPA.z.entries()) if (p.F) s += '<rect data-centro="' + i + '" x="' + (X(p.x - MAPA.dx / 2) - .3).toFixed(1) + '" y="' + (Y(p.y + MAPA.dy / 2) - .3).toFixed(1) + '" width="' + (k * MAPA.dx + .6).toFixed(1) + '" height="' + (k * MAPA.dy + .6).toFixed(1) + '" fill="' + TONOS[CORTES.findIndex(c => p.F / Fm - 1 <= c)] + '"/>'; }
  if (M.agua) { const w = trozo(M.agua, ta, tb); if (w.length > 1) s += area(T([[w[0][0], bajo], ...w, [w.at(-1)[0], bajo]]), 'var(--agua)'); }
  // Capas, de arriba abajo: cada una tapa a la anterior desde su techo
  s += '<g clip-path="url(#ct)"><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="' + TIERRAS[0] + '"/>'; const franjas = 160;
  if (M.capas.length > 1) { let ini = ta, ant = null; const pinta = (a, b, col) => { const n = Math.max(1, Math.ceil((b - a) / (tb - ta) * 40)); for (let q = 1; q < col.length; q++) { const c = col[q], v = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; v.push([t, Math.min(P.altura(c.linea, Math.min(Math.max(t, c.linea[0][0]), c.linea.at(-1)[0])), P.altura(M.terreno, t))]); } s += area(T([[a - .6 / k, bajo], [a - .6 / k, v[0][1]], ...v, [b, bajo]]), TIERRAS[M.capas.indexOf(c) % TIERRAS.length]); } };
    const cortes = [...new Set([ta, tb, ...M.quiebros.filter(q => q > ta && q < tb)])].sort((a, b) => a - b); for (let i = 0; i + 1 < cortes.length; i++) { const col = P.columna(M, (cortes[i] + cortes[i + 1]) / 2).map(c => c[0]); pinta(cortes[i], cortes[i + 1], col); } }
  if (M.agua) { const w = trozo(M.agua, ta, tb); if (w.length > 1) s += area(T([[w[0][0], bajo], ...w, [w.at(-1)[0], bajo]]), 'var(--celda)', 'opacity=".13"') + linea(T(w), 'var(--celda)', 1.6, 'stroke-dasharray="7 4"'); }
  s += '</g>'; if (M.agua) { const w = trozo(M.agua, ta, tb); if (w.length > 1) { s += linea(T(w), 'var(--celda)', 1.4, 'opacity=".7"'); const p = w[0]; s += '<path d="M' + (X(p[0]) + 14) + ' ' + (Y(p[1]) - 1) + 'l-6 -9h12z" fill="var(--celda)"/>'; } }
  // Rebanadas y superficie
  r.forEach((q, i) => { s += '<polygon data-reb="' + i + '"' + (i === reb ? ' class="on"' : '') + ' points="' + pts(T([[q.x1, q.y1], [q.x1, P.altura(M.terreno, q.x1)], [q.x2, P.altura(M.terreno, q.x2)], [q.x2, q.y2]])) + '"/>'; });
  const L = []; for (let i = 0; i <= 80; i++) { const v = r.a + (r.b - r.a) * i / 80; L.push([v, arco(v)]); } if (r.grieta) r.izquierda ? L.push([r.b, P.altura(M.terreno, r.b)]) : L.unshift([r.a, P.altura(M.terreno, r.a)]);
  s += linea(T(suelo), 'var(--tinta)', 1.8) + '<path d="M' + X(ta) + ' ' + y0 + 'H' + X(tb) + '" stroke="var(--gris)" stroke-dasharray="3 4"/>';
  s += linea(T(L), '#fff', 6, 'opacity=".7"') + linea(T(L), 'var(--accion)', 3.2);
  for (const q of M.cargas) if (q.x2 > ta && q.x1 < tb) { const a = Math.max(ta, q.x1), b = Math.min(tb, q.x2), n = Math.max(1, Math.round(k * (b - a) / 22)); for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n; s += '<path d="M' + X(v) + ' ' + (Y(P.altura(M.terreno, v)) - 20) + 'v18" stroke="var(--terreno)" stroke-width="1.6" marker-end="url(#fq)"/>'; } }
  // Nombres de las capas, donde haya hueco a un lado
  { const lado = r.izquierda ? tb - 6 / k : ta + 6 / k, col = P.columna(M, lado); col.forEach(([c, t], i) => { const b = Math.max(bajo, i + 1 < col.length ? col[i + 1][1] : bajo); if (k * (t - b) > 17) s += texto(X(lado), Y(Math.min(t, (t + b) / 2 + 40 / k)) + (k * (t - b) > 90 ? 6 : 5), esc(c.nombre), r.izquierda ? 'end' : 'start', 'nom'); }); }
  if (yc < alto && xc > xa && xc < xb) { const e = L.at(-1), f = L[0], c = [X(xc), Y(yc)]; s += '<path d="M' + pts([T([f])[0], c, T([e])[0]]).split(' ').join('L') + '" fill="none" stroke="var(--accion)" stroke-dasharray="2 5" stroke-width="1.4"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="5" fill="var(--accion)" stroke="#fff" stroke-width="2"/>' + '<rect x="' + (c[0] + 9) + '" y="' + (c[1] - 10) + '" width="38" height="20" rx="3" fill="#fff"/>' + texto(c[0] + 28, c[1] + 4.5, coef(x.F), 'middle', 'val'); }
  // Escalas
  const sy = paso(alto - bajo, 6), sx = paso(xb - xa, W < 500 ? 4 : 8); let ej = '<path d="M' + (izq - 4) + ' 0V' + y0 + '" stroke="var(--linea)"/>';
  for (let v = Math.ceil(bajo / sy) * sy; v <= alto; v += sy) if (Y(v) > 8) ej += '<path d="M' + (izq - 8) + ' ' + Y(v) + 'h4" stroke="var(--gris)"/>' + texto(izq - 11, Y(v) + 4.5, corto(+v.toFixed(3)), 'end'); for (let v = Math.ceil(xa / sx) * sx; v <= xb; v += sx) if (X(v) < W - 12) ej += '<path d="M' + X(v) + ' ' + y0 + 'v4" stroke="var(--gris)"/>' + texto(X(v), y0 + 18, corto(+v.toFixed(3)), 'middle');
  $('seccion').setAttribute('viewBox', '0 0 ' + W + ' ' + H); $('seccion').innerHTML = s + ej;
  const Fm = RES[sel].F, hasta = CORTES.map(c => Fm * (1 + c));
  $('leyenda').innerHTML = '<span><i class="l" style="border-color:var(--accion)"></i>' + (propio ? 'Círculo elegido' : 'Círculo crítico') + '</span>' + (M.agua ? '<span><i style="background:var(--agua)"></i>Agua</span>' : '') + (verMapa ? '<span>Coeficiente según el centro:</span>' + TONOS.map((t, i) => '<span><i style="background:' + t + '"></i>' + (i < 5 ? 'hasta ' + fmt(hasta[i], 2) : 'más') + '</span>').join('') : '');
}
function tensiones(x) {
  const r = x.rebanadas, {X, W, izq} = vista, orden = [...r.keys()].sort((a, b) => r[a].x - r[b].x), sg = orden.map(i => [r[i].x1, r[i].x2, x.N[i] / r[i].l, r[i].u]), H = 150, y1 = 128;
  let a = Math.min(0, ...sg.map(v => v[2])), b = Math.max(1, ...sg.flatMap(v => [v[2], v[3]])) * 1.06; if (a < 0) a *= 1.1; const Y = v => y1 - (y1 - 6) * (v - a) / (b - a), p = paso(b - a, 4); let s = '';
  for (let v = Math.ceil(a / p) * p; v <= b; v += p) s += '<path d="M' + izq + ' ' + Y(v) + 'H' + W + '" stroke="var(--rejilla)"/>' + texto(izq - 6, Y(v) + 4.5, corto(+v.toFixed(3)), 'end');
  const esc2 = j => sg.flatMap(v => [[X(v[0]), Y(v[j])], [X(v[1]), Y(v[j])]]); s += '<path d="M' + izq + ' ' + Y(0) + 'H' + W + '" stroke="var(--gris)"/>' + area([[X(r.a), Y(0)], ...esc2(2), [X(r.b), Y(0)]], 'var(--petroleo-2)', 'opacity=".12"') + linea(esc2(2), 'var(--petroleo)', 2) + (sg.some(v => v[3] > 0) ? linea(esc2(3), 'var(--celda)', 2) : '');
  $('base').setAttribute('viewBox', '0 0 ' + W + ' ' + H); $('base').innerHTML = s;
}

/* ---------- Resultados ---------- */
const tabla = (cols, filas) => '<table><thead><tr>' + cols.map(c => '<th scope="col">' + c + '</th>').join('') + '</tr></thead><tbody>' + filas.join('') + '</tbody></table>';
const u2 = (t, u) => t + '<small>' + u + '</small>', cir = c => '(' + fmt(c[0]) + '; ' + fmt(c[1]) + ')';
/* Capas delgadas entre otras dos y claramente más débiles que ellas, bajo la zona del talud: ahí la rotura no suele ser circular */
function debiles(r) {
  const v = new Set(), a = Math.max(M.xs[0], r.a - .5 * M.H), b = Math.min(M.xs[1], r.b + .5 * M.H);
  for (let i = 0; i <= 20; i++) {
    const x = a + (b - a) * i / 20, col = P.columna(M, x).filter((c, j, w) => c[1] > (w[j + 1]?.[1] ?? -Infinity) + 1e-6), g = P.altura(M.terreno, x);
    for (let j = 1; j + 1 < col.length; j++) { const [c, t] = col[j], z = (t + col[j + 1][1]) / 2, tau = q => q.c + q.gamma * Math.max(0, g - z) * q.tan; if (t - col[j + 1][1] < .2 * M.H && z > M.fondo && tau(c) < .7 * Math.min(tau(col[j + 1][0]), tau(col[j - 1][0]))) v.add(c.nombre); }
  }
  return [...v];
}
function avisos(x) {       // x: el resultado crítico del método elegido
  const v = [], r = x.rebanadas, f = RES.fellenius, b = RES.bishop, ref = M.ys[1] - M.ys[0];
  if (relevo) v.push(relevo + ' no encuentra un equilibrio admisible en ningún círculo, y se muestra Bishop. Suele pasar en taludes muy inclinados con cohesión: prueba con una grieta de tracción');
  if (x.soloMomentos) v.push('Con φ = 0 no hay una inclinación de las fuerzas entre rebanadas que cierre el equilibrio. El coeficiente es el del equilibrio de momentos, el mismo que en Fellenius y Bishop. Otros programas descartan este círculo y pueden dar un valor mayor');
  if (x.dudoso) v.push('En el círculo crítico de Bishop, que da ' + coef(b.F) + ', este método no encuentra un equilibrio admisible, y el mínimo que da es el de otro círculo, con un coeficiente más alto. Suele pasar en taludes muy inclinados con cohesión: prueba con una grieta de tracción');
  if (!M.grieta && (x.traccion > .08 || x.soloMomentos || x.N.filter(n => n < 0).length > .07 * r.length && r.at(-1).capa.c > 0)) { const c = r.at(-1).capa, t = P.columna(M, r.at(-1).x)[0][0], z = 2 * t.c / t.gamma * Math.tan(Math.PI / 4 + Math.atan(t.tan) / 2); if (z > 0) v.push('Hay tracciones cerca de la coronación, que el suelo no suele resistir. Prueba con una grieta de hasta ' + fmt(z) + ' m, que es 2c/(γ√Kₐ) en ' + t.nombre); }
  if (r.hondo < M.fondo + .01 * ref) v.push('El círculo crítico toca la base del modelo. Si debajo no hay roca, baja la cota de la base: el coeficiente puede ser menor');
  if (r.a < M.xs[0] + .01 * ref || r.b > M.xs[1] - .01 * ref) v.push('El círculo crítico llega al borde del perfil: alarga el terreno por ese lado');
  else if (D.desde !== null && r.a < M.zona[0] + .01 * ref || D.hasta !== null && r.b > M.zona[1] - .01 * ref) v.push('El círculo crítico está en el límite de la zona de búsqueda');
  const fl = debiles(r); if (fl.length) v.push('Hay una capa delgada y más débil que las vecinas (' + fl.join(', ') + '). La rotura puede seguirla en vez de ser circular, y el coeficiente real ser menor');
  if (r.espesor < 1.1 * M.espesor) v.push('El mínimo es una rotura superficial, del espesor mínimo admitido (' + fmt(M.espesor, 2) + ' m). Súbelo si buscas roturas profundas');
  if (sel === 'fellenius' && f?.F && b?.F && f.F < .88 * b.F && r.some(q => q.u > 0)) v.push('Con presiones de agua altas, Fellenius da coeficientes demasiado bajos. Compara con los demás');
  if (M.agua && (M.agua[0][0] > M.xs[0] + 1e-6 || M.agua.at(-1)[0] < M.xs[1] - 1e-6)) v.push('El nivel freático no cubre todo el perfil. Donde falta, no se cuenta agua');
  return v;
}
function pintar() {
  const x = RES[sel], c = circulo(), y = propio ? P.evalua(M, propio, sel) : x, ok = x.F >= D.exigido, listos = MET.filter(k => RES[k]?.F && !RES[k].dudoso), todos = MET.every(k => RES[k]);
  const foco = document.activeElement?.dataset?.metodo; $('metodos').innerHTML = MET.map(k => '<button type="button" data-metodo="' + k + '" class="' + (k === sel ? 'on' : '') + '" aria-pressed="' + (k === sel) + '">' + CORTO[k] + ' <strong>' + (RES[k] ? RES[k].dudoso ? '?' : coef(RES[k].F) : '…') + '</strong></button>').join('');
  if (foco) document.querySelector('#metodos [data-metodo="' + foco + '"]')?.focus({preventScroll: true});
  const t = $('metodos'), on = t.querySelector('.on'); t.scrollLeft = on.offsetLeft - t.offsetLeft - (t.clientWidth - on.offsetWidth) / 2;
  $('veredicto').textContent = x.dudoso ? 'Sin resultado fiable con ' + CORTO[sel] : (ok ? '✓ Cumple: ' : '✗ No cumple: ') + 'coeficiente ' + coef(x.F) + ', se exige ' + fmt(D.exigido, 2); $('veredicto').className = ok && !x.dudoso ? '' : 'mal';
  const Fs = listos.map(k => RES[k].F), fuera = x.dudoso ? [] : listos.filter(k => (RES[k].F >= D.exigido) !== ok);
  $('mandan').textContent = NOM[sel] + ', el peor de ' + miles(x.validos) + ' círculos.' + (todos ? (listos.length === MET.length ? ' Entre los cinco métodos, de ' : ' Entre los métodos con resultado, de ') + coef(Math.min(...Fs)) + ' a ' + coef(Math.max(...Fs)) + '.' + (fuera.length ? ' Con ' + fuera.map(k => CORTO[k]).join(', ').replace(/, ([^,]*)$/, ' y $1') + (ok ? ' no' : ' sí') + ' cumpliría.' : '') : ' Calculando los demás métodos…');
  $('avisos').textContent = avisos(x).map(a => a + '.').join('\n'); $('critico').disabled = !propio;
  seccion(y); tensiones(y); lectura(y);
  if (!$('circulo').contains(document.activeElement)) $('circulo').innerHTML = ['Centro, x (m)', 'Centro, y (m)', 'Radio (m)'].map((n, i) => '<label><span>' + n + '</span><input type="number" step="any" data-c="' + i + '" value="' + +c[i].toFixed(2) + '"></label>').join('');
  $('tabla').innerHTML = tabla(['Método', u2('Coeficiente', 'en su círculo crítico'), u2('Centro', 'm'), u2('Radio', 'm'), u2('Coeficiente', 'en el círculo dibujado')], MET.map(k => {
    const q = RES[k], e = P.evalua(M, c, k), bien = q?.F >= D.exigido; return '<tr' + (k === sel ? ' aria-current="true"' : '') + '><td><button type="button" data-metodo="' + k + '">' + NOM[k] + '</button><small>' + CUMPLE[k] + '</small></td>' + (q ? q.F ? '<td class="fijo"><b class="' + (bien && !q.dudoso ? 'bien' : 'mal') + '">' + (q.dudoso ? '?' : bien ? '✓' : '✗') + '</b> ' + fmt(q.F, 3) + '</td><td class="fijo">' + cir(q.circulo) + '</td><td>' + fmt(q.circulo[2]) + '</td>' : '<td colspan="3">' + esc(q.motivo) + '</td>' : '<td>…</td><td></td><td></td>') + '<td>' + (e.F ? fmt(e.F, 3) : '<small>' + e.motivo + '</small>') + '</td></tr>';
  }));
  $('rebanadas').innerHTML = tabla(COLS(y).map(([t, u]) => u2(t, u)), filas(y).map((f, i) => '<tr' + (i === reb ? ' aria-current="true"' : '') + '>' + f.map((v, j) => '<td>' + (j === 1 ? esc(v) : j ? fmt(v, j === 3 ? 2 : j === 6 || j === 5 || j > 7 ? 0 : 1) : v) + '</td>').join('') + '</tr>'));
}
const COLS = x => [['Nº', ''], ['Capa', 'en la base'], ['x', 'm'], ['b', 'm'], ['α', '°'], ['W', 'kN/m'], ['u', 'kPa'], ['σ′', 'kPa'], ['N′', 'kN/m'], ['S', 'kN/m'], ...(x.E ? [['E', 'kN/m']] : [])];
const filas = x => x.rebanadas.map((r, i) => [i + 1, r.capa.nombre, r.x, r.b, r.al * 180 / Math.PI, r.W, r.u, x.N[i] / r.l, x.N[i], (r.c * r.l + x.N[i] * r.t) / x.F, ...(x.E ? [x.E[i + 1]] : [])]);
function lectura(x) {
  const r = x.rebanadas, c = r.circulo;
  if (reb !== null && r[reb]) { const q = r[reb]; $('lectura').textContent = 'Rebanada ' + (reb + 1) + ', ' + q.capa.nombre + ': α ' + fmt(q.al * 180 / Math.PI) + '°, W ' + fmt(q.W, 0) + ' kN/m, σ′ ' + fmt(x.N[reb] / q.l, 0) + ' kPa, u ' + fmt(q.u, 0) + ' kPa.'; return; }
  $('lectura').textContent = (propio ? 'Círculo elegido: ' : 'Círculo crítico: ') + 'F = ' + coef(x.F) + ', centro ' + cir(c) + ', radio ' + fmt(c[2]) + ' m, espesor máximo ' + fmt(r.espesor) + ' m.' + (x.theta !== undefined && sel === 'spencer' ? ' Fuerzas entre rebanadas a ' + fmt(x.theta) + '°.' : '');
}
function elegir(c, avisa) { const x = P.evalua(M, c, sel); if (x.F === null) { if (avisa) $('lectura').textContent = 'Ese círculo no sirve: ' + x.motivo + '.'; return; } propio = c; reb = null; pintar(); }

/* Contraste con casos publicados. Se calcula al abrir el apartado, caso a caso */
function contraste() {
  const F = []; let i = 0; const pinta = () => { $('contraste').innerHTML = tabla(['Caso', 'Método', 'Publicado', 'Esta app', 'Diferencia'], F); };
  const uno = () => {
    if (i >= CASOS.length) return; const [t, fuente, d, c, v] = CASOS[i], m = P.crearModelo({...entrada(normal(d)), rebanadas: 60});
    v.forEach(([k, pub], j) => { const x = (c ? P.evalua(m, c, k) : P.buscar(m, k)).F, dif = 100 * (x / pub - 1); F.push('<tr>' + (j ? '' : '<td rowspan="' + v.length + '"><b>' + t + '</b><small>' + fuente + '</small><button type="button" data-caso="' + i + '">Cargar este caso</button></td>') + '<td class="fijo mag">' + CORTO[k] + '</td><td class="fijo">' + fmt(pub, v.some(q => Math.abs(q[1] * 100 - Math.round(q[1] * 100)) > 1e-6) ? 3 : 2) + '</td><td class="fijo">' + fmt(x, 3) + '</td><td class="fijo">' + (dif >= .05 ? '+' : '') + fmt(dif, 1) + ' %</td></tr>'); });
    i++; pinta(); setTimeout(uno, 0);
  }; uno();
}

/* ---------- Mandos ---------- */
function cargar(d, nombre = '', c = null) {
  D = normal(d); ejemplo = nombre; propio = c; reb = null;
  $('ejemplos').innerHTML = Object.keys(EJEMPLOS).map(k => '<button type="button" data-ejemplo="' + k + '" class="' + (k === ejemplo ? 'on' : '') + '" aria-pressed="' + (k === ejemplo) + '">' + k + '</button>').join('');
  for (const x of document.querySelectorAll('#form details')) x.open = false;
  formulario(); calcular();
}
function mio() { propio = null; if (ejemplo) { ejemplo = ''; for (const b of $('ejemplos').children) { b.className = ''; b.setAttribute('aria-pressed', false); } } }
$('form').addEventListener('input', e => {
  const c = e.target, p = c.dataset.p; if (!p) return; mio();
  if (c.type === 'checkbox') escribir(p, c.checked);
  else if (c.tagName === 'SELECT') { escribir(p, 'bool' in c.dataset ? c.value === '1' : c.value); if ('bool' in c.dataset && c.value === '0') { const q = leer(p.replace(/\.drenada$/, '')); if (!(q.c > 0)) q.c = 50; } }
  else if (c.type === 'text') { const v = c.value.trim(); c.setAttribute('aria-invalid', !v); if (!v) { $('warn').textContent = 'El nombre no puede quedar vacío.'; return; } escribir(p, v); }
  else { const vacio = c.value === '', mal = c.validity.badInput || !c.validity.valid || vacio && !('opt' in c.dataset); c.setAttribute('aria-invalid', mal); if (!mal) escribir(p, vacio ? null : +c.value); }
  if ('rehacer' in c.dataset) { formulario(p === 'hay_agua' && c.checked ? 'w' : undefined); document.querySelector('[data-p="' + p + '"]').focus(); return calcular(); }
  titulos(); pronto();
});
$('form').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const s = b.dataset, rehaz = (id, foco) => { formulario(id); if (foco) document.querySelector(foco)?.focus(); calcular(); }, [a, z] = [D.terreno[0], D.terreno.at(-1)];
  if (s.punto) { const v = leer(s.punto), u = v.at(-1), w = v.at(-2), fin = s.punto !== 'terreno' && u[0] < z[0] - .01; mio(); fin ? v.push([z[0], u[1]]) : s.punto === 'terreno' ? v.push([+(u[0] + Math.max(5, .5 * (u[0] - w[0]))).toFixed(2), u[1]]) : v.splice(-1, 0, [+((u[0] + w[0]) / 2).toFixed(2), +((u[1] + w[1]) / 2).toFixed(2)]); return rehaz(undefined, '[data-p="' + s.punto + '.' + (fin || s.punto === 'terreno' ? v.length - 1 : v.length - 2) + '.0"]'); }
  if (s.borra) { const k = s.borra.split('.'), i = +k.pop(); leer(k.join('.')).splice(i, 1); mio(); return rehaz(); }
  if ('carga' in s) { const y = Math.max(a[1], z[1]), alto = D.terreno.filter(p => p[1] === y); mio(); D.sobrecargas.push({x1: alto[0]?.[0] ?? a[0], x2: alto.length > 1 ? alto.at(-1)[0] : z[0], q: 10}); return rehaz('q', '[data-p="sobrecargas.' + (D.sobrecargas.length - 1) + '.q"]'); }
  if ('mas' in s) { const v = D.capas, u = v.at(-1), y = u.techo ? Math.min(...u.techo.map(p => p[1])) : Math.min(...D.terreno.map(p => p[1])); mio(); v.push({...u, nombre: 'Capa ' + (v.length + 1), techo: [[a[0], +(y - 3).toFixed(2)], [z[0], +(y - 3).toFixed(2)]]}); return rehaz('e' + (v.length - 1), '[data-id="e' + (v.length - 1) + '"] input'); }
  if (s.quitar) { D.capas.splice(+s.quitar, 1); mio(); for (const x of document.querySelectorAll('#form details')) x.open = false; return rehaz(); }
  if (s.exige) { D.exigido = +s.exige; mio(); return rehaz(); }
  if (b.id === 'crear') {
    const h = $('gH'), g = $('gA'); if (!h.checkValidity() || !g.checkValidity() || h.value === '' || g.value === '') { $('warn').textContent = 'La altura va de 0,5 a 500 m y el ángulo, de 5 a 90°.'; return; }
    facil = {H: +h.value, grados: +g.value}; const H = facil.H, L = Math.max(.01, H / Math.tan(facil.grados * Math.PI / 180)), n = v => +v.toFixed(2), y = Math.ceil(1.5 * H); mio();
    D.terreno = [[0, y], [n(2.5 * H), y], [n(2.5 * H + L), y + H], [n(5.5 * H + L), y + H]]; D.capas = [{...D.capas[0], techo: null}]; Object.assign(D, {hay_agua: false, agua: [[0, y], [n(5.5 * H + L), y]], sobrecargas: [], desde: null, hasta: null, fondo: null, espesor: null, grieta: 0, agua_grieta: 0}); return rehaz('g', '#crear');
  }
  if (b.id === 'guardar') descargar('talud.json', JSON.stringify({aplicacion: 'taludes', version: 1, datos: D}, null, 1), 'application/json');
  if (b.id === 'abrir') $('archivo').click();
});
$('form').addEventListener('change', async e => {
  const p = e.target.dataset.p?.match(/^(terreno|agua|capas\.\d+\.techo)\.\d+\.0$/);
  if (p && e.target.getAttribute('aria-invalid') !== 'true') { const v = leer(p[1]); if (v.some((q, i) => i && q[0] < v[i - 1][0])) { v.sort((a, b) => a[0] - b[0]); formulario(); calcular(); } return; }
  if (e.target.id !== 'archivo' || !e.target.files[0]) return;
  try { const j = JSON.parse(await e.target.files[0].text()); if (j.aplicacion !== 'taludes' || !j.datos) throw 0; cargar(j.datos); } catch (x) { $('warn').textContent = 'Ese archivo no es de esta aplicación.'; e.target.value = ''; }
});
$('circulo').addEventListener('input', () => { const c = [...document.querySelectorAll('#circulo input')].map(i => i.value === '' ? NaN : +i.value); if (valido && c.every(Number.isFinite)) elegir(c, true); });
$('seccion').addEventListener('click', e => { if (!valido) return; const c = e.target.dataset; if (c.centro !== undefined) { const p = MAPA.z[+c.centro]; elegir([p.x, p.y, p.R]); } else if (c.reb !== undefined) { reb = reb === +c.reb ? null : +c.reb; pintar(); } });
$('critico').onclick = () => { propio = null; reb = null; pintar(); }; $('verMapa').onchange = () => valido && pintar();
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.metodo && valido) { const z = b.closest('#tabla') ? '#tabla' : '#metodos', k = b.dataset.metodo; if (RES[k]?.F) { sel = k; reb = null; relevo = null; const t = ++tanda, falta = MET.some(m => !RES[m]); pintar(); if (falta) calcular(); else setTimeout(() => { if (t === tanda) { mapa(); pintar(); } }, 20); try { localStorage.setItem(CLAVE, JSON.stringify({ejemplo, D, sel})); } catch (x) { /* sin almacenamiento */ } document.querySelector(z + ' [data-metodo="' + k + '"]')?.focus({preventScroll: true}); } }
  if (b.dataset.caso) { const c = CASOS[+b.dataset.caso]; if (!c[4].some(v => v[0] === sel)) sel = c[4][0][0]; cargar(c[2], '', c[3]); scrollTo({top: 0, behavior: 'smooth'}); }
  if (b.dataset.ejemplo) { cargar(EJEMPLOS[b.dataset.ejemplo], b.dataset.ejemplo); document.querySelector('[data-ejemplo="' + b.dataset.ejemplo + '"]').focus(); }
});
const PLEGADO = 'taludes-saber'; try { if (localStorage.getItem(PLEGADO) === '1') $('saber').open = false; } catch (e) { /* sin almacenamiento */ }
$('saber').ontoggle = () => { try { localStorage.setItem(PLEGADO, $('saber').open ? '0' : '1'); } catch (e) { /* sin almacenamiento */ } };
$('validacion').ontoggle = () => { if ($('validacion').open && !$('contraste').innerHTML) contraste(); };
let ancho = 0; new ResizeObserver(() => { const w = $('seccion').parentNode.clientWidth; if (valido && w && Math.abs(w - ancho) > 1) { ancho = w; const y = propio ? P.evalua(M, propio, sel) : RES[sel]; seccion(y); tensiones(y); } }).observe($('seccion').parentNode);
function descargar(nombre, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], {type: tipo})); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
$('csv').onclick = () => {
  if (!valido) return; const x = propio ? P.evalua(M, propio, sel) : RES[sel], n = (v, d = 3) => Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '', q = s => '"' + String(s).replace(/"/g, '""') + '"', c = x.rebanadas.circulo;
  const F = [[q('Estabilidad de taludes por equilibrio límite. Por metro de ancho')], [], ['Método', 'Coeficiente mínimo', 'Centro x (m)', 'Centro y (m)', 'Radio (m)', 'Coeficiente en el círculo mostrado'].map(q), ...MET.map(k => { const r = RES[k], e = P.evalua(M, c, k); return [q(NOM[k]), ...(r?.F ? [r.F, ...r.circulo] : [NaN, NaN, NaN, NaN]).map(v => n(v)), n(e.F ?? NaN)]; }), [q('Coeficiente exigido'), n(D.exigido, 2)], [],
    [q('Rebanadas: ' + NOM[sel] + ', centro y radio'), ...c.map(v => n(v)), q('F'), n(x.F, 4)], COLS(x).map(([t, u]) => q(u ? t + ' (' + u + ')' : t)), ...filas(x).map(f => f.map((v, j) => j === 1 ? q(v) : j ? n(v) : v))];
  descargar('talud.csv', '\ufeff"App académica en desarrollo. No debe usarse en cálculos profesionales"\r\n' + F.map(f => f.join(';')).join('\r\n'), 'text/csv;charset=utf-8');
};

let previo = null; try { previo = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* datos guardados ilegibles */ }
if (NOM[previo?.sel]) sel = previo.sel;
if (previo?.D?.terreno) cargar(previo.D, EJEMPLOS[previo.ejemplo] ? previo.ejemplo : ''); else cargar(EJEMPLOS['Desmonte'], 'Desmonte');
})();
