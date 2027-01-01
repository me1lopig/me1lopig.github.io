// node --test calculos_aplicacion/pantallas/tests/*.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const P = require('../assets/motor.js'), ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'referencia.json'), 'utf8'));
const {MOV} = ref, cada = v => v.filter((_, i) => i % 9 === 0);

/* Compara con una tolerancia relativa al mayor valor de la serie */
function igual(a, b, que, rel = 1e-5, escala = Math.max(...b.map(Math.abs), 1e-9)) {
  assert.equal(a.length, b.length, que + ': longitud');
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= rel * escala, `${que}[${i}]: ${v} y ${b[i]}`));
}

for (const [nombre, c] of Object.entries(ref.casos)) test('igual que el motor de Python: ' + nombre, () => {
  const r = P.calcular(c.datos);
  assert.equal(r.z.length, c.nudos); assert.equal(P.clavaJusta(c.datos), c.clava_justa);
  assert.deepEqual(r.fases.map(f => f.nombre), c.fases.map(f => f.nombre));
  r.fases.forEach((f, i) => {
    const b = c.fases[i], t = nombre + ', ' + f.nombre + ', ', V = Math.max(...b.V.map(Math.abs), ...b.V_inf.map(Math.abs));
    igual(cada(f.u), b.u, t + 'u'); igual(cada(f.M), b.M, t + 'M');
    igual(cada(f.V), b.V, t + 'V', 1e-5, V); igual(cada(f.V_inf), b.V_inf, t + 'V_inf', 1e-5, V);
    igual(cada(f.empuje_trasdos), b.pt, t + 'empuje del trasdós'); igual(cada(f.empuje_excavacion), b.pe, t + 'empuje de la excavación');
    igual(cada(f.agua_trasdos), b.ut, t + 'agua del trasdós'); igual(cada(f.agua_excavacion), b.ue, t + 'agua de la excavación');
    assert.deepEqual(Object.keys(f.apoyos), Object.keys(b.apoyos));
    if (Object.keys(b.apoyos).length) { igual(Object.values(f.apoyos), Object.values(b.apoyos), t + 'apoyos', 1e-5, Math.max(1, ...Object.values(b.apoyos))); igual(Object.values(f.axiles), Object.values(b.axiles), t + 'axiles', 1e-5, Math.max(1, ...Object.values(b.axiles))); }
    igual([f.pasivo_movilizado], [b.pasivo], t + 'pasivo'); assert.deepEqual(f.avisos, b.avisos, t + 'avisos'); for (const k of ['fondo', 'sifonamiento']) b[k] === null ? assert.equal(f[k], null, t + k) : igual([f[k]], [b[k]], t + k);
  });
  P.envolvente(r, 'M').forEach((e, i) => igual(cada(e), c.M[i], 'envolvente'));
  const a = P.asientosTrasdos(r, .8), e = a.edificio(3, 13);
  igual(a.envolvente.filter((_, i) => i % 40 === 0), c.asientos.envolvente, 'asientos');
  assert.deepEqual(a.fases.map(f => f.forma), c.asientos.formas);
  igual([e.s1], [c.asientos.edificio[0]], 's1'); igual([e.s2], [c.asientos.edificio[1]], 's2'); igual([e.distorsion], [c.asientos.edificio[2]], 'distorsión');
  [{largo: MOV.largo}, {base: c.datos.longitud + 5}].forEach((o, k) => {
    const l = P.levantamientoFondo(r, {ancho: MOV.ancho, modulos: c.modulos, ...o}), b = c.levantamiento[k];
    l.fases.forEach((f, i) => igual(f.h.filter((_, i) => i % 10 === 0), b[i], 'levantamiento'));
    igual(l.fases.map(f => f.profundidad), b.at(-1), 'profundidad');
  });
  const v = P.movimientoVertical(r, {area: MOV.area, E: MOV.E, gamma: MOV.gamma, fuste: c.fuste, punta: [6e4, 2500], cargas: {[r.fases.at(-1).nombre]: 150}});
  v.forEach((x, i) => { const b = c.vertical[i]; igual(cada(x.w), b.w, 'vertical', 1e-4); igual([x.fuste, x.punta, x.utilizacion], [b.fuste, b.punta, b.utilizacion], 'reparto'); });
});

const arena = {nombre: 'Arena', techo: 0, gamma: 18, gamma_sat: 20, phi: 30, c: 0, kh: 20e3}, caso = (H, fases, estratos = [arena]) => P.calcular({longitud: H, EI: 540e3, estratos, fases});

test('voladizo: falla justo por debajo del empotramiento de equilibrio límite', () => {
  // Activo y pasivo con inversión bajo el centro de giro, h = 4 m, resuelto aparte: H = 8,6 m aproximadamente
  const h = 4, Ka = 1 / 3, Kp = 3, g = 18;
  const F = (zr, H) => { let f = 0, m = 0; const n = 20000; for (let i = 0; i < n; i++) { const z = (i + .5) * H / n, p = z < zr ? Ka * g * z - Kp * g * Math.max(z - h, 0) : Kp * g * z - Ka * g * (z - h); f += p * H / n; m += p * z * H / n; } return [f, m]; };
  const giro = H => { let a = h, b = H; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; F(c, H)[0] > 0 ? a = c : b = c; } return a; };
  let a = 1.5 * h, b = 4 * h; for (let i = 0; i < 40; i++) { const H = (a + b) / 2; F(giro(H), H)[1] > 0 ? b = H : a = H; }
  assert.ok(caso(1.01 * a, [{nombre: 'f', excavacion: h}]));
  assert.throws(() => caso(.99 * a, [{nombre: 'f', excavacion: h}]), /no hay equilibrio/);
});
test('coeficientes de empuje', () => { assert.ok(Math.abs(P.kaCoulomb(30) - 1 / 3) < 1e-12); assert.ok(Math.abs(P.kpCoulomb(30) - 3) < 1e-12); });
test('los datos no válidos se rechazan con un mensaje', () => {
  const f = (...x) => () => caso(10, x), ap = z => [{nombre: 'P', z, k: 1e5}];
  for (const mal of [f(), f({nombre: 'a', excavacion: 12}), f({nombre: 'a', excavacion: 4}, {nombre: 'b', excavacion: 3}), f({nombre: 'a', excavacion: 2, instalar: ap(3)}),
    f({nombre: 'a', excavacion: 2, retirar: ['P']}), f({nombre: 'a', excavacion: 2, instalar: ap(1)}, {nombre: 'b', excavacion: 3, instalar: ap(2)}), f({nombre: 'a', excavacion: NaN}),
    ...[{gamma: 0}, {kh: 0}, {phi: 60}, {delta_p: 35}, {drenado: false}, {techo: 1}].map(k => () => caso(10, [{nombre: 'a', excavacion: 2}], [{...arena, ...k}]))]) assert.throws(mal, Error);
  const r = caso(10, [{nombre: 'a', excavacion: 2}]);
  assert.throws(() => P.movimientoVertical(r, {area: .6, E: 3e7, fuste: [[1e4, 5]], punta: [1e4, 5], cargas: {a: 5000}}), /se hunde/);
  assert.throws(() => P.levantamientoFondo(r, {ancho: 0, modulos: [1e4]}));
});
