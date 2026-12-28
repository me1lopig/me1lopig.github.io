// node --test Laboratorio_Virtual/tests/proctor.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), {pathToFileURL} = require('node:url');
const P = require('../compactacion/assets/proctor.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b), {TIPOS} = P, suelos = Object.entries(P.SUELOS), apuntes = () => import(pathToFileURL(path.join(__dirname, '../../MS/_src/ojs/compactacion.js')));

test('energías de la tabla de los apuntes', () => { cerca(P.EN, .583, .001); cerca(P.EM, 2.63, .005); cerca(P.EM / P.EN, 4.5, .05); });
test('los moldes tienen la altura de la norma', () => { cerca(P.alto(TIPOS.PN), 122.4, .3); cerca(P.alto(TIPOS.PM), 127, .3); });
test('los tres suelos de los apuntes: la curva pasa cerca de sus puntos', async () => {
  const M = await apuntes(), par = {limosa: 'Arena limosa', media: 'Arcilla de baja plasticidad', plastica: 'Arcilla de alta plasticidad'};
  for (const [k, n] of Object.entries(par)) for (const t of ['PN', 'PM']) for (const [w, gd] of M.SUELOS_PROCTOR[n][t]) cerca(P.densidad(P.SUELOS[k], w, P.energia(TIPOS[t])), gd / 9.81, .045);
});
test('el óptimo del modelo es el asignado, y su saturación está entre el 75 y el 95 %', () => { for (const [k, s] of suelos) for (const t of ['PN', 'PM']) { const o = P.optimo(s, P.energia(TIPOS[t])); cerca(o.rd, s[t][0], .008); cerca(o.w, s[t][1], .4); assert.ok(o.Sr > .75 && o.Sr < .95, k + t + o.Sr); } });
test('nada pasa de la curva de saturación', () => { for (const [, s] of suelos) for (const E of [.1, .3, .583, 2.6, 4]) for (let w = 2; w < 40; w += .5) assert.ok(P.densidad(s, w, E) < P.saturada(w, s.G)); });
test('más energía: más densidad máxima con menos agua, y casi nada en la rama húmeda', () => { for (const [, s] of suelos) { let a = null; for (const E of [.3, .583, 1.2, 2.63]) { const o = P.optimo(s, E); if (a) assert.ok(o.rd > a.rd && o.w < a.w); a = o; } const w = s.PN[1] * 1.2, seca = s.PN[1] * .7; assert.ok(P.densidad(s, w, 2.63) - P.densidad(s, w, .583) < .45 * (P.densidad(s, seca, 2.63) - P.densidad(s, seca, .583))); } });
test('poca masa deja la probeta corta y mucha rebaja la energía', () => { const s = P.SUELOS.limosa, f = m => P.probeta(s, 'PN', {w: 11, masaCapa: m, golpes: 26}); assert.ok(f(650).corta); const a = f(760), b = f(950); assert.ok(!a.corta && !a.sobra && b.sobra); assert.ok(b.E < .85 * P.EN && b.rd < a.rd); });
test('el exceso cuadra con la masa y la densidad', () => { const p = P.probeta(P.SUELOS.media, 'PM', {w: 12, masaCapa: 1150, golpes: 60}); cerca(p.V, 5750 / (p.rd * 1.12), 1e-6); cerca(p.exceso, (p.V - 2320) / P.area(TIPOS.PM) * 10, 1e-9); });
test('la densidad seca sale de las pesadas', () => { const q = P.pesar(P.probeta(P.SUELOS.media, 'PN', {w: 16, masaCapa: 750, golpes: 26}), 'PN', P.azar(5)); cerca(q.rd, (q.total - q.tara) / 1000 / (1 + (q.m1 - q.m2) / (q.m2 - q.tc)), 1e-12); });
test('el ajuste recupera polinomios exactos', () => { const g = x => 1 + .2 * x - .01 * x * x, f = P.ajuste([5, 8, 11, 14].map(x => [x, g(x)]), 2), h = x => g(x) - .0003 * x ** 3, k = P.ajuste([5, 7, 9, 12, 15].map(x => [x, h(x)]), 3); cerca(f(9.3), g(9.3), 1e-9); cerca(k(13), h(13), 1e-9); });
test('con cinco puntos bien repartidos la curva está completa; en una sola rama, no', () => {
  const s = P.SUELOS.media, en = W => W.map(w => ({w, rd: P.densidad(s, w, P.EN)}));
  assert.ok(P.curva(en([12, 14.5, 17, 19, 21.5]), s.G).completa); assert.ok(!P.curva(en([10, 11, 12, 13, 14]), s.G).dentro); assert.ok(!P.curva(en([18, 19, 20, 21, 22]), s.G).dentro); assert.equal(P.curva(en([16, 17]), s.G), null);
});
test('en 300 ensayos por suelo se recupera el óptimo', () => {
  const peor = {}; for (const [k, s] of suelos) for (const t of ['PN', 'PM']) { const o = P.optimo(s, P.energia(TIPOS[t])); let ed = 0, ew = 0, mal = 0; for (let i = 0; i < 300; i++) { const c = P.curva(P.ejemplo(s, t, P.azar(i)), s.G); if (!c.completa) mal++; ed = Math.max(ed, Math.abs(c.rd / o.rd - 1)); ew = Math.max(ew, Math.abs(c.w - o.w)); } peor[k + t] = [ed.toFixed(4), ew.toFixed(2), mal]; assert.ok(ed < .02 && ew < .16 * o.w && mal < 15, JSON.stringify(peor)); }
  if (process.env.VER) console.log(peor);
});
test('las incógnitas son verosímiles', () => { for (let i = 0; i < 1000; i++) { const s = P.incognita(P.azar(i)), a = P.optimo(s, P.EN), b = P.optimo(s, P.EM); assert.ok(b.rd > a.rd + .03 && b.w < a.w && a.Sr < .95 && b.Sr < .96, JSON.stringify([s, a, b])); } });
test('en obra, más pasadas compactan más; muy húmedo, apenas', () => { const s = P.SUELOS.media, f = (w, n) => P.grado(P.obra(s, w, n), P.optimo(s, P.EN).rd); assert.ok(f(14, 12) - f(14, 4) > 3); assert.ok(f(22, 12) - f(22, 4) < 1.5); assert.ok(f(16.5, 8) >= 100); });
test('compactar más nunca deja el suelo menos denso', () => { for (const [, s] of suelos) for (let w = 2; w < 40; w += 1) { let a = 0; for (let n = 1; n <= 40; n++) { const d = P.obra(s, w, n); assert.ok(d >= a - .0005, [s.nombre, w, n, a, d].join(' ')); a = d; } } });
test('la masa propuesta para empezar llena el molde sin que sobre mucho', () => { for (const [, s] of suelos) for (const t of ['PN', 'PM']) { const E = P.energia(TIPOS[t]), p = P.probeta(s, t, {w: .65 * P.optimo(s, E).w, masaCapa: P.masaInicial(s, t), golpes: TIPOS[t].golpes}); assert.ok(p.exceso > 0 && p.exceso < 20, t + p.exceso); } });
