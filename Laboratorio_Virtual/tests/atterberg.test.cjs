// node --test Laboratorio_Virtual/tests/atterberg.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../identificacion/assets/atterberg.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b), suelos = Object.values(A.SUELOS), plasticos = suelos.filter(s => !s.np);

test('en el límite líquido la ranura se cierra con 25 golpes, y con más agua antes', () => { cerca(A.golpes(42, 42), 25); assert.ok(A.golpes(44, 42) < 25 && A.golpes(40, 42) > 25); });
test('la fórmula de un punto invierte el modelo', () => { for (const w of [38, 41, 45]) cerca(A.unPunto(w, A.golpes(w, 42)), 42, 1e-9); });
test('la ranura cierra 13 mm en el golpe N y crece siempre', () => { cerca(A.cierre(25, 25), 13); let a = 0; for (let n = 0; n < 40; n++) { const v = A.cierre(n, 25); assert.ok(v >= a); a = v; } });
test('el rollito rompe a 3 mm justo en el límite plástico', () => { for (const s of plasticos) { cerca(A.rotura(s.LP, s), 3); assert.ok(A.rotura(s.LP + 2, s) < 3 && A.rotura(s.LP - 2, s) > 3); } });
test('romper por encima de 3 mm solo vale si antes llegó a 3 mm', () => {
  const s = A.SUELOS.media, w = s.LP - 1; assert.equal(A.pasada(w, s, false).estado, 'seco'); assert.equal(A.pasada(w, s, true).estado, 'fin');
  assert.equal(A.pasada(s.LP + 3, s, false).estado, 'humedo'); assert.equal(A.pasada(s.LP, s, false).estado, 'fin');
});
test('la arena limosa no llega a 3 mm con ninguna humedad', () => { for (let w = 5; w < 40; w++) assert.equal(A.pasada(w, A.SUELOS.arena, false).estado, 'seco'); });
test('la humedad sale de las pesadas', () => { const p = A.pesar(30, 8, A.azar(3)); cerca(p.w, (p.m1 - p.m2) / (p.m2 - p.tara) * 100); cerca(p.w, 30, 1.2); });
test('recta de fluidez con datos exactos', () => { const r = A.fluidez([15, 20, 30].map(N => ({N, w: 60 - 12 * Math.log10(N)}))); cerca(r.a, 60, 1e-9); cerca(r.b, -12, 1e-9); cerca(r.LL, 60 - 12 * Math.log10(25), 1e-9); });
test('el reparto pide un punto en cada intervalo', () => { const f = a => A.reparto(a.map(N => ({N}))); assert.ok(f([18, 24, 31])); assert.ok(f([25, 25, 25])); assert.ok(!f([16, 18, 19])); assert.ok(!f([28, 31, 33])); assert.ok(!f([18, 31])); assert.ok(!f([12, 24, 31])); });
test('dos determinaciones del LP a más de 1,4 puntos obligan a repetir', () => { assert.ok(A.plastico([{w: 20}, {w: 21.5}]).repetir); assert.equal(A.plastico([{w: 20}, {w: 21.2}]).LP, 21); assert.ok(!A.plastico([{w: 20}]).completo); });
test('carta de Casagrande', () => { assert.deepEqual([[42, 22], [74, 46], [36, 9], [62, 24], [25, 6], [20, 2], [50, 25]].map(p => A.clasifica(...p)), ['CL', 'CH', 'ML', 'MH', 'CL-ML', 'ML', 'CH']); });
test('la consistencia sigue la tabla de los apuntes', () => assert.deepEqual([-.1, .1, .3, .6, .9, 1.2].map(A.consistencia), ['Líquida', 'Muy blanda', 'Blanda', 'Media', 'Dura', 'Muy dura']));
test('en 500 ensayos por suelo el resultado queda cerca del valor real', () => {
  for (const s of suelos) { let e1 = 0, e2 = 0, n = 500; for (let i = 0; i < n; i++) { const e = A.ejemplo(s, A.azar(i + 1)), l = A.liquido(e.puntos); assert.ok(l.recta, s.nombre); e1 += l.recta.LL - s.LL; assert.ok(Math.abs(l.recta.LL - s.LL) < 1.5, s.nombre + ' ' + l.recta.LL); if (!s.np) { const p = A.plastico(e.dets); assert.ok(p.completo); e2 += p.media - s.LP; assert.ok(Math.abs(p.media - s.LP) < 1.2); } } assert.ok(Math.abs(e1 / n) < .3, s.nombre + ' sesgo LL ' + e1 / n); assert.ok(Math.abs(e2 / n) < .1); }
});
test('las incógnitas caen entre las líneas y son plausibles', () => { for (let i = 0; i < 2000; i++) { const s = A.incognita(A.azar(i)); if (s.np) continue; const ip = s.LL - s.LP; assert.ok(ip >= 7 && s.LP >= 10 && ip <= A.lineaU(s.LL), JSON.stringify(s)); } });
