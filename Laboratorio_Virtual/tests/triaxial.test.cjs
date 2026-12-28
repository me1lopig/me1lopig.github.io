// node --test Laboratorio_Virtual/tests/triaxial.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const T = require('../resistencia/assets/triaxial.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const mayor = v => Math.max(...v.map(Math.abs)), grados = r => r.phi * 180 / Math.PI;
const probeta = (m, w, mas = {}) => ({...T.create()[w][m].items[0], ...mas});
const simula = (m, mas = {}, op = {}) => T.calculate(probeta(m, 0, mas), {w: 0, m, ...op});
const serie = (m, mas = {}, op = {}) => T.create()[0][m].items.map(x => T.calculate({...x, ...mas}, {w: 0, m, ...op}));
/* Tabla de lecturas propias. filas: [min, Δh mm, F N, resto de columnas de la modalidad…] */
const tabla = (x, m, filas) => [T.header(x, m), ...filas].map(f => f.join(';')).join('\n');
const lee = (m, filas, mas = {}, op = {}) => { const x = probeta(m, 1, mas); x.raw = tabla(x, m, filas); return T.calculate(x, {w: 1, m, ...op}); };
const UU = [[0, 0, 0, 100, 0, 0], [1, 1, 60, 100, 0, 0], [2, 2, 100, 100, 0, 0], [3, 3, 90, 100, 0, 0], [4, 4, 80, 100, 0, 0]];
const CU = [[0, 0, 0, 300, 200, 0, 0], [1, 1, 60, 300, 210, 0, 0], [2, 2, 100, 300, 230, 0, 0], [3, 3, 90, 300, 235, 0, 0], [4, 4, 80, 300, 236, 0, 0]];

/* Simulación */
test('UU: sᵤ no depende de la presión de célula', () => { for (const v of serie('UU')) { cerca(v.f.q, 100); cerca(T.suFromQ(v.f.q), 50); assert.equal(v.f.u, null); } });
test('CU y CD: las tres probetas devuelven el c′ y el φ′ de partida', () => {
  for (const m of ['CU', 'CD']) for (const [c, phi] of [[5, 28], [0, 33], [40, 18]]) { const r = T.fitPoints(serie(m, {c, phi}).map(v => [v.f.s3, v.f.s1])); cerca(r.c, c, 1e-5); cerca(grados(r), phi, 1e-5); cerca(r.rmse, 0); }
});
test('CD con c′ = 0 y φ′ = 30°: σ′₁/σ′₃ = 3 en rotura', () => { const f = simula('CD', {c: 0, phi: 30, P: 100}).f; cerca(f.s3, 100); cerca(f.s1, 300); });
test('CU: Δu proporcional a q, volumen constante y A = V/H', () => {
  const v = simula('CU'); for (const z of v.data) { cerca(z.u - 200, .35 * z.q); cerca(z.vol, v.V); cerca(z.A * z.h, 1000 * v.V, 1e-6); cerca(z.s3, z.S - z.u); cerca(z.s1 - z.s3, z.q); }
});
test('CD: u constante y el volumen llega al cambio pedido al 15 %', () => {
  for (const dv of [3, -4]) { const v = simula('CD', {dv}), z = v.data.at(-1); assert.ok(v.data.every(d => d.u === 200)); cerca(z.e, 15); cerca(z.ev, dv); cerca(z.A, 1000 * v.V * (1 - dv / 100) / (v.H * .85), 1e-6); }
});
test('B = Δu/Δσ₃ y aviso si queda por debajo del mínimo propio', () => {
  const v = simula('CU', {minB: .95}); cerca(v.B, .98); assert.ok(!v.warnings.some(t => /Revisar B/.test(t)));
  assert.ok(simula('CU', {du: 10, minB: .95}).warnings.some(t => /Revisar B/.test(t)));
});
test('la saturación mantiene σ′₃ y la consolidación la lleva a su valor con t₉₀', () => {
  const v = simula('CU', {P: 200, t90: 30}), de = f => v.all.filter(z => z.phase === f); for (const z of de('Saturación')) cerca(z.S - z.u, 20);
  const k = de('Consolidación'); cerca(k[0].S - k[0].u, 20); cerca(k.at(-1).S - k.at(-1).u, 200); const z = k.find(z => z.time === 30); cerca(z.ev / k.at(-1).ev, .9); cerca(k.at(-1).vol, v.V);
  assert.ok(k.every((z, j) => !j || z.vol < k[j - 1].vol)); assert.ok(v.H < 100 && v.V < Math.PI * 62.5); for (const z of v.all) cerca(z.p, z.S - (z.u ?? 0) + z.q / 3);
});
test('criterio de deformación fija y aviso cuando queda fuera', () => {
  const v = simula('CU', {}, {criterion: 2, eps: 4.33}); cerca(v.f.e, 4.33); assert.ok(v.warnings.some(t => /interpolada/.test(t))); assert.equal(simula('CU', {}, {criterion: 2, eps: 20}).f, null);
});
test('sin descenso posterior no se asigna rotura', () => assert.equal(simula('CU', {soft: 0}).f, null));
test('los datos imposibles se rechazan', () => {
  for (const [m, mas] of [['CU', {P: 20}], ['CU', {phi: 80}], ['CU', {c: 0, phi: 0}], ['CU', {a: 1.2}], ['CU', {bp: -1}], ['CD', {dv: 50}], ['UU', {su: 0}], ['UU', {peak: 15}], ['UU', {D: 0}], ['CU', {ds: 0}], ['UU', {id: ' '}]]) assert.throws(() => simula(m, mas), Error, m + JSON.stringify(mas));
});

/* Lecturas propias */
test('lecturas UU: área, desviador y pico a mano', () => {
  const v = lee('UU', UU), A0 = Math.PI * 625; cerca(v.f.e, 2); cerca(v.f.A, A0 / .98); cerca(v.f.q, 1e5 * .98 / A0); cerca(v.f.T, 100 + v.f.q);
});
test('lecturas CU: se descuenta la presión de poros medida', () => { const f = lee('CU', CU).f; cerca(f.e, 2); cerca(f.s3, 70); cerca(f.s1, 70 + f.q); });
test('las mismas lecturas en kgf/cm² o en psi dan los mismos kPa', () => {
  const a = lee('UU', UU).f, pasa = (l, f, p) => UU.map(([t, d, F, S]) => [t, d / l, F / f, S / p, 0, 0]);
  for (const [system, l, f, p] of [[1, 10, 9.80665, 98.0665], [2, 25.4, 4.44822161526, 6.894757293]]) { const b = lee('UU', pasa(l, f, p), {system}).f; for (const k of ['e', 'A', 'q', 'T']) cerca(a[k], b[k], 1e-6); }
});
test('dar las presiones ya corregidas o las de célula lleva al mismo resultado', () => {
  const b = lee('CU', CU.map(([t, d, F, S, u, ...r]) => [t, d, F, S - 200, u - 200, ...r]), {net: 1, bp: 200}).f, a = lee('CU', CU).f; for (const k of ['S', 'u', 's3', 's1', 'q']) cerca(a[k], b[k]);
});
test('dos sensores: se usa la media, el superior o el inferior', () => {
  const f = CU.map(([t, d, F, S, u, ...r]) => [t, d, F, S, u + 4, u, ...r]); for (const [sensors, mas] of [[1, 2], [2, 4], [3, 0]]) cerca(lee('CU', f, {sensors}).f.u, 230 + mas);
});
test('la carga inicial se rechaza, se resta como tara o se conserva', () => {
  const f = UU.map(r => [r[0], r[1], r[2] + 5, ...r.slice(3)]); assert.throws(() => lee('UU', f), /Carga inicial/);
  cerca(lee('UU', f, {initial: 1}).f.q, lee('UU', UU).f.q); assert.ok(lee('UU', f, {initial: 3}).f.q > lee('UU', UU).f.q);
});
test('la corrección de membrana y filtros baja el desviador', () => {
  const v = lee('UU', UU.map(r => [...r.slice(0, 5), r[0] ? 2 : 0, r[0] ? 1 : 0]), {split: 1}); cerca(v.f.q, lee('UU', UU).f.q - 3);
});
test('se admite coma decimal, tabulador y fin de línea de Windows', () => {
  const x = probeta('UU', 1); x.raw = '\ufeff' + tabla(x, 'UU', UU).replaceAll(';', '\t').replaceAll('\n', '\r\n').replace('60', '60,5'); cerca(T.parse(x, 'UU')[1].F, 60.5);
});
test('las tablas defectuosas se rechazan e indican la fila', () => {
  const con = (j, k, v) => UU.map((r, n) => n === j ? r.map((z, c) => c === k ? v : z) : r);
  assert.throws(() => lee('UU', con(2, 0, 1)), /Fila 4/); assert.throws(() => lee('UU', con(3, 1, 1)), /Fila 5/); assert.throws(() => lee('UU', con(1, 2, 'x')), /Fila 3/); assert.throws(() => lee('UU', con(1, 3, 0)), /Fila 3/);
  assert.throws(() => lee('UU', [UU[0]]), /entre 2/); const x = probeta('CU', 1); x.raw = tabla(x, 'UU', UU); assert.throws(() => T.calculate(x, {w: 1, m: 'CU'}), /Cabecera/);
});

/* Contraste con fichas publicadas */
test('informe Diavik y Sizewell: tensiones efectivas en rotura', () => {
  for (const [S, u, q, a, b] of [[750, 492, 336, 258, 594], [1200, 695, 576, 505, 1081], [1800, 944, 785, 856, 1641], [850, 800, 154, 50, 204], [900, 800, 333, 100, 433], [950, 800, 491, 150, 641]]) { const x = T.minor(S, u); assert.equal(x, a); assert.equal(T.major(x, q), b); }
});
test('Yamuna (CD, 41 lecturas): se reproduce la tabla publicada', () => {
  const v = T.cdCalculate(6), dif = k => mayor(v.data.map((z, j) => z[k] - v.ref[j][k])); assert.equal(v.data.length, 41);
  assert.ok(dif('q') < .002); assert.ok(dif('e') < .001); assert.ok(dif('ev') < .001); assert.ok(dif('A') < .05); cerca(v.f.q, 583.196, .001);
});
test('Hostun (CD, 22 lecturas): desviador a menos de 0,2 kPa y sin rotura asignada', () => {
  const v = T.cdCalculate(7); assert.ok(mayor(v.data.map((z, j) => z.q - v.ref[j].q)) < .2); assert.equal(v.f, null); assert.ok(v.warnings.some(t => /penúltimo/.test(t)));
  cerca(T.cdCalculate(7, true).data.at(-1).e, v.data.at(-1).e / 10);
});
test('Sites (CU, 25 lecturas): coincide con la ficha dentro de su redondeo', () => {
  const v = T.calculate(T.realSample(1), {w: 1, m: 'CU'}), k = 98.0665; assert.equal(v.data.length, 25);
  assert.ok(mayor(v.data.map((z, j) => z.q - T.lab.cu[j][11] * k)) < .01 * k); assert.ok(mayor(v.data.map((z, j) => z.s3 - T.lab.cu[j][9] * k)) < .0101 * k); assert.ok(mayor(v.data.map((z, j) => z.e - T.lab.cu[j][1])) < .05);
});

/* Ajuste de la envolvente */
test('ajuste a mano: N = 3 y K = 0 dan φ′ = 30°', () => { const r = T.fitPoints([[50, 150], [100, 300], [200, 600]]); cerca(r.N, 3); cerca(r.c, 0); cerca(grados(r), 30); });
test('una intersección negativa se señala y no se adopta', () => {
  const r = T.fitPoints([[50, 204], [100, 433], [150, 641]]); assert.ok(r.negative); assert.equal(r.c, null); assert.ok(r.raw < 0); const o = T.fitPoints([[50, 204], [100, 433], [150, 641]], true); assert.equal(o.c, 0); assert.ok(!o.negative);
});
test('hacen falta tres presiones distintas y pendiente admisible', () => {
  assert.equal(T.fitPoints([[50, 150], null, [200, 600]]), null); assert.equal(T.fitPoints([[50, 150], [50, 151], [200, 600]]), null); assert.equal(T.fitPoints([[50, 150], [100, 160], [200, 170]]), null);
});
test('restar una contrapresión distinta a cada probeta no altera la envolvente', () => {
  const q = [64.92, 119.56, 228.85], s = [50, 100, 200], r = b => T.fitPoints(s.map((v, j) => T.translated({S: v + b[j], T: v + b[j] + q[j]}, b[j]))); const a = r([200, 200, 200]), c = r([100, 200, 350]); cerca(a.c, c.c); cerca(a.phi, c.phi);
});
test('un proyecto nuevo trae tres probetas independientes por modalidad', () => {
  const d = T.create(); for (const w of [0, 1]) for (const m of T.modes) { assert.deepEqual(d[w][m].items.map(x => x.P), [50, 100, 200]); assert.equal(new Set(d[w][m].items.map(x => x.id)).size, 3); } d[0].CU.items[0].P = 1; assert.equal(d[1].CU.items[0].P, 50);
});
