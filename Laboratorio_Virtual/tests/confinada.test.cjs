// node --test Laboratorio_Virtual/tests/confinada.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../resistencia/assets/confinada.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const terreno = (mas = {}) => C.tensiones({z: 10, nf: 4, ko: .5, layers: [[12, 19, 19]], ...mas});
const caso = (mas = {}) => C.ensayo({D: 50, H: 100, phi: 0, c: 50, ep: 8, loss: .25, rate: 1, S: 125, ...mas});

test('tensiones a mano: 10 m de profundidad y agua a 4 m', () => {
  const t = terreno(); cerca(t.sv, 190); cerca(t.u, 58.86); cerca(t.eff, 131.14); cerca(t.sh, 124.43); cerca(t.depth, 12);
});
test('dos estratos: γ natural sobre el agua y γ saturado debajo', () => {
  cerca(terreno({layers: [[4, 18, 20], [8, 19, 21]]}).sv, 4 * 18 + 6 * 21);
  cerca(terreno({nf: 6, layers: [[4, 18, 20], [8, 19, 21]]}).sv, 4 * 18 + 2 * 19 + 4 * 21);
  cerca(terreno({nf: 2, layers: [[4, 18, 20], [8, 19, 21]]}).sv, 2 * 18 + 2 * 20 + 6 * 21);
});
test('dividir un estrato en dos iguales no cambia nada', () => {
  const a = terreno({layers: [[12, 18, 20]]}), b = terreno({layers: [[3.7, 18, 20], [8.3, 18, 20]]}); for (const k of ['sv', 'u', 'eff', 'sh']) cerca(a[k], b[k]);
});
test('sin agua u = 0, y con K₀ = 1 la tensión lateral iguala a la vertical', () => {
  cerca(terreno({nf: 15}).u, 0); const t = terreno({ko: 1}); cerca(t.sh, t.sv);
});
test('los estratos imposibles y el perfil corto se rechazan', () => {
  for (const l of [[0, 19, 20], [5, 0, 20], [5, 19, 9], [5, 20, 19], ['', 19, 20]]) assert.throws(() => terreno({layers: [l, [12, 19, 19]]}), /estratos/);
  assert.throws(() => terreno({layers: [[8, 19, 19]]}), /El perfil llega a 8,00 m/);
});
test('con φᵤ = 0 la presión lateral desplaza el círculo sin cambiar su radio', () => {
  const {rows, pico} = caso(), [a, b] = rows[pico]; cerca(a.q, 100); cerca(b.q, 100); cerca(a.R, 50); cerca(a.C - b.C, 125); cerca(a.T, 225);
});
test('en el pico el círculo es tangente a la envolvente', () => {
  for (const phi of [0, 5, 12, 25, 35]) for (const S of [0, 60, 300]) { const {rows, pico} = caso({phi, S, c: 20}), f = phi * Math.PI / 180;
    for (const v of rows[pico]) cerca(v.R, v.C * Math.sin(f) + 20 * Math.cos(f), 1e-9); }
});
test('con φ = 30° y sin cohesión σ₁/σ₃ = 3', () => { const {rows, pico} = caso({phi: 30, c: 0, S: 100}); cerca(rows[pico][0].T, 300); cerca(rows[pico][1].q, 0); });
test('fases: presión lateral del paso 20 al 40 y después 0,1 % por paso', () => {
  const {rows} = caso(); cerca(rows[20][0].S, 0); cerca(rows[30][0].S, 62.5); cerca(rows[40][0].S, 125); cerca(rows[40][0].q, 0); cerca(rows[190][0].e, 15); assert.equal(rows.length, 191); assert.ok(rows.every(r => r[1].S === 0));
});
test('el pico está en su sitio y la pérdida final es la pedida', () => {
  const {rows, pico} = caso({ep: 6}); assert.equal(pico, 100); const m = rows.reduce((a, b) => b[0].q > a[0].q ? b : a)[0]; cerca(m.e, 6); cerca(rows[190][0].q, 75);
});
test('volumen constante, q = F/A y tiempo según la velocidad', () => {
  const {p, rows} = caso({rate: .5}); for (const r of rows) for (const v of r) { cerca(v.A * v.h, p.A0 * p.H, 1e-6); cerca(1000 * v.F / v.A, v.q); cerca(v.min, v.d / .5); }
});
test('E₅₀ une el origen con la mitad del pico', () => {
  const {p, rows, pico} = caso(), e = p.ep * (1 - Math.SQRT1_2), r = e / p.ep; cerca(100 * r * (2 - r), 50); cerca(rows[pico][0].E, 50 / (e / 100) / 1000);
});
