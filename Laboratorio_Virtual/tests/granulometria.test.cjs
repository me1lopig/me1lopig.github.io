// node --test Laboratorio_Virtual/tests/granulometria.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), {pathToFileURL} = require('node:url');
const G = require('../identificacion/assets/granulometria.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b), suelos = Object.entries(G.SUELOS), suma = a => a.reduce((x, y) => x + y, 0);
/* Ensayo completo y bien hecho */
function ensayo(s, r, {masa = G.masaMinima(G.tamano(s.curva, 90)), lavado = true, t = 15, disp = true, T = 20} = {}) {
  const q = G.preparar(G.porcion(s, masa, r), lavado), p = G.pesadas(q, t, r), f = G.tabla(masa, q.D, p.ret);
  const sed = f.at(-1).pasa >= G.MIN_FINOS ? G.LECTURAS.map(t => G.lectura(s, {t, T, disp, corte: q.D.at(-1)}, r)) : [];
  return {q, p, f, sed, c: G.curva(f, sed)};
}

test('el ejemplo del suelo B de los apuntes', () => { const c = [[.08, 3], [.16, 8], [.4, 18], [1.25, 26], [2, 32], [5, 50], [10, 67], [20, 84], [40, 97], [63, 100]], k = G.coeficientes(c); cerca(k.D30, 1.70, .02); assert.ok(k.Cu > 20); cerca(k.Cc, k.D30 ** 2 / k.D60 / k.D10, 1e-12); });
test('las curvas de partida crecen y terminan en el 100 %', () => { for (const [k, s] of suelos) { s.curva.slice(1).forEach(([d, p], i) => assert.ok(d > s.curva[i][0] && p >= s.curva[i][1], k)); assert.equal(s.curva.at(-1)[1], 100); } });
test('los seis suelos dan seis símbolos distintos', () => assert.deepEqual(suelos.map(([, s]) => G.clasifica(s.curva, G.limites(s)).sucs), ['GW', 'SP', 'GP', 'SM', 'GC', 'CL']));
test('masa mínima: sube con el tamaño', () => assert.deepEqual([.3, .8, 5, 20, 50].map(G.masaMinima), [50, 100, 350, 5000, 10000]));
test('la masa se conserva al preparar y al agitar', () => { for (const [, s] of suelos) for (const l of [true, false]) for (const t of [0, 2, 10]) { const q = G.preparar(G.porcion(s, 2000, G.azar(4)), l), a = G.agitar(q, t); cerca(suma(a.ret) + a.fondo + q.ido, 2000, 1e-6); } });
test('poco tiempo de agitado deja material de más arriba', () => { const q = G.preparar(G.porcion(G.SUELOS.uniforme, 500, G.azar(1)), true); assert.ok(G.agitar(q, 1).ret[7] > G.agitar(q, 12).ret[7] * 1.15); assert.ok(G.porMinuto(q, 1) > 5 && G.porMinuto(q, 14) < 1); assert.ok(G.agitar(q, 12).ret[0] < .1); });
test('sin lavar se miden menos finos de los que hay', () => { const s = G.SUELOS.arcillosa, a = ensayo(s, G.azar(2)).f.at(-1).pasa, b = ensayo(s, G.azar(2), {lavado: false}).f.at(-1).pasa; cerca(a, 26, 2); assert.ok(b < a - 6, b + ''); });
test('una porción pequeña de grava da resultados dispersos', () => {
  const d = m => { const v = Array.from({length: 200}, (_, i) => ensayo(G.SUELOS.grava, G.azar(i), {masa: m}).f[2].pasa), x = suma(v) / 200; return Math.sqrt(suma(v.map(y => (y - x) ** 2)) / 200); };
  const a = d(500), b = d(10000); assert.ok(a > 3 * b && a > 5, a + ' ' + b);
});
test('constante K de la ASTM D422 y profundidad efectiva', () => { cerca(G.K(2.65, 20), .01365, 5e-5); cerca(G.alfa(2.65), 1, 1e-12); for (const [R, L] of [[0, 16.3], [31, 11.2], [50, 8.1], [60, 6.5]]) cerca(G.prof(R), L, .05); });
test('la lectura baja con el tiempo y el diámetro también', () => { const a = G.LECTURAS.map(t => G.lectura(G.SUELOS.arcilla, {t, T: 20, disp: true, corte: .08})); a.slice(1).forEach((l, i) => assert.ok(l.R <= a[i].R && l.D < a[i].D)); });
test('la sedimentación recupera la curva del suelo', () => { for (const T of [15, 20, 25]) for (const t of G.LECTURAS) { const l = G.lectura(G.SUELOS.arcilla, {t, T, disp: true, corte: .08}); cerca(l.P * .93, G.pasa(G.SUELOS.arcilla.curva, l.D), 1); } });
test('sin dispersante se mide menos arcilla', () => { const f = disp => G.pasa(ensayo(G.SUELOS.arcilla, G.azar(3), {disp}).c, .002); cerca(f(true), 37, 3); assert.ok(f(false) < 10, f(false) + ''); });
test('en 100 ensayos bien hechos, el símbolo casi siempre es el del suelo', () => {
  for (const [k, s] of suelos) { let bien = 0; const real = G.clasifica(s.curva, G.limites(s)).sucs; for (let i = 0; i < 100; i++) { const e = ensayo(s, G.azar(i)); assert.ok(G.perdida(e.p.tras, e.p.ret, e.p.fondo) < 1); if (G.clasifica(e.c, G.limites(s)).sucs === real) bien++; } assert.ok(bien >= 95, k + ' ' + bien); }
});
test('faltan los límites solo si pasa el 5 % o más', () => { assert.ok(!G.clasifica(G.SUELOS.grava.curva).falta); assert.ok(G.clasifica(G.SUELOS.arcillosa.curva).falta); });
test('las incógnitas son curvas válidas y se pueden clasificar', () => { const v = new Set(); for (let i = 0; i < 1500; i++) { const s = G.incognita(G.azar(i)); s.curva.slice(1).forEach(([, p], j) => assert.ok(p >= s.curva[j][1] - 1e-9)); cerca(s.curva.at(-1)[1], 100, 1e-6); v.add(G.clasifica(s.curva, G.limites(s)).sucs); } assert.ok(v.size >= 10, [...v].join()); });
test('SUCS y AASHTO coinciden con el clasificador de los apuntes', async () => {
  const M = await import(pathToFileURL(path.join(__dirname, '../../MS/_src/ojs/clasificacion.js'))), r = G.azar(9), al = (a, b) => Math.round(G.entre(r, a, b));
  for (let i = 0; i < 20000; i++) { const p200 = al(0, 100), p40 = al(p200, 100), p10 = al(p40, 100), p4 = al(p10, 100), LP = al(10, 50), IP = al(0, 45), np = r() < .2, d = {p4, p10, p40, p200, Cu: G.entre(r, 1, 30), Cc: G.entre(r, .1, 5), LL: np ? 0 : LP + IP, IP: np ? 0 : IP, np}; assert.equal(G.sucs(d), M.sucs(d)); assert.deepEqual(G.aashto(d), M.aashto(d)); }
});
