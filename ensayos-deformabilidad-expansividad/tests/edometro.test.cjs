// node --test ensayos-deformabilidad-expansividad/tests/edometro.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../assets/edometro.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const caso = (s, mas = {}) => ({D: 50, H: 20, s0: 10, calidad: 'buena', cargas: [20, 40, 80, 150, 300, 600, 1000], descargas: [300, 40, 10], ...E.SUELOS[s], ...mas});
const suelos = Object.keys(E.SUELOS);

test('estado inicial: relaciones de fases', () => {
  const r = E.inicial({D: 50, H: 20, w: 25, rho: 2, rhos: 2.7});
  cerca(r.rhod, 1.6); cerca(r.e0, .6875); cerca(r.Hs, 20 / 1.6875); cerca(r.Sr, .25 * 2.7 / .6875); cerca(r.A, 1963.495, .001);
});
test('los suelos de partida están casi saturados', () => { for (const s of suelos) { const r = E.inicial(caso(s)); assert.ok(r.Sr > .9 && r.Sr <= 1.005, s + ' ' + r.Sr); } });
test('Terzaghi: valores de la tabla del tema 5 y continuidad', () => {
  for (const [U, T] of [[.1, .008], [.3, .071], [.5, .197], [.6, .286], [.8, .567], [.9, .848], [.95, 1.129]]) cerca(E.grado(T), U, .003);
  cerca(E.grado(.04999), E.grado(.05001), .001);
});
test('la media de la sobrepresión es 1 − U', () => {
  for (const T of [.02, .2, .8]) { let s = 0; for (let i = 0; i < 2000; i++) s += E.exceso((i + .5) / 1000, T) / 2000; cerca(s, 1 - E.grado(T), 1e-3); }
  cerca(E.exceso(0, .3), 0); cerca(E.exceso(2, .3), 0, 1e-9);
});
test('alturas, deformaciones e índices de huecos son coherentes', () => {
  for (const s of suelos) { const r = E.ensayo(caso(s)); let H = 20;
    for (const f of r.filas) { cerca(f.Hi, H, 1e-9); H -= f.total; cerca(f.Hf, H, 1e-9); cerca(f.eps / 100, (r.p.e0 - f.eFin) / (1 + r.p.e0), 1e-9); assert.ok(f.eFin > 0); assert.equal(f.total > 0, f.carga); } }
});
test('se recuperan Cc y Cs', () => { for (const s of suelos) { const r = E.ensayo(caso(s)); cerca(r.Cc / r.p.Cc, 1, .02); cerca(r.Cs / r.p.Cs, 1, .01); } });
test('Casagrande devuelve σ′p con un error menor del 15 % en muestras de buena calidad', () => { for (const s of suelos) { const r = E.ensayo(caso(s)); assert.ok(r.valida); cerca(r.sp / r.p.sp, 1, .15); } });
test('sin llegar a la rama virgen no se da σ′p', () => { assert.equal(E.ensayo(caso('sc', {cargas: [20, 40, 80, 150], descargas: [40]})).valida, false); });
test('Taylor y Casagrande recuperan cv', () => {
  for (const s of suelos) for (const f of E.ensayo(caso(s)).filas) { assert.ok(f.taylor); cerca(f.taylor.cv / f.cv, 1, .11); if (f.log) cerca(f.log.cv / f.cv, 1, .1); }
});
test('sin secundaria, Taylor es exacto en la práctica', () => { for (const f of E.ensayo(caso('blanda', {ra: 0})).filas) cerca(f.taylor.cv / f.cv, 1, .03); });
test('k = cv·mv·γw', () => { const f = E.ensayo(caso('blanda')).filas[4]; cerca(f.k / (E.anual(f.taylor.cv) / 31536000 * 9.81 / (f.Em * 1000)), 1, 1e-9); assert.ok(f.k > 1e-12 && f.k < 1e-8); });
test('una probeta gruesa y poco permeable no se consolida en 24 h', () => { const r = E.ensayo(caso('blanda', {D: 100, H: 40, cv: .1})); assert.ok(r.filas[5].U(1440) < .95); });
test('doblar la altura multiplica por cuatro el tiempo', () => { const a = E.ensayo(caso('blanda')).filas[4], b = E.ensayo(caso('blanda', {D: 100, H: 40})).filas[4]; cerca(b.tp / a.tp, 4, 1e-6); });
test('la alteración de la muestra baja σ′p y Cc, como en el tema 5', () => {
  for (const s of suelos) { const [a, b, c] = ['buena', 'media', 'mala'].map(calidad => E.ensayo(caso(s, {calidad}))); assert.ok(a.sp > b.sp && b.sp > c.sp && a.Cc > b.Cc && b.Cc > c.Cc, s); assert.ok(b.sp < b.q.sp); }
});
test('en descarga la probeta sube y Taylor también funciona', () => { const f = E.ensayo(caso('sc')).filas.at(-1); assert.ok(f.total < 0 && f.taylor.d100 < 0); cerca(f.taylor.cv / f.cv, 1, .03); });
test('con escalones pequeños y mucha secundaria sigue dominando la primaria', () => {
  const r = E.ensayo(caso('limo', {ra: .1, cargas: [15, 20, 28, 40, 56, 80, 110, 150, 210, 300], descargas: []}));
  for (const f of r.filas) { assert.ok(f.s(f.tp) / f.total > .6); cerca(f.taylor.cv / f.cv, 1, .15); if (f.log) cerca(f.log.cv / f.cv, 1, .1); }
});
