/* Interfaz de Comprobación de muros. Los cálculos están en motor.js y, los de estabilidad global, en global.js */
(() => {
'use strict';
const $ = id => document.getElementById(id), P = window.MUROS, G = window.GLOBAL, CLAVE = 'muros-datos-1', NOM = {...P.NOMBRES, global: 'Estabilidad global'};
const fmt = (x, n = 1) => { if (x === Infinity) return '∞'; if (!Number.isFinite(x)) return '—'; const s = x.toFixed(n); return (+s === 0 ? s.replace('-', '') : s).replace('.', ',').replace('-', '−'); };
const corto = x => fmt(x, x % 1 ? (x * 10 % 1 ? 2 : 1) : 0), coef = x => x > 99 ? '> 99' : fmt(Math.floor(x * 100 + 1e-7) / 100, 2);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), rad = g => g * Math.PI / 180;

/* ---------- Datos ---------- */
const CAPA = {nombre: 'Relleno', techo: 0, gamma: 19, gamma_sat: 21, phi: 32, c: 0}, HONDA = {nombre: 'Capa profunda', prof: 3, gamma: 19, gamma_sat: 20, phi: 28, c: 0, su: null};
const BASE = {muro: {altura: 5, coronacion: .35, base: .5, canto: .6, puntera: .9, talon: 2.6, desplome: 0, gamma: 25, tacon: 0, tacon_ancho: .4, largo: null}, rellenos: [CAPA],
  cimiento: {gamma: 19.5, gamma_sat: 21, phi: 34, c: 0, su: null, D: .8, agua: null, prefabricado: false, tan_contacto: null, c_contacto: null, talud: 0, resguardo: 1},
  acciones: {sobrecarga: 10, psi1: 1, psi2: 1, talud: 0, delta: null, agua: null, agua_fallo: null, kh: 0, kv: 0, pasivo: false, limite_pasivo: .1}, global: {baja: null, sube: null, fondo: null}, exigidos: 'normales', norma: 'guia', obra: 'otras'}, NORMAS = {guia: 'Guía de carreteras', ec7: 'Eurocódigo 7'};
const EJEMPLOS = {
  'Ménsula': {muro: {altura: 5.4, coronacion: .35, base: .55, canto: .6, puntera: 1, talon: 2.3}, acciones: {agua_fallo: 4}},
  'Gravedad': {muro: {altura: 3, coronacion: .6, base: 1.35, canto: .5, puntera: .3, talon: 0, desplome: .15, gamma: 23}, rellenos: [{phi: 34}], cimiento: {phi: 36}, acciones: {sobrecarga: 5, agua_fallo: 2.5}},
  'Talud y sismo': {muro: {altura: 6, coronacion: .35, base: .7, canto: .8, puntera: 1.3, talon: 3.3, desplome: .1}, rellenos: [{nombre: 'Relleno', phi: 34}, {nombre: 'Terreno natural', techo: 4, gamma: 20, gamma_sat: 21.5, phi: 36}], cimiento: {phi: 36, D: 1}, acciones: {sobrecarga: 0, talud: 15, agua_fallo: 4.5, kh: .08, kv: .04}},
  'Media ladera': {muro: {altura: 4.6, coronacion: .35, base: .5, canto: .6, puntera: 1.1, talon: 2.6}, rellenos: [{phi: 33}], cimiento: {phi: 34, D: 1, talud: 18, resguardo: 3}, acciones: {talud: 10, agua_fallo: 3.5}, global: {baja: 8, sube: 5, capas: [{nombre: 'Arcilla', prof: 2, phi: 25, c: 6}]}}
};
/* Casos publicados: datos, y valores para comparar [magnitud, publicado, cómo se lee en el resultado, decimales] */
const UPCT = ['Navarro (2022), UPCT', 'https://repositorio.upct.es/entities/publication/ae5c5624-a420-4dd7-94c3-dd197314cba5'];
const car = r => r.combinaciones[1], grad = (alfa, H) => H * Math.tan(rad(alfa)), arena = (gamma, phi) => [{nombre: 'Relleno', gamma, gamma_sat: gamma, phi}];
const CASOS = [
  ['Problema 19: Coulomb, trasdós inclinado, talud de 8°', {muro: {altura: 3, coronacion: 1, base: 1 + grad(10, 3), canto: 0, puntera: 0, talon: 0}, rellenos: arena(18, 30), acciones: {sobrecarga: 10, talud: 8, delta: 20}},
    [['Empuje horizontal (kN/m)', 40.54, r => car(r).base.E[0], 2], ['Empuje vertical (kN/m)', 23.4, r => car(r).base.E[1], 2]]],
  ['Problema 20: Mononobe-Okabe con 0,12 g', {muro: {altura: 5, coronacion: 1, base: 1, canto: 0, puntera: 0, talon: 0}, rellenos: arena(17, 30), acciones: {sobrecarga: 0, talud: 10, delta: 20, kh: .12}},
    [['Empuje sin sismo (kN/m)', 72.25, r => Math.hypot(...r.combinaciones[0].base.E), 2], ['Empuje con sismo (kN/m)', 97.05, r => Math.hypot(...r.combinaciones.at(-1).base.E), 2]]],
  ['Problema 21: muro completo de 6 m', {muro: {altura: 5.5, coronacion: .7, base: .7, canto: .5, puntera: .8, talon: 3}, rellenos: arena(18, 30), cimiento: {gamma: 18, gamma_sat: 20, phi: 30, D: 0, tan_contacto: .364}, acciones: {sobrecarga: 0}},
    [['Deslizamiento', 1.51, r => car(r).comprobaciones.deslizamiento.F, 2], ['Vuelco rígido', 5.22, r => car(r).comprobaciones.vuelco_rigido.F, 2], ['Tensión máx. (kPa)', 129.26, r => car(r).base.sigma[0], 2], ['Tensión mín. (kPa)', 70.52, r => car(r).base.sigma[1], 2], ['Flector del alzado (kNm/m)', 166.38, r => car(r).esfuerzos.alzado.M, 2]]],
  ['Eurocódigo 7: muro en T de 6 m con talud de 20°', {norma: 'ec7', muro: {altura: 6, coronacion: .7, base: .7, canto: .8, puntera: .95, talon: 2.25}, rellenos: arena(19, 32.5), cimiento: {gamma: 19, gamma_sat: 19, phi: 32.5, D: .8, tan_contacto: Math.tan(rad(30))}, acciones: {sobrecarga: 5, talud: 20}},
    [['Empuje horizontal sin mayorar (kN/m)', 202, r => r.combinaciones[0].caracteristica.E[0], 1], ['Excentricidad sin mayorar (m)', .42, r => r.combinaciones[0].caracteristica.e, 2], ['Horizontal de cálculo (kN/m)', 274.6, r => r.combinaciones[0].desliza.H, 1], ['Resistencia al deslizamiento (kN/m)', 278.4, r => r.combinaciones[0].desliza.Rh, 1],
      ['Presión de hundimiento sin minorar (kPa)', 351.1, () => P.presionEC7({gamma: 19, gamma_sat: 19, phi: 32.5, c: 0, D: .8, talud: 0, agua: null}, 3.06, 202, 530.5).p, 1]], ['Bond (2013), informe europeo EUR 26227', 'https://core.ac.uk/download/38632188.pdf']]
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
  const o = limpiar(d, BASE); o.rellenos = (Array.isArray(d.rellenos) ? d.rellenos : [{}]).slice(0, 10).map(x => limpiar(x, CAPA));
  if (!o.rellenos.length) o.rellenos = [{...CAPA}];
  o.global.capas = (Array.isArray(d.global?.capas) ? d.global.capas : []).slice(0, 6).map(x => limpiar(x, HONDA));
  o.rellenos[0].techo = 0; if (!P.EXIGIDOS[o.exigidos]) o.exigidos = 'normales'; if (!NORMAS[o.norma]) o.norma = 'guia'; if (!P.EC7.obras[o.obra]) o.obra = 'otras';
  return o;
}
/* tanda: número del último cálculo. La estabilidad global llega después, y se descarta si los datos han cambiado */
let D, R = null, sel = 0, valido = false, espera = 0, tanda = 0, pendiente = false, ejemplo = '';

/* ---------- Formulario ---------- */
const leer = p => p.split('.').reduce((o, k) => o[k], D);
function escribir(p, v) { const k = p.split('.'), u = k.pop(); k.reduce((o, x) => o[x], D)[u] = v; }
const num = (t, p, min, max, {opt = false, ph = ''} = {}) => { const v = leer(p); return '<label><span>' + t + '</span><input type="number" step="any" min="' + min + '" max="' + max + '" data-p="' + p + '"' + (opt ? ' data-opt placeholder="' + ph + '"' : '') + ' value="' + (v === null ? '' : +v.toFixed(4)) + '"></label>'; };
const txt = (t, p) => '<label><span>' + t + '</span><input type="text" maxlength="40" data-p="' + p + '" value="' + esc(leer(p)) + '"></label>';
const si = (t, p) => '<label class="si"><input type="checkbox" data-p="' + p + '"' + (leer(p) ? ' checked' : '') + '><span>' + t + '</span></label>';
const sele = (t, p, op) => '<label><span>' + t + '</span><select data-p="' + p + '">' + op.map(([v, n]) => '<option value="' + v + '"' + (leer(p) === v ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>';
const dos = (...x) => '<div class="two">' + x.join('') + '</div>';
const ficha = (id, t, s, c) => '<details class="ficha" data-id="' + id + '"><summary>' + t + '<small>' + s + '</small></summary>' + c + '</details>';
const resumenCapa = e => 'Desde ' + corto(e.techo) + ' m · γ ' + corto(e.gamma) + ' · φ ' + corto(e.phi) + '°' + (e.c ? ' · c ' + corto(e.c) + ' kPa' : '');
const resumenTacon = () => D.muro.tacon > 0 ? 'Tacón de ' + corto(D.muro.tacon) + ' m' : 'Desplome, tacón, longitud';
const resumenContacto = () => (D.cimiento.prefabricado ? 'Prefabricado' : 'In situ') + ' · tg φc ' + (D.cimiento.tan_contacto === null ? 'automático' : fmt(D.cimiento.tan_contacto, 2));
const resumenTalud = () => D.cimiento.talud > 0 ? 'Baja ' + corto(D.cimiento.talud) + '° a ' + corto(D.cimiento.resguardo) + ' m' : 'Terreno llano';
const resumenHonda = e => 'A ' + corto(e.prof) + ' m bajo la zapata · φ ' + corto(e.phi) + '°' + (e.c ? ' · c ' + corto(e.c) + ' kPa' : '') + (e.su ? ' · s<sub>u</sub> ' + corto(e.su) + ' kPa' : '');

const resumenAlcance = () => { const g = D.global, v = [D.cimiento.talud > 0 ? 'baja ' + (g.baja === null ? '2 H' : corto(g.baja) + ' m') : '', D.acciones.talud > 0 ? 'sube ' + (g.sube === null ? '2 H' : corto(g.sube) + ' m') : '', g.fondo === null ? 'base automática' : 'base a ' + corto(g.fondo) + ' m'].filter(Boolean).join(' · '); return mayus(v); };
function fichaCapa(e, i) {
  const p = 'rellenos.' + i + '.';
  return ficha('e' + i, esc(e.nombre), resumenCapa(e), (i ? dos(txt('Nombre', p + 'nombre'), num('Empieza a (m)', p + 'techo', 0, 100)) : txt('Nombre', p + 'nombre')) +
    dos(num('γ (kN/m³)', p + 'gamma', 5, 30), num('γ saturado (kN/m³)', p + 'gamma_sat', 5, 30)) + dos(num('φ (°)', p + 'phi', 1, 50), num('c (kPa)', p + 'c', 0, 1000)) +
    '<p class="sub">En rellenos artificiales, la Guía supone c = 0.</p>' + (i ? '<button type="button" class="quitar" data-quitar="' + i + '">Quitar capa</button>' : ''));
}
function fichaHonda(e, i) {
  const p = 'global.capas.' + i + '.';
  return ficha('h' + i, esc(e.nombre), resumenHonda(e), dos(txt('Nombre', p + 'nombre'), num('Empieza bajo la zapata, a (m)', p + 'prof', .01, 200)) + dos(num('γ (kN/m³)', p + 'gamma', 5, 30), num('γ saturado (kN/m³)', p + 'gamma_sat', 5, 30)) + dos(num('φ (°)', p + 'phi', 0, 50), num('c (kPa)', p + 'c', 0, 5000)) +
    num('Resistencia sin drenaje s<sub>u</sub> (kPa)', p + 'su', 1, 5000, {opt: true, ph: 'con drenaje siempre'}) + '<p class="sub">s<sub>u</sub> solo cuenta en el corto plazo, que se estudia si la das también en el terreno de apoyo.</p><button type="button" class="quitar" data-quitarhonda="' + i + '">Quitar capa</button>');
}
function formulario(abrir) {
  const abiertas = new Set([...document.querySelectorAll('#form details[open]')].map(d => d.dataset.id)); if (abrir) abiertas.add(abrir);
  const ec7 = D.norma === 'ec7';
  $('form').innerHTML = '<section><h2>Norma</h2>' + sele('Se comprueba con', 'norma', Object.entries(NORMAS)) + (ec7 ? sele('Coeficientes', 'obra', Object.entries(P.EC7.obras).map(([k, v]) => [k, v.nombre])) + '<p class="sub">Los del anejo nacional español.</p>' : '') + '</section>' +
    '<section><h2>Muro</h2>' + dos(num('Altura del alzado (m)', 'muro.altura', .2, 30), num('Espesor en coronación (m)', 'muro.coronacion', .05, 10)) + dos(num('Espesor en el arranque (m)', 'muro.base', .05, 20), num('Canto de la zapata (m)', 'muro.canto', 0, 10)) + dos(num('Puntera (m)', 'muro.puntera', 0, 20), num('Talón (m)', 'muro.talon', 0, 30)) +
    '<p class="sub">Altura total ' + corto(D.muro.altura + D.muro.canto) + ' m · zapata de ' + corto(D.muro.puntera + D.muro.base + D.muro.talon) + ' m</p>' +
    ficha('m', 'Más del muro', resumenTacon(), num('Desplome del intradós, de abajo arriba (m)', 'muro.desplome', 0, 10) + dos(num('Tacón, profundidad (m)', 'muro.tacon', 0, 5), num('Tacón, ancho (m)', 'muro.tacon_ancho', .05, 10)) + dos(num('Peso del muro (kN/m³)', 'muro.gamma', 10, 30), num('Longitud del muro (m)', 'muro.largo', .5, 10000, {opt: true, ph: 'indefinida'}))) + '</section>' +
    '<section><h2>Terreno del trasdós</h2><p class="sub">Profundidades desde la coronación.</p>' + D.rellenos.map(fichaCapa).join('') + '<button type="button" data-mas>Añadir capa</button>' + dos(num('Talud del terreno (°)', 'acciones.talud', 0, 49), num('δ en el plano de empuje (°)', 'acciones.delta', 0, 49, {opt: true, ph: 'automático'})) + '</section>' +
    '<section><h2>Sobrecarga y agua</h2>' + num('Sobrecarga en el trasdós (kPa)', 'acciones.sobrecarga', 0, 1000) + dos(num('Fracción frecuente ψ₁', 'acciones.psi1', 0, 1), num('Casi permanente ψ₂', 'acciones.psi2', 0, 1)) + '<p class="sub">' + (ec7 ? 'En la situación persistente la sobrecarga cuenta entera y por 1,5. ψ₁ se usa si falla el drenaje, y ψ₂, con sismo.' : 'Con 1 se cuenta entera en todas las combinaciones, del lado de la seguridad.') + '</p>' +
    num('Agua con el drenaje funcionando, prof. (m)', 'acciones.agua', 0, 100, {opt: true, ph: 'sin agua'}) + num('Agua si falla el drenaje, prof. (m)', 'acciones.agua_fallo', 0, 100, {opt: true, ph: 'no se estudia'}) + '</section>' +
    '<section><h2>Terreno de apoyo</h2>' + dos(num('φ (°)', 'cimiento.phi', 0, 50), num('c (kPa)', 'cimiento.c', 0, 5000)) + dos(num('γ (kN/m³)', 'cimiento.gamma', 5, 30), num('γ saturado (kN/m³)', 'cimiento.gamma_sat', 5, 30)) + dos(num('Tierras delante, D (m)', 'cimiento.D', 0, 20), num('Agua bajo la zapata, a (m)', 'cimiento.agua', 0, 200, {opt: true, ph: 'sin agua'})) + num('Resistencia sin drenaje s<sub>u</sub> (kPa)', 'cimiento.su', 1, 5000, {opt: true, ph: 'sin corto plazo'}) +
    ficha('c', 'Contacto y pasivo', resumenContacto(), si('Zapata prefabricada', 'cimiento.prefabricado') + dos(num('tg φ<sub>c</sub> del contacto', 'cimiento.tan_contacto', 0, 2, {opt: true, ph: 'automático'}), num('c del contacto (kPa)', 'cimiento.c_contacto', 0, 5000, {opt: true, ph: 'automático'})) + si('Contar el pasivo de delante, hasta el 10 %', 'acciones.pasivo')) +
    ficha('t', 'Talud delante del muro', resumenTalud(), dos(num('Pendiente que baja (°)', 'cimiento.talud', 0, 59), num('Resguardo (m)', 'cimiento.resguardo', 0, 200))) + '</section>' +
    '<section><h2>Estabilidad global</h2><p class="sub">Estos datos solo cuentan en esta comprobación. Añade aquí las capas que haya por debajo del terreno de apoyo: una blanda puede mandar.</p>' + D.global.capas.map(fichaHonda).join('') + (D.global.capas.length < 6 ? '<button type="button" data-honda>Añadir capa profunda</button>' : '') +
    ficha('g', 'Alcance del perfil', resumenAlcance(), dos(num('Desnivel del talud de delante (m)', 'global.baja', .1, 500, {opt: true, ph: 'dos veces H'}), num('Desnivel del talud del trasdós (m)', 'global.sube', .1, 500, {opt: true, ph: 'dos veces H'})) + num('Base firme bajo la zapata, a (m)', 'global.fondo', .1, 500, {opt: true, ph: 'automática'}) + '<p class="sub">Los desniveles cuentan si hay talud en ese lado. Ningún círculo atraviesa la base firme, por ejemplo la roca.</p>') + '</section>' +
    '<section><h2>Sismo</h2>' + dos(num('k<sub>h</sub>, horizontal', 'acciones.kh', 0, .49), num('k<sub>v</sub>, vertical', 'acciones.kv', 0, .49)) + '<p class="sub">Aceleración de cálculo entre g, ya con la reducción que admita tu norma. Con 0 no se estudia.</p></section>' +
    (ec7 ? '' : '<section><h2>Coeficientes exigidos</h2>' + sele('Tabla de la Guía', 'exigidos', [['normales', 'Normales (tabla 6.9)'], ['reducidos', 'Reducidos (tabla 6.10)']]) + '<p class="sub">Los reducidos son solo para obras provisionales o auxiliares, sin riesgo para las personas y con poca importancia económica.</p></section>') +
    '<section class="no-imprimir"><h2>Archivo</h2><button type="button" id="guardar">Guardar datos</button><button type="button" id="abrir">Abrir datos</button><input id="archivo" type="file" accept=".json,application/json" hidden></section>';
  for (const d of document.querySelectorAll('#form details')) d.open = abiertas.has(d.dataset.id);
}
function titulos() {     // actualiza los resúmenes sin rehacer el formulario, para no perder el cursor
  const pon = (id, s, t) => { const d = document.querySelector('[data-id="' + id + '"] summary'); if (!d) return; if (t !== undefined) d.firstChild.textContent = t; d.querySelector('small').innerHTML = s; };
  D.rellenos.forEach((e, i) => pon('e' + i, resumenCapa(e), e.nombre)); pon('m', resumenTacon()); pon('c', resumenContacto()); pon('t', resumenTalud()); D.global.capas.forEach((e, i) => pon('h' + i, resumenHonda(e), e.nombre)); pon('g', resumenAlcance());
  document.querySelector('#form section:nth-of-type(2) .sub').textContent = 'Altura total ' + corto(D.muro.altura + D.muro.canto) + ' m · zapata de ' + corto(D.muro.puntera + D.muro.base + D.muro.talon) + ' m';
}

/* ---------- Cálculo ---------- */
const intenta = f => { try { return [f(), null]; } catch (e) { return [null, e.message]; } };
const entrada = d => ({...d, muro: {...d.muro, tacon_ancho: d.muro.tacon > 0 ? d.muro.tacon_ancho : 0}, cimiento: {...d.cimiento, resguardo: d.cimiento.talud > 0 ? d.cimiento.resguardo : 0}});
function calcular() {
  const mal = document.querySelector('#form [data-p]:invalid, #form input[type=number]:not([data-opt]):placeholder-shown, #form input[aria-invalid=true]');
  $('warn').textContent = ''; const t = ++tanda; let r = null;
  if (mal) $('warn').textContent = 'Revisa «' + mal.closest('label').querySelector('span').textContent + '»: ' + (mal.value === '' && !mal.validity.badInput ? 'falta el valor.' : mal.type === 'text' ? 'no es válido.' : 'debe ser un número entre ' + corto(+mal.min) + ' y ' + corto(+mal.max) + '.');
  else { const [x, e] = intenta(() => P.comprobar(entrada(D))); r = x; if (e) $('warn').textContent = e + '.'; }
  valido = !!r; document.body.classList.toggle('sin-datos', !valido); if (!valido) return;
  const antes = R?.combinaciones[sel]?.nombre; R = r; const i = r.combinaciones.findIndex(c => c.nombre === antes); sel = i < 0 ? 0 : i; estabilidad(t); pintar();
  try { localStorage.setItem(CLAVE, JSON.stringify({ejemplo, D})); } catch (e) { /* sin almacenamiento: no pasa nada */ }
}
/* Combinación a combinación, sin parar la página. Las que comparten cargas, agua y resistencia comparten el círculo */
function estabilidad(t) {
  const r = R, hechas = new Map(); let i = 0; pendiente = true; r.fallo = null; r.global = [];
  const sigue = () => {
    if (t !== tanda) return; const c = r.combinaciones[i], clave = [(c.psi_global ?? c.psi) * r.acciones.sobrecarga, c.agua, c.kh, c.corto].join(); let x = hechas.get(clave);
    if (!x) { const [y, e] = intenta(() => G.comprobar(r, c, D.global, D.exigidos)); if (e) { r.fallo = e; pendiente = false; return pintar(); } hechas.set(clave, x = y); }
    const exigido = c.exigido_global ?? G.EXIGIDOS[D.exigidos][c.grupo]; r.global[i] = {...x, exigido, cumple: x.F >= exigido - 1e-9};
    if (++i < r.combinaciones.length) return setTimeout(sigue, 0);
    r.combinaciones.forEach((c, j) => { const {F, exigido, hipotesis, cumple} = r.global[j]; c.comprobaciones.global = {modo: 'global', F, exigido, hipotesis, cumple}; c.cumple = c.cumple && cumple; }); r.cumple = r.combinaciones.every(c => c.cumple); pendiente = false; pintar();
  };
  setTimeout(sigue, 30);
}
const pronto = () => { clearTimeout(espera); espera = setTimeout(calcular, 160); };

/* ---------- Dibujo ---------- */
const TIERRAS = ['#ecdcc3', '#dcc4a0', '#d9cfc0', '#c9b08c', '#e3d3ae', '#cdbfae'];
const paso = (r, n = 5) => { const p = 10 ** Math.floor(Math.log10(r / n)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(s => r / s <= n + 1e-9); };
const dec = s => (String(+s.toPrecision(3)).split('.')[1] || '').length;
const pts = v => v.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
const linea = (v, c, w = 2.4, x = '') => '<polyline points="' + pts(v) + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" ' + x + '/>';
const area = (v, c, x = '') => '<polygon points="' + pts(v) + '" fill="' + c + '" ' + x + '/>';
const texto = (x, y, s, a = 'start', cl = '') => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + a + '" class="' + cl + '">' + s + '</text>';

function seccion(c) {
  const m = R.muro, cim = R.cimiento, tb = Math.tan(rad(R.acciones.talud)), tw = Math.tan(rad(cim.talud)), W = 560, Hs = 470, b = c.caracteristica ?? c.base;
  const izq = -Math.max(.42 * m.H, .5), diag = .42 * m.H, der = m.B + diag + .18 * m.H, sup = x => m.H + Math.max(0, x - m.x_coronacion) * tb, bajo = -Math.max(.36 * m.H, m.tacon + .1 * m.H), alto = sup(der) + .09 * m.H;
  const k = Math.min(W / (der - izq), Hs / (alto - bajo)), ox = (W - k * (der - izq)) / 2, X = x => ox + k * (x - izq), Y = y => Hs - (Hs - k * (alto - bajo)) / 2 - k * (y - bajo), T = v => v.map(([x, y]) => [X(x), Y(y)]);
  const x0 = X(izq), x1 = X(der), yb = Y(bajo), suelo = x => cim.D - Math.max(0, -x - cim.resguardo) * (cim.talud ? tw : 0), pf = m.puntera + m.desplome * .5;
  let s = '<defs><clipPath id="cr"><polygon points="' + pts(T([[m.x_coronacion, m.H], [der, sup(der)], [der, 0], [m.B, 0], [m.B, m.canto], [m.x_coronacion + m.trasera, m.canto]])) + '"/></clipPath><marker id="fl" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4 0 8z" fill="var(--accion)"/></marker><marker id="fq" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4 0 8z" fill="var(--terreno)"/></marker></defs>';
  // Terreno de apoyo y de delante, trasdós por capas y agua
  const frente = [[izq, suelo(izq)]]; if (cim.talud && -cim.resguardo > izq) frente.push([-cim.resguardo, cim.D]); frente.push([pf, cim.D]);
  s += area(T([[izq, bajo], ...frente.map(([x, y]) => [x, Math.max(y, bajo)]), [pf, 0], [der, 0], [der, bajo]]), '#dcd9cf') + '<g clip-path="url(#cr)">';
  R.capas.forEach((e, i) => { const a = i ? Y(m.H - e.techo) : 0, z = i + 1 < R.capas.length ? Y(m.H - R.capas[i + 1].techo) : Hs; if (z > a) s += '<rect x="0" y="' + a.toFixed(1) + '" width="' + W + '" height="' + (z - a).toFixed(1) + '" fill="' + TIERRAS[i % TIERRAS.length] + '"/>'; });
  if (c.agua !== null && c.agua < m.H) { const y = Y(m.H - c.agua); s += '<rect x="0" y="' + y + '" width="' + W + '" height="' + (Hs - y) + '" fill="var(--celda)" opacity=".17"/><path d="M0 ' + y + 'H' + W + '" stroke="var(--celda)" stroke-width="1.6"/>'; }
  s += '</g>'; if (c.agua !== null && c.agua < m.H) s += '<path d="M' + (x1 - 8) + ' ' + (Y(m.H - c.agua) - 1) + 'l-6 -9h12z" fill="var(--celda)"/>';
  if (cim.agua !== null && -cim.agua > bajo) s += '<path d="M' + x0 + ' ' + Y(-cim.agua) + 'H' + x1 + '" stroke="var(--celda)" stroke-width="1.6" stroke-dasharray="7 4"/>';
  s += linea(T(frente.map(([x, y]) => [x, Math.max(y, bajo)])), 'var(--tinta)', 1.6) + linea(T([[m.x_coronacion, m.H], [der, sup(der)]]), 'var(--tinta)', 1.6);
  if (R.acciones.sobrecarga > 0) for (let i = 0; i < 9; i++) { const x = m.x_coronacion + (der - m.x_coronacion) * (i + .5) / 9; s += '<path d="M' + X(x) + ' ' + (Y(sup(x)) - 19) + 'v17" stroke="var(--terreno)" stroke-width="1.6" marker-end="url(#fq)"/>'; }
  // Empujes sobre el plano de cálculo
  const pm = Math.max(1, ...c.tramos.flatMap(t => [t.p1 + t.u1, t.p2 + t.u2])), q = diag / pm, D0 = t => [[t.x1, t.y1], [t.x2, t.y2]];
  for (const t of c.tramos) { const [a, z] = D0(t); s += area(T([a, [a[0] + q * t.p1, a[1]], [z[0] + q * t.p2, z[1]], z]), '#d38b56', 'opacity=".82"') + area(T([[a[0] + q * t.p1, a[1]], [a[0] + q * (t.p1 + t.u1), a[1]], [z[0] + q * (t.p2 + t.u2), z[1]], [z[0] + q * t.p2, z[1]]]), '#5fa9c8', 'opacity=".85"'); }
  if (m.talon > 0) s += '<path d="M' + X(m.B) + ' ' + Y(0) + 'V' + Y(sup(m.B)) + '" stroke="var(--tinta)" stroke-dasharray="4 4"/>';
  // Muro
  s += area(T([[0, 0], [0, m.canto], [m.puntera, m.canto], [m.puntera + m.desplome, m.H], [m.x_coronacion, m.H], [m.x_coronacion + m.trasera, m.canto], [m.B, m.canto], [m.B, 0], ...(m.tacon > 0 ? [[m.B, -m.tacon], [m.B - m.tacon_ancho, -m.tacon], [m.B - m.tacon_ancho, 0]] : [])]), '#7f939b', 'stroke="var(--petroleo)" stroke-width="2" stroke-linejoin="round"');
  const u = c.tramos.at(-1); s += texto(Math.min(x1 - 2, X(m.B + q * (u.p2 + u.u2)) + 5), Y(0) + 15, fmt(u.p2 + u.u2, 0), 'end', 'val');
  R.capas.forEach((e, i) => { const y = i ? m.H - e.techo : sup(der - 110 / k); if (e.techo < m.H) s += texto(x1 - 5, Math.max(Y(y) + 17, 15), esc(e.nombre), 'end', 'nom'); });
  // Tensiones y resultante
  if (b.sigma) {
    const h = .2 * m.H / Math.max(...b.sigma), v = [[0, 0], [0, -h * b.sigma[0]]]; if (b.contacto < m.B) v.push(b.sigma[0] > 0 ? [b.contacto, 0] : [m.B - b.contacto, 0]); v.push([m.B, -h * b.sigma[1]], [m.B, 0]);
    s += area(T(v), 'var(--accion)', 'opacity=".22"') + linea(T(v), 'var(--accion)', 2);
    if (b.sigma[0] > 0) s += texto(X(0) - 5, Y(-h * b.sigma[0]) + 4, fmt(b.sigma[0], 0), 'end', 'val'); if (b.sigma[1] > 0) s += texto(X(m.B) - 5, Y(-h * b.sigma[1]) + 17, fmt(b.sigma[1], 0), 'end', 'val');
  }
  if (b.x !== null && b.x > izq && b.x < der) { const L = .5 * m.H, n = Math.hypot(1, b.tanD); s += '<path d="M' + X(b.x + L * b.tanD / n) + ' ' + Y(L / n) + 'L' + X(b.x) + ' ' + Y(0) + '" stroke="#fff" stroke-width="6" opacity=".7"/><path d="M' + X(b.x + L * b.tanD / n) + ' ' + Y(L / n) + 'L' + X(b.x) + ' ' + Y(0) + '" stroke="var(--accion)" stroke-width="3" marker-end="url(#fl)"/>'; }
  // Cotas
  const cota = (xa, xb, y, t) => '<path d="M' + X(xa) + ' ' + y + 'H' + X(xb) + 'M' + X(xa) + ' ' + (y - 4) + 'v8M' + X(xb) + ' ' + (y - 4) + 'v8" stroke="var(--gris)"/>' + texto((X(xa) + X(xb)) / 2, y - 5, t, 'middle', 'nom');
  s += cota(0, m.B, yb - 5, 'B = ' + corto(m.B) + ' m'); const xh = X(izq * .72);
  $('seccion').innerHTML = s + '<path d="M' + xh + ' ' + Y(0) + 'V' + Y(m.H) + 'M' + (xh - 4) + ' ' + Y(0) + 'h8M' + (xh - 4) + ' ' + Y(m.H) + 'h8" stroke="var(--gris)"/>' + texto(xh + 7, Y(m.H * .72), 'H = ' + corto(m.H) + ' m', 'start', 'nom') + (b.x !== null && b.x > 0 && b.x < m.B ? '' : texto(W / 2, 18, 'La resultante cae fuera de la zapata', 'middle', 'val'));
}
/* Perfil completo con el círculo pésimo de la combinación */
function global(c) {
  const x = R.global[sel], caja = $('global'); $('gfallo').textContent = R.fallo ? R.fallo + '.' : pendiente ? 'Calculando…' : ''; caja.hidden = !x || pendiente; if (caja.hidden) return;
  const M = x.modelo, r = x.rebanadas, [xc, yc, rad0] = x.circulo, m = R.muro, W = 900, mar = .12 * (r.b - r.a), xa = Math.min(r.a - mar, -.6 * m.H), xb = Math.max(r.b + mar, m.B + .6 * m.H), k = W / (xb - xa), alt = z => window.TALUDES.altura(M.terreno, z), dentro = M.terreno.filter(p => p[0] > xa && p[0] < xb), cumbre = Math.max(alt(xb), ...dentro.map(p => p[1])), arco = z => yc - Math.sqrt(Math.max(0, rad0 * rad0 - (z - xc) ** 2)), q = R.acciones.sobrecarga * c.psi > 0;
  const hondo = yc - (xc > r.a && xc < r.b ? rad0 : 0), minimo = xc > r.a && xc < r.b ? hondo : Math.min(arco(r.a), arco(r.b)), y0 = Math.min(minimo, alt(xa)) - .07 * (cumbre - minimo) - 26 / k, y1 = cumbre + (q ? 34 : 14) / k, H = k * (y1 - y0), X = z => k * (z - xa), Y = y => k * (y1 - y), T = v => v.map(([a, b]) => [X(a), Y(b)]);
  const corta = L => { const f = z => window.TALUDES.altura(L, z), a = Math.max(xa, L[0][0]), b = Math.min(xb, L.at(-1)[0]); return a < b ? [[a, f(a)], ...L.filter(p => p[0] > a && p[0] < b), [b, f(b)]] : []; }, masa = [[r.a, alt(r.a)], ...M.terreno.filter(p => p[0] > r.a && p[0] < r.b), [r.b, alt(r.b)]], fondo = []; for (let i = 0; i <= 70; i++) { const z = r.a + (r.b - r.a) * i / 70; fondo.push([z, arco(z)]); }
  let s = '<defs><clipPath id="ct"><polygon points="' + pts([...T(corta(M.terreno)), [W, H], [0, H]]) + '"/></clipPath><clipPath id="cm"><polygon points="' + pts(T([...masa, ...[...fondo].reverse()])) + '"/></clipPath><marker id="gq" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4 0 8z" fill="var(--terreno)"/></marker></defs><g clip-path="url(#ct)">', j = 0, h = 0;
  const rotulos = [];     // cada capa se pinta hasta abajo y la siguiente la tapa
  for (const e of M.capas) {
    const v = corta(e.linea); if (!v.length) continue; const muro = e.nombre === 'Muro', apoyo = e.nombre === 'Terreno de apoyo', honda = e.linea.length === 2 && e.linea[0][0] === M.xs[0] && !apoyo, col = muro ? '#7f939b' : apoyo ? '#dcd9cf' : honda ? ['#c3b59c', '#cfc8b8', '#b7ab94'][h++ % 3] : TIERRAS[j++ % TIERRAS.length];
    s += area([...T(v), [X(v.at(-1)[0]), H], [X(v[0][0]), H]], col, apoyo && j ? 'stroke="' + col + '" stroke-width="2"' : ''); if (!muro && !(apoyo && e.linea === M.terreno)) rotulos.push([Y(e.linea === M.terreno || j === 1 ? Math.min(v.at(-1)[1], alt(xb - 9 * e.nombre.length / k)) : v.at(-1)[1]) + 18, e.nombre]);
  }
  if (M.agua) { const v = T(corta(M.agua)); s += area([...v, [W, H], [0, H]], 'var(--celda)', 'opacity=".13"') + linea(v, 'var(--celda)', 1.8); }
  s += '</g><g clip-path="url(#cm)"><rect width="' + W + '" height="' + H.toFixed(1) + '" fill="var(--' + (x.cumple ? 'accion' : 'aviso') + ')" opacity=".16"/></g>';
  for (const e of r) s += '<path d="M' + X(e.x1).toFixed(1) + ' ' + Y(e.y1).toFixed(1) + 'V' + Y(alt(e.x1)).toFixed(1) + '" stroke="var(--tinta)" stroke-width=".6" opacity=".22"/>';
  s += linea(T(corta(M.terreno)), 'var(--tinta)', 1.8) + linea(T([[0, 0], [0, m.canto], [m.puntera, m.canto], [m.puntera + m.desplome, m.H], [m.x_coronacion, m.H], [m.x_coronacion + m.trasera, m.canto], [m.B, m.canto], [m.B, 0], ...(m.tacon > 0 ? [[m.B, -m.tacon], [m.B - m.tacon_ancho, -m.tacon], [m.B - m.tacon_ancho, 0]] : []), [0, 0]]), 'var(--petroleo)', 1.8);
  if (q) for (const g of M.cargas) for (let z = Math.max(g.x1, xa) + 17 / k; z < Math.min(g.x2, xb); z += 34 / k) s += '<path d="M' + X(z).toFixed(1) + ' ' + (Y(alt(z)) - 21).toFixed(1) + 'v18" stroke="var(--terreno)" stroke-width="1.6" marker-end="url(#gq)"/>';
  s += linea(T(fondo), '#fff', 6, 'opacity=".7"') + linea(T(fondo), 'var(--' + (x.cumple ? 'accion' : 'aviso') + ')', 3.2);
  let antes = -99; for (const [y, t] of rotulos) { const z = Math.max(y, antes + 16); antes = z; if (z < H - 4) s += texto(W - 6, z, esc(t), 'end', 'nom'); }
  const zf = Math.min(Math.max(xc, r.a + .15 * (r.b - r.a)), r.b - .4 * (r.b - r.a)); s += texto(X(zf), Y(arco(zf)) + 21, 'F = ' + coef(x.F), 'middle', 'val'); const v = $('perfil'); v.setAttribute('viewBox', '0 0 ' + W + ' ' + H.toFixed(0)); v.innerHTML = s;
  const nota = [x.toca && 'El círculo llega a la base del modelo. Si hay suelo por debajo, dale más profundidad: el coeficiente podría bajar.', x.borde && 'El círculo llega al borde del perfil: revisa los desniveles de los taludes.', x.F < 1 && 'Con un coeficiente menor que 1 el conjunto no es estable.'].filter(Boolean);
  $('gavisos').textContent = nota.join('\n');
  $('gdatos').innerHTML = tabla(['Magnitud', 'Valor'], [['Combinación', c.nombre + (x.hipotesis ? ', con ' + x.hipotesis : '')], ['Bishop simplificado', '<b>' + coef(x.F) + '</b>, mínimo ' + fmt(x.exigido, 2)], ['Morgenstern-Price, mismo círculo', coef(x.mp ?? NaN)]].map(fila)) + tabla(['Círculo', 'Valor'], [['Centro, desde la arista de la puntera', 'x ' + fmt(xc, 2) + ' · y ' + fmt(yc, 2) + ' m'], ['Radio', fmt(rad0, 2) + ' m'], ['Sale por delante y por detrás, a', fmt(-r.a, 2) + ' y ' + fmt(r.b - m.B, 2) + ' m de la zapata'], ['Punto más bajo, bajo la zapata', fmt(-minimo, 2) + ' m']].map(fila));
}
function ley(id, q, ls) {
  const v = ls.map(l => l[q]), h = ls.at(-1).z, x0 = 38, x1 = 290, y0 = 14, y1 = 206; let a = Math.min(0, ...v), b = Math.max(0, ...v); if (b - a < 1e-6) b = 1; const r = b - a; b += .2 * r; a -= a < 0 ? .12 * r : 0;
  const px = x => x0 + (x1 - x0) * (x - a) / (b - a), py = z => y0 + (y1 - y0) * z / h, sz = paso(h, 5), sx = paso(b - a, 4); let s = '';
  for (let z = 0; z <= h * (1 + 1e-9); z += sz) s += '<path d="M' + x0 + ' ' + py(z) + 'H' + x1 + '" stroke="var(--rejilla)"/>' + texto(x0 - 5, py(z) + 4.5, corto(+z.toFixed(3)), 'end');
  for (let x = Math.ceil(a / sx) * sx; x <= b; x += sx) s += '<path d="M' + px(x) + ' ' + y0 + 'V' + y1 + '" stroke="var(--rejilla)"/>' + texto(px(x), y1 + 18, fmt(x, dec(sx)), 'middle');
  const p = ls.map((l, i) => [px(v[i]), py(l.z)]);
  s += '<path d="M' + px(0) + ' ' + y0 + 'V' + y1 + '" stroke="var(--gris)"/>' + area([[px(0), y0], ...p, [px(0), y1]], 'var(--petroleo-2)', 'opacity=".12"') + linea(p, 'var(--petroleo)');
  const f = p.at(-1); $(id).innerHTML = s + '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="4.5" fill="var(--petroleo)" stroke="#fff" stroke-width="1.5"/>' + texto(f[0] + 9, f[1] - 5, fmt(v.at(-1), 0), 'start', 'val');
}

/* ---------- Resultados ---------- */
const tabla = (cols, filas) => '<table><thead><tr>' + cols.map(c => '<th scope="col">' + c + '</th>').join('') + '</tr></thead><tbody>' + filas.join('') + '</tbody></table>';
const fila = v => '<tr>' + v.map(x => '<td>' + x + '</td>').join('') + '</tr>', u2 = (t, u) => t + '<small>' + u + '</small>';
const marca = ok => ok ? '✓' : '✗', listar = v => v.length < 2 ? v.join('') : v.slice(0, -1).join(', ') + ' y ' + v.at(-1);
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1), modos = r => [...P.MODOS[r.norma], 'global'];
function pintar() {
  const c = R.combinaciones[sel], fallan = R.combinaciones.flatMap(x => Object.values(x.comprobaciones).filter(y => !y.cumple).map(y => y.modo));
  $('combis').innerHTML = R.combinaciones.map((x, i) => '<button type="button" data-combi="' + i + '" class="' + (i === sel ? 'on' : '') + (x.cumple ? '' : ' mal') + '" aria-pressed="' + (i === sel) + '">' + marca(x.cumple) + ' ' + mayus(x.nombre.replace('Accidental: ', '')) + '</button>').join('');
  const t = $('combis'), on = t.querySelector('.on'); t.scrollLeft = on.offsetLeft - t.offsetLeft - (t.clientWidth - on.offsetWidth) / 2;
  $('veredicto').textContent = !R.cumple ? 'El muro no cumple' : pendiente ? 'Calculando la estabilidad global…' : R.fallo ? 'El muro cumple, a falta de la estabilidad global' : 'El muro cumple en todas las combinaciones';
  const peor = Object.keys(c.comprobaciones).map(k => [P.critica(R, k), k]).reduce((a, b) => { const f = ([x, k]) => x.comprobaciones[k].F / x.comprobaciones[k].exigido; return f(b) < f(a) ? b : a; }), pk = peor[0].comprobaciones[peor[1]];
  $('mandan').textContent = (fallan.length ? 'Falla por ' + listar([...new Set(fallan)].map(k => NOM[k].toLowerCase())) + '. ' : '') + 'Lo más ajustado: ' + NOM[peor[1]].toLowerCase() + ' en «' + peor[0].nombre + '», ' + coef(pk.F) + ' frente a ' + fmt(pk.exigido, 2) + '.' + (R.fallo ? ' No se ha podido calcular la estabilidad global.' : '');
  $('fs').innerHTML = Object.values(c.comprobaciones).map(x => {
    const w = Math.min(1, x.F / x.exigido / 2) * 200;
    return '<article class="' + (x.cumple ? '' : 'mal') + '">' + NOM[x.modo] + '<strong>' + coef(x.F) + '</strong><svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><rect y="3" width="200" height="6" fill="#fff"/><rect y="3" width="' + w.toFixed(1) + '" height="6" fill="var(--' + (x.cumple ? 'accion' : 'aviso') + ')"/><rect x="99" width="2" height="12" fill="var(--tinta)"/></svg><small><b>' + marca(x.cumple) + (x.cumple ? ' Cumple' : ' No cumple') + '</b> · mínimo ' + fmt(x.exigido, 2) + '</small></article>';
  }).join('');
  $('fs').style.setProperty('--n', modos(R).length);
  if (!c.comprobaciones.global) $('fs').innerHTML += '<article class="' + (R.fallo ? 'mal' : '') + '">' + NOM.global + '<strong>' + (R.fallo ? '—' : '…') + '</strong><small>' + (R.fallo ? 'Sin calcular' : 'Calculando') + '</small></article>';
  normas(); global(c); seccion(c); ley('dM', 'M', c.esfuerzos.ley); ley('dV', 'V', c.esfuerzos.ley);
  $('avisos').textContent = R.avisos.filter(a => R.fallo || !/estabilidad global/.test(a)).map(a => a + '.').join('\n');
  $('tabla').innerHTML = tabla(['Combinación', ...modos(R).map(k => NOM[k])], R.combinaciones.map((x, i) => '<tr' + (i === sel ? ' aria-current="true"' : '') + '><td><button type="button" data-combi="' + i + '">' + x.nombre + '</button></td>' + modos(R).map(k => x.comprobaciones[k]).map(y => !y ? '<td class="fijo">' + (R.fallo ? '—' : '…') + '</td>' : '<td class="fijo"><b class="' + (y.cumple ? 'bien' : 'mal') + '">' + marca(y.cumple) + '</b> ' + coef(y.F) + '<small>≥ ' + fmt(y.exigido, 2) + '</small></td>').join('') + '</tr>'));
  $('esfuerzos').innerHTML = tabla(['Combinación', u2('Alzado M', 'kNm/m'), u2('Alzado V', 'kN/m'), u2('Alzado N', 'kN/m'), u2('Puntera M', 'kNm/m'), u2('Puntera V', 'kN/m'), u2('Talón M', 'kNm/m'), u2('Talón V', 'kN/m')], R.combinaciones.map((x, i) => { const e = x.esfuerzos; return '<tr' + (i === sel ? ' aria-current="true"' : '') + '><td>' + x.nombre + '</td>' + [e.alzado.M, e.alzado.V, e.alzado.N, e.puntera.M, e.puntera.V, e.talon.M, e.talon.V].map(v => '<td>' + ((x.caracteristica ?? x.base).sigma ? fmt(v) : '—') + '</td>').join('') + '</tr>'; }));
  cuentas(c);
}
/* Margen de cada norma, el coeficiente entre el exigido, en su combinación más ajustada. Sin la estabilidad global, que tarda más */
function normas() {
  const v = Object.keys(NORMAS).map(k => k === R.norma ? R : intenta(() => P.comprobar(entrada({...D, norma: k})))[0]), f = (t, g) => '<tr><td>' + t + '</td>' + v.map(r => '<td class="fijo' + (r === R ? ' on' : '') + '">' + (r ? g(r) : '—') + '</td>').join('') + '</tr>';
  const m = k => r => { const x = P.critica(r, k), y = x.comprobaciones[k], z = y.F / y.exigido; return '<b class="' + (y.cumple ? 'bien' : 'mal') + '">' + marca(y.cumple) + ' ' + coef(z) + '</b><small>' + coef(y.F) + ' entre ' + fmt(y.exigido, 2) + ', ' + x.nombre.toLowerCase().replace('accidental: ', '') + '</small>'; };
  $('normas').innerHTML = tabla(['Margen', ...Object.values(NORMAS)], [f('Deslizamiento', m('deslizamiento')), f('Hundimiento', m('hundimiento')), f('Vuelco rígido', r => r.norma === 'ec7' ? 'no se comprueba aparte' : m('vuelco_rigido')(r))]);
}
function cuentas7(c) {
  const o = P.EC7.obras[R.obra], g = r => fmt(r * 180 / Math.PI, 1) + '°', b = c.base, h = b.hundimiento, hs = c.hipotesis, col = h => { const [a, ...b] = (h.texto || 'acciones sin mayorar').split(', '); return u2(mayus(a), b.join(', ')); };
  const filas = [['Vertical V<sub>d</sub>', x => fmt(x.V)], ['Horizontal H<sub>d</sub>', x => fmt(x.H)], ['Empuje de cálculo, horizontal y vertical', x => fmt(x.E[0]) + ' y ' + fmt(x.E[1])], ['Subpresión', x => fmt(x.U)], ['Excentricidad (m)', x => x.e === null ? '—' : fmt(x.e, 2)], ['Ancho equivalente B* (m)', x => fmt(x.B, 2)], ['Resistencia al deslizamiento', x => fmt(x.Rh)], ['<b>Resistencia entre H<sub>d</sub></b>', x => '<b>' + coef(x.F.deslizamiento) + '</b>'], ['Resistencia al hundimiento', x => fmt(x.Rv)], ['<b>Resistencia entre V<sub>d</sub></b>', x => '<b>' + coef(x.F.hundimiento) + '</b>']];
  $('cuentas').innerHTML = '<div class="factores"><h3>Valores de cálculo <small>kN/m</small></h3><div class="scroll" tabindex="0" role="region" aria-label="Valores de cálculo">' + tabla(['Magnitud', ...hs.map(col)], filas.map(([t, f]) => fila([t, ...hs.map(f)]))) + '</div><p class="sub">Resistencias ya divididas por ' + fmt(o.deslizamiento, 2) + ' al deslizar y por ' + fmt(o.hundimiento, 2) + ' al hundimiento.' + (c.corto ? ' Sin drenaje, el hundimiento va en tensiones totales, sin descontar la subpresión.' : '') + '</p></div>' +
    (h ? '<div class="factores"><h3>Factores del anejo D</h3><div class="scroll" tabindex="0" role="region" aria-label="Factores de hundimiento">' + tabla(['Término', 'N', 'i, inclinación', 's, forma', 't, talud', u2('Aporta', 'kPa')], ['Sobrecarga (q)', 'Cohesión (c)', 'Peso (γ)'].map((t, j) => fila([t, fmt(h.N[j], 1), fmt(h.i[j], 3), fmt(h.s[j], 3), fmt(h.t[j], 3), fmt(h.partes[j], 0)]))) + '</div><p class="sub">Presión de hundimiento ' + fmt(h.p, 0) + ' kPa, sin dividir · q = ' + fmt(h.q) + ' kPa · γ = ' + fmt(h.gamma) + ' kN/m³' + (h.psi ? ' · ψ = ' + g(h.psi) : '') + '.' + (b.texto ? ' Con ' + b.texto + '.' : '') + '</p></div>' : '');
}
function cuentas(c) {
  if (R.norma === 'ec7') return cuentas7(c);
  const b = c.base, h = b.hundimiento, m = R.muro, g = r => fmt(r * 180 / Math.PI, 1) + '°', par = c.comprobaciones.hundimiento.hipotesis;
  const T1 = [['Vertical efectiva V', fmt(b.V) + ' kN/m'], ['Horizontal H', fmt(b.H) + ' kN/m'], ['Empuje, horizontal y vertical', fmt(b.E[0]) + ' y ' + fmt(b.E[1]) + ' kN/m'], ['Subpresión', fmt(b.U) + ' kN/m'], ['Momento estabilizador', fmt(b.Mv) + ' kNm/m'], ['Momento volcador', fmt(b.Mh) + ' kNm/m'], ['Resistencia adicional R', fmt(b.R) + ' kN/m']];
  const T2 = [['Excentricidad e', b.e === null ? '—' : fmt(b.e, 2) + ' m'], ['Núcleo central, B/6', fmt(m.B / 6, 2) + ' m'], ['Ancho equivalente B*', fmt(b.B, 2) + ' m'], ['Tensión en puntera y talón', b.sigma ? fmt(b.sigma[0], 0) + ' y ' + fmt(b.sigma[1], 0) + ' kPa' : '—'], ['Presión media p<sub>v</sub>', fmt(b.p, 0) + ' kPa'], ['Presión de hundimiento p<sub>vh</sub>', h ? fmt(h.p, 0) + ' kPa' : '—'], ['Retranqueo del eje de giro d', b.d === null || b.d === Infinity ? '—' : fmt(b.d, 2) + ' m']];
  const rot = ['Sobrecarga (q)', 'Cohesión (c)', 'Peso (γ)'];
  $('cuentas').innerHTML = '<div><h3>Resultantes en la base</h3>' + tabla(['Magnitud', 'Valor'], T1.map(fila)) + '</div><div><h3>Apoyo</h3>' + tabla(['Magnitud', 'Valor'], T2.map(fila)) + '</div>' +
    (h ? '<div class="factores"><h3>Factores de Brinch-Hansen</h3><div class="scroll" tabindex="0" role="region" aria-label="Factores de hundimiento">' + tabla(['Término', 'N', 'i, inclinación', 's, forma', 't, talud', u2('Aporta', 'kPa')], rot.map((t, j) => fila([t, fmt(h.N[j], 1), fmt(h.i[j], 3), fmt(h.s[j], 3), fmt(h.t[j], 3), fmt(h.partes[j], 0)]))) + '</div><p class="sub">q = ' + fmt(h.q) + ' kPa · γ = ' + fmt(h.gamma) + ' kN/m³ · tg δ = ' + fmt(b.tanD, 3) + (h.psi ? ' · ψ = ' + g(h.psi) : '') + '.' + (par ? ' Con ' + par + '.' : '') + '</p></div>' : '');
}

/* Contraste con casos publicados. Se calcula al abrir el apartado */
function contraste() {
  $('contraste').innerHTML = tabla(['Caso', 'Magnitud', 'Publicado', 'Esta app', 'Diferencia'], CASOS.flatMap(([t, d, v, fu = UPCT], i) => {
    const [r, e] = intenta(() => P.comprobar(entrada(normal(d))));
    return v.map(([m, pub, lee, n], j) => { const x = r ? lee(r) : NaN, dif = 100 * (x / pub - 1); return '<tr>' + (j ? '' : '<td rowspan="' + v.length + '"><b>' + t + '</b><small><a href="' + fu[1] + '" target="_blank" rel="noopener">' + fu[0] + '</a></small><button type="button" data-caso="' + i + '">Cargar este caso</button></td>') + '<td class="fijo mag">' + m + '</td><td class="fijo">' + fmt(pub, n) + '</td><td class="fijo">' + (e || fmt(x, n)) + '</td><td class="fijo">' + (dif >= .05 ? '+' : '') + fmt(dif, 1) + ' %</td></tr>'; });
  }));
}

/* ---------- Mandos ---------- */
function cargar(d, nombre = '') {
  D = normal(d); ejemplo = nombre; R = null; sel = 0;
  $('ejemplos').innerHTML = Object.keys(EJEMPLOS).map(k => '<button type="button" data-ejemplo="' + k + '" class="' + (k === ejemplo ? 'on' : '') + '" aria-pressed="' + (k === ejemplo) + '">' + k + '</button>').join('');
  for (const x of document.querySelectorAll('#form details')) x.open = false;
  formulario(); calcular();
}
function propio() { if (ejemplo) { ejemplo = ''; for (const b of $('ejemplos').children) { b.className = ''; b.setAttribute('aria-pressed', false); } } }
$('form').addEventListener('input', e => {
  const c = e.target, p = c.dataset.p; if (!p) return; propio();
  if (c.type === 'checkbox') escribir(p, c.checked);
  else if (c.tagName === 'SELECT') { escribir(p, c.value); if (p === 'norma') { formulario(); document.querySelector('[data-p="norma"]').focus(); return calcular(); } }
  else if (c.type === 'text') { const v = c.value.trim(); c.setAttribute('aria-invalid', !v); if (!v) { $('warn').textContent = 'El nombre no puede quedar vacío.'; return; } escribir(p, v); }
  else { const vacio = c.value === '', mal = c.validity.badInput || !c.validity.valid || vacio && !('opt' in c.dataset); c.setAttribute('aria-invalid', mal); if (!mal) escribir(p, vacio ? null : +c.value); }
  titulos(); pronto();
});
$('form').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('mas' in b.dataset) { const v = D.rellenos, u = v.at(-1); propio(); v.push({...u, nombre: 'Capa ' + (v.length + 1), techo: +(u.techo + 2).toFixed(2)}); formulario('e' + (v.length - 1)); document.querySelector('[data-id="e' + (v.length - 1) + '"] input')?.focus(); return calcular(); }
  if (b.dataset.quitar) { D.rellenos.splice(+b.dataset.quitar, 1); propio(); for (const x of document.querySelectorAll('#form details')) x.open = false; formulario(); return calcular(); }
  if ('honda' in b.dataset) { const v = D.global.capas; propio(); v.push({...HONDA, nombre: 'Capa profunda ' + (v.length + 1), prof: +((v.at(-1)?.prof ?? D.muro.tacon) + 2).toFixed(2)}); formulario('h' + (v.length - 1)); document.querySelector('[data-id="h' + (v.length - 1) + '"] input')?.focus(); return calcular(); }
  if (b.dataset.quitarhonda) { D.global.capas.splice(+b.dataset.quitarhonda, 1); propio(); for (const x of document.querySelectorAll('#form details')) x.open = false; formulario(); return calcular(); }
  if (b.id === 'guardar') descargar('muro.json', JSON.stringify({aplicacion: 'muros', version: 1, datos: D}, null, 1), 'application/json');
  if (b.id === 'abrir') $('archivo').click();
});
$('form').addEventListener('change', async e => {
  if (e.target.id !== 'archivo' || !e.target.files[0]) return;
  try { const j = JSON.parse(await e.target.files[0].text()); if (j.aplicacion !== 'muros' || !j.datos) throw 0; cargar(j.datos); } catch (x) { $('warn').textContent = 'Ese archivo no es de esta aplicación.'; e.target.value = ''; }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.combi !== undefined && valido) { sel = +b.dataset.combi; const z = b.closest('#tabla') ? '#tabla' : '#combis'; pintar(); document.querySelector(z + ' [data-combi="' + sel + '"]').focus({preventScroll: true}); }
  if (b.dataset.caso) { cargar(CASOS[+b.dataset.caso][1]); scrollTo({top: 0, behavior: 'smooth'}); }
  if (b.dataset.ejemplo) { cargar(EJEMPLOS[b.dataset.ejemplo], b.dataset.ejemplo); document.querySelector('[data-ejemplo="' + b.dataset.ejemplo + '"]').focus(); }
});
$('validacion').ontoggle = () => { if ($('validacion').open && !$('contraste').innerHTML) contraste(); };
function descargar(nombre, texto, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], {type: tipo})); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
$('csv').onclick = () => {
  if (!valido) return;
  const n = (v, d = 3) => Number.isFinite(v) ? v.toFixed(d).replace('.', ',') : '', q = s => '"' + String(s).replace(/"/g, '""') + '"', mod = modos(R);
  const filas = [[q('Comprobación de muros según ' + (R.norma === 'ec7' ? 'el Eurocódigo 7, con el anejo nacional español. Resultantes en valores de cálculo; esfuerzos, sin mayorar' : 'la Guía de cimentaciones en obras de carretera (retirada)') + '. Por metro de muro')], [], ['Combinación', ...mod.flatMap(k => [NOM[k], 'Exigido', 'Cumple'])].map(q),
    ...R.combinaciones.map(c => [q(c.nombre), ...mod.flatMap(k => { const x = c.comprobaciones[k]; if (!x) return ['', '', '']; return [n(x.F), n(x.exigido, 2), q(x.cumple ? 'sí' : 'no')]; })]), [],
    ['Combinación', 'V (kN/m)', 'H (kN/m)', 'M estabilizador (kNm/m)', 'M volcador (kNm/m)', 'e (m)', 'B* (m)', 'Tensión en puntera (kPa)', 'Tensión en talón (kPa)', 'Alzado M', 'Alzado V', 'Alzado N', 'Puntera M', 'Puntera V', 'Talón M', 'Talón V'].map(q),
    ...R.combinaciones.map(c => { const b = c.base, e = c.esfuerzos; return [q(c.nombre), ...[b.V, b.H, b.Mv, b.Mh, b.e ?? NaN, b.B, b.sigma?.[0] ?? NaN, b.sigma?.[1] ?? NaN, e.alzado.M, e.alzado.V, e.alzado.N, ...((c.caracteristica ?? b).sigma ? [e.puntera.M, e.puntera.V, e.talon.M, e.talon.V] : [NaN, NaN, NaN, NaN])].map(v => n(v))]; })];
  descargar('muro.csv', '\ufeff"App académica en desarrollo. No debe usarse en cálculos profesionales"\r\n' + filas.map(f => f.join(';')).join('\r\n'), 'text/csv;charset=utf-8');
};

let previo = null; try { previo = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { /* datos guardados ilegibles */ }
if (previo?.D?.muro) cargar(previo.D, EJEMPLOS[previo.ejemplo] ? previo.ejemplo : ''); else cargar(EJEMPLOS['Ménsula'], 'Ménsula');
})();
