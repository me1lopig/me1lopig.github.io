// node --test ensayos-deformabilidad-expansividad/tests/lambe.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../assets/lambe.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const caso = (s, mas = {}) => ({...L.SUELOS[s], estado: 'seco', ...mas}), suelos = Object.keys(L.SUELOS);

test('dimensiones: sección de 70 mm y 40 N iniciales', () => { cerca(L.AREA, 3848.45, .01); cerca(L.P0, .0104, .0001); });
test('la tabla de la FHA y el ábaco coinciden al sumar la carga inicial', () => {
  for (const [ip, psf, v] of L.FHA) cerca(L.cpv(psf * L.PSF + L.P0, 'seco'), v, .16);
});
test('límites de los grados', () => assert.deepEqual([1.9, 2, 3.9, 4, 5.9, 6].map(L.clase), ['No crítico', 'Marginal', 'Marginal', 'Crítico', 'Crítico', 'Muy crítico']));
test('el ábaco es creciente y se invierte bien', () => {
  for (const c of ['seco', 'lp']) { L.ABACO[c].slice(1).forEach(([v, I], j) => assert.ok(v > L.ABACO[c][j][0] && I > L.ABACO[c][j][1])); for (const v of [2.7, 3.3, 4.8, 6.1, 7.4]) cerca(L.cpv(L.indice(v, c), c), v, 1e-9); }
});
test('los tres suelos cubren los tres grados superiores', () => assert.deepEqual(suelos.map(s => L.ensayo(caso(s)).grado), ['Marginal', 'Crítico', 'Muy crítico']));
test('el mismo suelo da índices distintos pero el mismo cambio de volumen', () => {
  for (const s of ['media', 'alta']) { const a = L.ensayo(caso(s)), b = L.ensayo(caso(s, {estado: 'lp'})), c = L.ensayo(caso(s, {estado: 'humedo'})); assert.ok(b.I < .5 * a.I); cerca(a.cpv, b.cpv, 1e-6); cerca(a.cpv, c.cpv, 1e-6); }
});
test('en el límite plástico, un suelo poco expansivo no se separa de la carga inicial', () => { const r = L.ensayo(caso('baja', {estado: 'lp'})); assert.ok(r.mudo); cerca(r.I, L.P0, 1e-9); assert.ok(!L.ensayo(caso('media', {estado: 'lp'})).mudo); });
test('la presión crece con el tiempo y a las 2 h está entre el 85 y el 100 % de la final', () => {
  for (const s of suelos) { const r = L.ensayo(caso(s)); let a = 0; for (const t of [0, 1, 5, 20, 60, 120, 480, 5000]) { assert.ok(r.p(t) >= a); a = r.p(t); } const u = (r.p(120) - L.P0) / (r.final - L.P0); assert.ok(u >= .849 && u <= .991, u); cerca(r.p(5000), r.final, 1e-4); }
});
test('leer antes de tiempo da un índice menor', () => assert.ok(L.ensayo(caso('alta', {T: 20})).I < .8 * L.ensayo(caso('alta')).I));
test('más plasticidad, más índice', () => { let a = 0; for (let ip = 4; ip <= 60; ip += 2) { const v = L.indiceSeco(ip); assert.ok(v > a); a = v; } cerca(L.plasticidad(L.indiceSeco(30)), 30, 1e-9); });
test('el índice es la fuerza entre la sección y el anillo se acorta poco', () => { const r = L.ensayo(caso('alta')); cerca(r.fuerza / L.AREA, r.I, 1e-12); assert.ok(r.anillo(120) < .15); cerca(r.anillo(120), (r.fuerza - 40) / 10 / 1000, 1e-12); });
test('tres arcillas del informe de Lambe quedan a menos del 12 % de la previsión', () => { // IP e índice en seco, en lb/ft²
  for (const [ip, psf] of [[47, 6425], [44, 6075], [21, 2350]]) assert.ok(Math.abs((L.indiceSeco(ip) - L.P0) / L.PSF / psf - 1) < .12, ip + '');
});
