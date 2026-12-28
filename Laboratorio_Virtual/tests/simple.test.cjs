// node --test Laboratorio_Virtual/tests/simple.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const S = require('../resistencia/assets/simple.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const caso = (mas = {}) => S.ensayo({profile: 'rigido', diameter: 50, height: 100, qu: 200, peak: 2, rate: 1, ...mas});
/* Raíces de x·e^(1−x) = 0,5 y 0,8, halladas aparte por Newton: la primera antes del pico y la segunda después */
const MITAD = 0.23196095, CAIDA = 1.82438831;

test('valores a mano: probeta de 50 × 100 mm con q = 200 kPa al 2 %', () => {
  const {p} = caso();
  cerca(p.A0, 1963.4954, 1e-3); cerca(p.rot.q, 200); cerca(p.rot.e, 2);
  cerca(p.rot.A, 1963.4954 / .98, 1e-3); cerca(p.rot.F, 400.7134, 1e-3); cerca(p.rot.d, 2); cerca(p.rot.h, 98); cerca(p.rot.time, 2);
});
test('la probeta no cambia de volumen y q = F/A en todas las lecturas', () => {
  for (const profile of ['rigido', 'medio', 'ductil']) { const {p, rows} = caso({profile, peak: 5});
    for (const r of rows) { cerca(r.A * r.h, p.A0 * p.height, 1e-6); cerca(1000 * r.F / r.A, r.q); } }
});
test('el máximo de q es la resistencia pedida y está en la deformación de pico', () => {
  for (const peak of [.5, 1.5, 5, 9.7]) { const {p, rows, rotura} = caso({peak, qu: 137}), m = rows.reduce((a, b) => b.q > a.q ? b : a);
    cerca(m.q, 137, .02); cerca(m.e, peak, .025); cerca(p.rot.q, 137); cerca(rows[rotura].e, peak, .025); }
});
test('dúctil: sin pico, la resistencia se toma al 15 %', () => {
  const {p, rows} = caso({profile: 'ductil', peak: 5});
  assert.ok(rows.every((r, j) => !j || r.q > rows[j - 1].q)); cerca(p.fin.e, 15); cerca(p.rot.e, 15); cerca(p.rot.q, 200); assert.match(p.fin.por, /15 %/);
});
test('parada: el primero de los tres criterios de la ISO 17892-7', () => {
  let f = caso({peak: 2}).p.fin; cerca(f.e, 2 * CAIDA, 1e-5); assert.match(f.por, /20 %/);
  f = caso({peak: 8}).p.fin; cerca(f.e, 13); assert.match(f.por, /tras el pico/);
  f = caso({peak: 12}).p.fin; cerca(f.e, 15); assert.match(f.por, /15 %/);
  for (let peak = .3; peak < 15; peak += .1) { const {p, rows} = caso({peak}); assert.ok(p.fin.e <= Math.min(15, peak + 5) + 1e-9); assert.ok(rows.at(-1).q >= .8 * p.qu - 1e-6); cerca(rows.at(-1).e, p.fin.e); }
});
test('E₅₀ es la secante a la mitad de la resistencia', () => {
  cerca(caso().p.E50, 100 / (2 * MITAD / 100) / 1000, 1e-6);
  const {p} = caso({profile: 'ductil', peak: 5}), e = -5 * Math.log(1 - (1 - Math.exp(-3)) / 2); // inversa de la curva dúctil
  cerca(p.E50, 100 / (e / 100) / 1000, 1e-6);
});
test('la fuerza alcanza su máximo después que la tensión', () => {
  const {rows} = caso({peak: 5}), en = k => rows.reduce((a, b) => b[k] > a[k] ? b : a).e; assert.ok(en('F') > en('q'));
});
test('la resistencia no depende del tamaño ni de la velocidad del modelo', () => {
  const a = caso().p, b = caso({diameter: 100, height: 200, rate: 2}).p; cerca(a.rot.q, b.rot.q); cerca(a.E50, b.E50); cerca(b.rot.F, 4 * a.rot.F); cerca(b.rot.time, a.rot.time / 2);
});
