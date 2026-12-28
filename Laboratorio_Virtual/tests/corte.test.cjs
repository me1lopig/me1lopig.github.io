// node --test Laboratorio_Virtual/tests/corte.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../resistencia/assets/corte.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const caso = (suelo, mas = {}) => ({suelo, L: 60, H: 20, cargas: [100, 200, 300], dfin: 10, ...C.SUELOS[suelo], ...mas});
const enRotura = p => C.ensayo(p).map(e => [e.filas[e.rot].s, e.filas[e.rot].t]);

test('ejemplo del tema 7: c′ = 13,0 kPa y φ′ = 28,6°', () => {
  const r = C.ajuste([[100, 68], [200, 121], [300, 177]]);
  assert.equal(r.c.toFixed(1), '13.0'); assert.equal(r.phi.toFixed(1), '28.6');
});
test('el ajuste recupera los parámetros de cada suelo', () => {
  for (const s of Object.keys(C.SUELOS)) { const p = caso(s), r = C.ajuste(enRotura(p)); cerca(r.c, p.c); cerca(r.phi, p.phi); }
});
test('cohesión negativa: se repite con c = 0', () => {
  const r = C.ajuste([[100, 50], [200, 120], [300, 190]]); assert.equal(r.c, 0); assert.ok(r.forzada);
});
test('la fuerza normal y las tensiones son coherentes con el área', () => {
  const e = C.ensayo(caso('sc', {corregir: true}))[0], f = e.filas.at(-1);
  cerca(e.N, 360); cerca(f.A, 3000); cerca(f.s, 120); cerca(f.t, 1000 * f.T / 3000);
});
test('corregir el área no cambia φ′ si no hay cohesión', () => {
  cerca(C.ajuste(enRotura(caso('nc', {corregir: true}))).phi, 23);
  cerca(C.ajuste(enRotura(caso('limo', {corregir: true, c: 0}))).phi, 31);
});
test('regla de Taylor en el pico: tan ψ = τ/σ′ − tan φ′cv', () => {
  const p = caso('limo'); cerca(C.dilatancia(p, 200, p.dp), 5 / 200 + C.tan(31) - C.tan(29));
});
test('la arcilla normalmente consolidada contrae y no tiene pico; el limo y la sobreconsolidada sí lo tienen', () => {
  const s = C.ensayo(caso('nc')); s.forEach(e => { assert.ok(!e.pico); e.filas.slice(1).forEach((f, j) => assert.ok(f.dv <= e.filas[j].dv + 1e-6 || f.d > 8)); assert.ok(e.filas.at(-1).dv < 0); });
  for (const s of ['limo', 'sc']) C.ensayo(caso(s)).forEach(e => { assert.ok(e.pico); assert.ok(Math.min(...e.filas.map(f => f.dv)) < 0); });
});
test('la arcilla sobreconsolidada dilata más con menos carga y al final sigue por encima del residual', () => {
  const p = caso('sc'), dv = C.ensayo(p).map(e => e.filas.at(-1).dv); assert.ok(dv[0] > dv[1] && dv[1] > dv[2]);
  assert.ok(C.tau(p, 200, 10) > 200 * C.tan(14));
});
test('velocidad: t_f = 12,7·t100 y v = s_f/t_f', () => { const v = C.velocidad(4, 5); cerca(v.tf, 50.8); cerca(v.vmax, 5 / 50.8); });
test('consolidación: valores conocidos y continuidad', () => {
  cerca(C.grado(4 / Math.PI * .197, 1), .5, .002); cerca(C.grado(4 / Math.PI * .848, 1), .9, .002);
  cerca(C.grado(4 / Math.PI * .19999, 1), C.grado(4 / Math.PI * .20001, 1), .003);
});
test('círculo tangente a la recta de rotura', () => {
  const t = 13 + 200 * C.tan(28.6), m = C.mohr(200, t, 28.6), r = 28.6 * Math.PI / 180;
  cerca(Math.hypot(m.C - 200, t), m.R, 1e-9); cerca((13 + m.C * Math.tan(r)) * Math.cos(r), m.R, 1e-9); assert.ok(m.s3 > 0);
});
