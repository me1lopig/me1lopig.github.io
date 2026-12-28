// node --test Laboratorio_Virtual/tests/permeabilidad.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), {pathToFileURL} = require('node:url');
const P = require('../agua/assets/permeabilidad.js'), {SUELOS} = P;
const cerca = (a, b, e) => assert.ok(Math.abs(a - b) <= (e ?? 1e-6), a + ' frente a ' + b), rel = (a, b, e) => assert.ok(Math.abs(a / b - 1) <= e, a + ' frente a ' + b), suelos = Object.entries(SUELOS), bien = {L: 120, T: 20, sat: 'contra'};
const apuntes = () => import(pathToFileURL(path.join(__dirname, '../../MS/_src/ojs/filtracion.js')));

test('las fórmulas coinciden con las de los apuntes', async () => {
  const M = await apuntes(), m = {L: 60, T: 20, sat: 'contra'}, q = P.recoger(SUELOS.arena, m, 6, 120, P.azar(1)); rel(q.k, M.kConstante(q.V, 6, 6, P.A, 120) / 100, 1e-9);
  const b = P.bajar(SUELOS.limosa, m, 10, P.azar(2)), v = P.variable(b.lect, m, 10), f = b.lect.at(-1); rel(v.dos, M.kVariable(P.area(10), 6, P.A, f[0], P.H0, f[1]) / 100, 1e-9);
});
test('cada suelo está en su banda del CTE, y Hazen acierta el orden en los limpios', () => { assert.deepEqual(suelos.map(([, s]) => P.banda(s.k)), [3, 2, 1, 1, 0]); for (const k of ['grava', 'arena']) assert.ok(Math.abs(Math.log10(P.hazen(SUELOS[k].D10) / SUELOS[k].k)) < .3); });
test('la temperatura: a 20 °C no cambia, a 10 °C k baja cerca de un 23 %', () => { cerca(P.corregir(1, 20), 1); rel(P.corregir(1, 20, 10), .771, .01); rel(P.corregir(P.corregir(1, 12), 20, 12), 1, 1e-9); });
test('los gradientes de la norma', () => { assert.deepEqual([1e-3, 5e-6, 5e-7, 5e-8, 5e-9, 5e-11].map(P.maximo), [1, 2, 5, 10, 20, 30]); assert.ok(!P.pasa(1e-10, 60)); assert.ok(P.pasa(1e-3, 1.5)); });
test('el aire atrapado reduce k, y mucho si no se satura', () => { for (const [k, s] of suelos) { const f = x => P.real(s, {...bien, sat: x}, .1); assert.ok(f('no') < f('flujo') && f('flujo') < f('contra'), k); assert.ok(f('no') < .7 * f('contra')); rel(f('contra'), s.k, .03); } });
test('Darcy: en arena la velocidad es proporcional al gradiente; en grava, no', () => { const f = (s, i) => P.velocidad(s, bien, i) / i; rel(f(SUELOS.arena, 1), f(SUELOS.arena, .1), .02); assert.ok(f(SUELOS.grava, 1) < .85 * f(SUELOS.grava, .05)); rel(f(SUELOS.grava, .01), SUELOS.grava.k, .03); });
test('carga constante: la probeta se desborda, o el volumen es demasiado pequeño', () => { assert.ok(P.recoger(SUELOS.grava, bien, 12, 120, P.azar(1)).desborda); const q = P.recoger(SUELOS.arcilla, bien, 12, 3600, P.azar(1)); assert.ok(q.pobre && q.V === 0); assert.ok(!P.recoger(SUELOS.arena, bien, 4, 120, P.azar(1)).pobre); });
test('carga variable: demasiado rápido en arena y demasiado lento en arcilla con mal montaje', () => { assert.ok(P.bajar(SUELOS.arena, bien, 10, P.azar(1)).rapido); assert.ok(P.bajar(SUELOS.arcilla, bien, 25, P.azar(1)).lento); const b = P.bajar(SUELOS.arcilla, {...bien, L: 20}, 4, P.azar(1)); assert.ok(!b.lento && !b.rapido && b.lect.length === 7); });
test('sin error de lectura, la recta de carga variable devuelve k', () => { for (const k of ['limosa', 'limo']) { const m = {...bien}, b = P.bajar(SUELOS[k], m, 10, () => .5), v = P.variable(b.lect, m, 10); rel(v.k, P.real(SUELOS[k], m, P.H0 * 10 / m.L), .01); } });
test('la recta por el origen devuelve k', () => { const c = P.constante([1, 2, 4].map(dh => ({dh, i: dh / 12, v: 3e-4 * dh / 12, k: 3e-4, V: 20}))); rel(c.k, 3e-4, 1e-9); assert.ok(c.completa); cerca(c.cae, 0); assert.equal(P.constante([]), null); });
test('en 300 ensayos bien hechos por suelo se recupera k', () => {
  const buenos = {grava: ['c', 120, [1, 2, 4], 10], arena: ['c', 120, [4, 6, 9], 120], limosa: ['c', 120, [12, 24], 3600], limo: ['v', 120, 4], arcilla: ['v', 20, 4]}, V = {};
  for (const [n, [t, L, x, y]] of Object.entries(buenos)) { const s = SUELOS[n], m = {...bien, L, T: 15}, E = []; for (let i = 0; i < 300; i++) { const r = P.azar(i), k = t === 'c' ? P.constante(x.map(dh => P.recoger(s, m, dh, y, r))).k : P.variable(P.bajar(s, m, x, r).lect, m, x).k; E.push(P.corregir(k, 15) / s.k - 1); } V[n] = (100 * Math.max(...E.map(Math.abs))).toFixed(1) + ' %'; assert.ok(Math.max(...E.map(Math.abs)) < (n === 'grava' ? .13 : .1), n + V[n]); /* en la grava, el flujo ya no es del todo laminar */ }
  if (process.env.VER) console.log(V);
});
test('una probeta con menos de seis granos de altura no vale', () => { assert.ok(P.cabe(SUELOS.grava, 120) && !P.cabe(SUELOS.grava, 60) && P.cabe(SUELOS.arena, 20)); });
test('un gradiente excesivo consolida los suelos finos y baja k', () => { const s = SUELOS.limo; assert.ok(P.real(s, {...bien, L: 20}, 50) < .9 * P.real(s, bien, 8)); });
test('toda incógnita se puede medir con alguno de los dos montajes', () => {
  for (let i = 0; i < 400; i++) { const r = P.azar(i), s = P.incognita(r); let ok = false;
    for (const L of P.ALTURAS) if (P.cabe(s, L)) { const m = {...bien, L}; for (const d of P.TUBOS) { const b = P.bajar(s, m, d, r); if (!b.rapido && !b.lento && !P.pasa(s.k, b.i)) ok = true; } if (P.CARGAS.filter(h => !P.pasa(s.k, h * 10 / L) && P.TIEMPOS.some(t => { const q = P.recoger(s, m, h, t, r); return !q.desborda && !q.pobre; })).length >= 3) ok = true; }
    assert.ok(ok, s.k); }
});
const flex = {L: 60, T: 20, sig: 50, u0: 400};
test('la rendija: ley cúbica, y en arcilla pesa más que el propio suelo', () => { rel(P.colada(6) / P.colada(3), 8, 1e-9); const r = P.azar(1), f = k => P.rendija(SUELOS[k], r) / SUELOS[k].k; assert.ok(f('arcilla') > 2 && f('arcilla') < 4.5); assert.ok(f('limo') < .15); assert.equal(f('arena'), 0); });
test('con pared rígida la arcilla sale varias veces más permeable, y con flexible no', () => { const s = SUELOS.arcilla, r = P.azar(3), m = {L: 20, T: 20, sat: 'contra', fuga: P.rendija(s, r)}, v = P.variable(P.bajar(s, m, 4, r).lect, m, 4).k, f = P.flexible(s, flex, 10, r); assert.ok(v > 3 * s.k, v); assert.equal(P.banda(v), 1); rel(f.k, s.k, .08); assert.equal(P.banda(f.k), 0); });
test('contrapresión: la de la tabla, y B crece hasta pasar de 0,95', () => { cerca(P.deSr(SUELOS.arcilla, 360), 1, 1e-9); for (const [k, s] of suelos) { const B = P.CONTRA.map(u => P.skempton(s, u)); for (let i = 1; i < B.length; i++) assert.ok(B[i] >= B[i - 1] - 1e-9, k); assert.ok(B[0] < .6 && B[4] > P.BMIN && B[4] < 1, k + B); } });
test('más tensión efectiva, menos permeabilidad, y más en la arcilla', () => { const f = k => P.conTension(SUELOS[k], 400) / P.conTension(SUELOS[k], 50); assert.ok(f('arcilla') < f('limo') && f('limo') < f('arena') && f('arena') > .9); rel(P.conTension(SUELOS.arcilla, P.REF), SUELOS.arcilla.k, 1e-9); });
test('pared flexible: 300 ensayos en limo y arcilla recuperan k, con entrada y salida igualadas', () => { for (const [n, dp] of [['limo', 5], ['arcilla', 10]]) { let peor = 0; for (let i = 0; i < 300; i++) for (const sig of [50, 200]) { const q = P.flexible(SUELOS[n], {...flex, sig}, dp, P.azar(i)); assert.ok(q.estable, n + q.razon); peor = Math.max(peor, Math.abs(q.k / P.conTension(SUELOS[n], sig) - 1)); } assert.ok(peor < .1, n + peor); } });
test('pared flexible: en arena pasa demasiada agua, y sin tensión suficiente la membrana se despega', () => { assert.ok(P.flexible(SUELOS.arena, flex, 2, P.azar(1)).rapido); const q = P.flexible(SUELOS.arcilla, {...flex, sig: 25}, 30, P.azar(1)); assert.ok(q.suelta && (q.rapido || q.k > 10 * SUELOS.arcilla.k)); });
