// node --test ensayos-deformabilidad-expansividad/tests/colapso.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../assets/colapso.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const caso = (s, mas = {}) => ({D: 50, H: 20, p: 200, ...C.SUELOS[s], ...mas}), suelos = Object.keys(C.SUELOS);

test('las fórmulas reproducen dos actas reales de la NLT 254', () => { // estudio GTC-161443-15, Ayuntamiento de Zaragoza
  cerca(C.I(17.308, 17.233), .43, .005); cerca(C.Ic(17.790, 17.308, 17.233), .42, .005);
  cerca(C.I(18.162, 18.019), .79, .005); cerca(C.Ic(18.570, 18.162, 18.019), .77, .005);
});
test('el terraplén simulado queda cerca del acta de limos al 100 % del Próctor normal', () => {
  const r = C.ensayo(caso('terraplen', {H: 17.79, p: 196, w: 12.6, rhod: 1.85}));
  cerca((1 - r.h1 / 17.79) * 100, 2.71, .3); cerca(r.Ic, .42, .2);
});
test('los tres suelos de partida cubren tres grados distintos', () => {
  assert.deepEqual(suelos.map(s => C.ensayo(caso(s)).grado), ['Severo', 'Moderado', 'Ligero']);
  assert.ok(C.ensayo(caso('terraplen')).pg3 && !C.ensayo(caso('relleno')).pg3);
});
test('I es algo mayor que Ic, porque se refiere a una altura menor', () => { for (const s of suelos) { const r = C.ensayo(caso(s)); assert.ok(r.I > r.Ic); cerca(r.I / r.Ic, r.q.H / r.h1, 1e-9); } });
test('Ic con alturas coincide con Ic con índices de huecos', () => { for (const s of suelos) { const r = C.ensayo(caso(s)); cerca(r.Ic, 100 * (r.e1 - r.ef) / (1 + r.e), 1e-9); cerca(r.Ic, C.potencial(caso(s), 200), 1e-9); } });
test('compactar más reduce el colapso', () => {
  const s = C.SUELOS.relleno; for (const w of [7, 9, 11, 13]) { let a = 99; for (const pc of [.86, .9, .94, .98, 1]) { const v = C.potencial({...s, w, rhod: s.rm * pc}, 200); assert.ok(v < a, w + ' ' + pc); a = v; } }
});
test('más humedad inicial, menos colapso, y casi saturado no hay', () => {
  for (const pc of [.85, .9, .95, 1]) { let a = 99; for (let w = 5; w <= 14; w++) { const v = C.potencial({...caso('relleno'), w, rhod: 1.85 * pc}, 200); assert.ok(v <= a + 1e-12); a = v; } }
  const e = 2.68 / 1.65 - 1; assert.ok(C.potencial(caso('relleno', {rhod: 1.65, w: .93 * e / 2.68 * 100}), 200) < .6);
});
test('nunca sube al inundar y las alturas solo bajan', () => {
  for (const s of suelos) for (const p of [25, 50, 100, 200, 400, 800]) { const r = C.ensayo(caso(s, {p})); assert.ok(r.Ic >= 0); let a = r.q.H; for (const x of r.escalones) for (const t of [0, .1, 1, 10, 60]) { assert.ok(x.h(t) <= a + 1e-9); a = x.h(t); } for (const t of [0, .1, 1, 10, 100, 1440]) { assert.ok(r.h(t) <= a + 1e-9); a = r.h(t); } cerca(a, r.h2, 1e-9); }
});
test('escalones iguales hasta la presión de inundación', () => assert.deepEqual(C.ensayo(caso('relleno')).escalones.map(x => x.s2), [50, 100, 150, 200]));
test('clasificación ASTM y tiempo del 90 %', () => {
  assert.deepEqual([0, 1, 3, 8, 12].map(C.clase), ['Nulo', 'Ligero', 'Moderado', 'Moderado a severo', 'Severo']); const r = C.ensayo(caso('relleno')); cerca(r.av(r.t90), .9, 1e-6); cerca(r.av(1440), 1, 1e-3);
});
test('la curva Próctor tiene el máximo en el óptimo y no pasa de la saturación', () => {
  const q = caso('relleno'); cerca(C.proctor(q, 13), 1.85, 1e-9); for (let w = 3; w < 25; w++) { const d = C.proctor(q, w); assert.ok(d <= 1.85 + 1e-9 && d <= 2.68 / (1 + w / 100 * 2.68)); }
});
