// node --test calculos_aplicacion/taludes/tests/*.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const P = require('../assets/motor.js'), ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'referencia.json'), 'utf8')), METODOS = Object.keys(P.METODOS);
const cerca = (a, b, tol, que) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${que}: ${a} y ${b}`);
const talud = (H, grados, capa, resto = {}) => { const L = Math.max(H / Math.tan(grados * Math.PI / 180), .01); return {terreno: [[-3 * H, 0], [0, 0], [L, H], [L + 3 * H, H]], capas: [{gamma: 20, ...capa}], ...resto}; };

/* ---------- xslope ---------- */
for (const [nombre, c] of Object.entries(ref)) {
  test('igual que xslope en un círculo dado: ' + c.titulo, () => { const m = P.crearModelo({...c.datos, rebanadas: 60}); for (const [k, F] of Object.entries(c.F)) cerca(P.evalua(m, c.circulo, k).F, F, .002, k); });
  // El mínimo puede ser menor que el de xslope, que en φ = 0 descarta algunos círculos con Spencer y Morgenstern-Price
  if (Object.keys(c.busqueda).length) test('la búsqueda llega al mínimo de xslope: ' + c.titulo, () => {
    const m = P.crearModelo({...c.datos, rebanadas: 50, espesor_min: .02}); for (const [k, F] of Object.entries(c.busqueda)) { const x = P.buscar(m, k).F; assert.ok(x < 1.0055 * F && x > (nombre === 'xslope_simple_embankment' ? .94 : .995) * F, `${k}: ${x} y ${F}`); }
  });
}

/* ---------- Casos publicados ---------- */
test('Fredlund y Krahn (1977): seco, con rᵤ y con nivel freático', () => {
  for (const [caso, v] of [['vp021a', [1.928, 2.080, 2.073, 2.076]], ['vp021b', [1.607, 1.766, 1.761, 1.764]], ['vp021c', [1.693, 1.834, 1.830, 1.832]]]) {
    const m = P.crearModelo({...ref[caso].datos, rebanadas: 60}); ['fellenius', 'bishop', 'spencer', 'mp'].forEach((k, i) => cerca(P.evalua(m, ref[caso].circulo, k).F, v[i], .005, caso + ' ' + k));
  }
});
test('Taylor: número de estabilidad γHF/c con φ = 0', () => {
  for (const [b, N] of [[90, 3.83], [75, 4.57], [60, 5.24]]) { const m = P.crearModelo(talud(10, b, {c: 40}, {rebanadas: 60})); cerca(P.buscar(m, 'bishop').F * 200 / 40, N, .005, b + '°'); }
  const m = P.crearModelo(talud(10, 30, {c: 40}, {fondo: -60, terreno: [[-80, 0], [0, 0], [17.32, 10], [100, 10]]})); cerca(P.buscar(m, 'bishop').F * 200 / 40, 5.52, .015, 'círculo profundo');
});
test('base del modelo a la cota del pie: no descarta los círculos que salen por el pie', () => {
  // Con φ = 0 y un corte vertical, el crítico pasa por el pie; el punto más bajo del círculo entero queda 4 m más abajo, fuera del terreno
  const v = P.crearModelo(talud(10, 90, {c: 50}, {fondo: 0, rebanadas: 60})); cerca(P.buscar(v, 'bishop').F * 200 / 50, 3.83, .005, 'Taylor');
  for (const [b, c, phi] of [[70, 30, 25], [80, 30, 30], [90, 40, 20]]) { const F = fondo => P.buscar(P.crearModelo(talud(10, b, {c, phi}, {fondo})), 'bishop'), x = F(0); cerca(x.F, F(-15).F, .003, b + '°'); assert.ok(x.rebanadas.every(s => s.yb >= -1e-6)); }
  // Un arco que sí baja de la base se sigue descartando
  assert.equal(P.evalua(P.crearModelo(talud(10, 45, {c: 40}, {fondo: 0})), [3, 15, 17], 'bishop').F, null);
});

/* ---------- Comprobaciones independientes ---------- */
test('φ = 0: el momento de la cohesión a lo largo del arco', () => {
  const m = P.crearModelo(talud(10, 45, {c: 40}, {rebanadas: 200})), [xc, yc, R] = [3, 15, 17], n = 2e5; let W = 0, L = 0;
  const {a, b} = P.rebanadas(m, [xc, yc, R]), dx = (b - a) / n;
  for (let i = 0; i < n; i++) { const x = a + (i + .5) * dx, s = Math.sqrt(R * R - (x - xc) ** 2); W += 20 * (P.altura(m.terreno, x) - yc + s) * dx * (x - xc); L += R / s * dx; }
  for (const k of ['fellenius', 'bishop', 'spencer', 'mp']) cerca(P.evalua(m, [xc, yc, R], k).F, 40 * L * R / W, .001, k);
});
test('talud de arena seca: el mínimo tiende a tg φ / tg β', () => {
  const m = P.crearModelo(talud(10, 30, {phi: 35}, {espesor_min: .02})); for (const k of METODOS) cerca(P.buscar(m, k).F, Math.tan(35 * Math.PI / 180) / Math.tan(30 * Math.PI / 180), .003, k);
});
test('talud sumergido: igual que en seco con el peso sumergido', () => {
  const A = P.crearModelo(talud(10, 30, {c: 10, phi: 25}, {agua: [[-30, 15], [60, 15]], rebanadas: 100})), B = P.crearModelo(talud(10, 30, {c: 10, phi: 25, gamma: 20 - 9.81}, {rebanadas: 100}));
  for (const c of [[5, 18, 20], [4, 14, 17]]) for (const [k, tol] of [['bishop', .001], ['janbu', .001], ['spencer', .005], ['mp', .005]]) cerca(P.evalua(A, c, k).F, P.evalua(B, c, k).F, tol, k);
});
test('Spencer y Morgenstern-Price cumplen el equilibrio en cada rebanada y en conjunto', () => {
  const m = P.crearModelo(talud(10, 35, {c: 8, phi: 28, gamma_sat: 21}, {agua: [[-30, 0], [5, 2], [44, 7]], kh: .08, sobrecargas: [{x1: 15, x2: 25, q: 20}], grieta: 1.5, agua_grieta: 1}));
  for (const k of ['spencer', 'mp']) {
    const r = P.evalua(m, [2, 18, 19.5], k), S = i => { const s = r.rebanadas[i]; return (s.c * s.l + r.N[i] * s.t) / r.F; }; let M = 0; const V = r.rebanadas.reduce((q, s) => q + s.V, 0);
    r.rebanadas.forEach((s, i) => {
      const N = r.N[i] + s.u * s.l, T = S(i); M += T * s.d;
      assert.ok(Math.abs(N * s.ca + T * s.sa - s.V + r.X[i] - r.X[i + 1]) < 1e-6 * V, k + ', vertical'); assert.ok(Math.abs(T * s.ca - N * s.sa - s.H + r.E[i] - r.E[i + 1]) < 1e-6 * V, k + ', horizontal');
    });
    assert.ok(Math.abs(r.E.at(-1)) < 1e-6 * V, k + ', empuje final'); cerca(M, r.rebanadas.volcador, 1e-6, k + ', momentos');
  }
});
test('el resultado no depende del lado hacia el que baja el talud', () => {
  const v = L => L.map(([x, y]) => [-x, y]).reverse(), d = talud(10, 35, {c: 8, phi: 28}, {agua: [[-30, 0], [5, 2], [44, 7]], kh: .08, kv: .04, grieta: 1.5, agua_grieta: 1, sobrecargas: [{x1: 15, x2: 25, q: 20}]});
  const A = P.crearModelo(d), B = P.crearModelo({...d, terreno: v(d.terreno), agua: v(d.agua), sobrecargas: [{x1: -25, x2: -15, q: 20}]}); for (const k of METODOS) cerca(P.evalua(A, [2, 18, 19.5], k).F, P.evalua(B, [-2, 18, 19.5], k).F, 1e-9, k);
  cerca(P.buscar(A, 'bishop').F, P.buscar(B, 'bishop').F, .002, 'búsqueda');
});
test('agua, sismo, grieta y sobrecarga en coronación bajan el coeficiente', () => {
  const F = x => P.buscar(P.crearModelo(talud(10, 30, {c: 10, phi: 25}, x)), 'bishop').F, b = F({});
  for (const x of [{agua: [[-30, 0], [47, 8]]}, {kh: .1}, {grieta: 2, agua_grieta: 2}, {sobrecargas: [{x1: 18, x2: 30, q: 40}]}]) assert.ok(F(x) < b - .005, JSON.stringify(x));
  assert.ok(F({kh: .1, kv: .05}) <= F({kh: .1}));
});
test('mapa: ningún centro baja del mínimo de la búsqueda', () => {
  const m = P.crearModelo(talud(10, 30, {c: 10, phi: 25})), x = P.buscar(m, 'bishop'), z = P.mapa(m, 'bishop', [x.circulo[0] - 6, x.circulo[0] + 6], [x.circulo[1] - 4, x.circulo[1] + 8], 12, 12).z.filter(p => p.F), F = Math.min(...z.map(p => p.F));
  assert.ok(z.length > 100); assert.ok(F > .995 * x.F && F < 1.02 * x.F, F + ' y ' + x.F);
});
test('los datos no válidos se rechazan con un mensaje', () => {
  const b = talud(10, 30, {c: 10, phi: 25}), con = x => () => P.crearModelo({...b, ...x}), capa = x => con({capas: [{...b.capas[0], ...x}]});
  for (const mal of [con({terreno: [[0, 0]]}), con({terreno: [[0, 0], [10, 0]]}), con({terreno: [[0, 0], [5, 5], [5, 9]]}), con({terreno: [[0, NaN], [5, 5]]}), con({capas: []}), capa({gamma: 0}), capa({gamma_sat: 10}), capa({c: 0, phi: 0}), capa({phi: 60}), capa({ru: 1}), capa({drenada: false, c: 0}),
    con({kh: 1}), con({grieta: 1, agua_grieta: 2}), con({rebanadas: 2}), con({fondo: 20}), con({sobrecargas: [{x1: 5, x2: 4, q: 1}]}), con({agua: [[0, 0]]})]) assert.throws(mal, Error);
  assert.throws(() => P.buscar(P.crearModelo({...b, zona: [-30, -20]}), 'bishop'), /círculo válido/);
});
