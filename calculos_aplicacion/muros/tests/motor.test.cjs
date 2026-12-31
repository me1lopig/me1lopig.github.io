// node --test calculos_aplicacion/muros/tests/*.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const P = require('../assets/motor.js'), ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'referencia.json'), 'utf8'));

function igual(a, b, que) {
  if (b === null || typeof b === 'string' || typeof b === 'boolean') return assert.equal(a === Infinity ? 'inf' : a, b, que);
  if (typeof b === 'number') return assert.ok(Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(b)), `${que}: ${a} y ${b}`);
  for (const k of Object.keys(b)) igual(a[k], b[k], que + '.' + k);
}
for (const [nombre, c] of Object.entries(ref)) test('igual que el motor de Python: ' + nombre, () => {
  const r = P.comprobar(c.datos); assert.equal(r.cumple, c.cumple); assert.equal(r.avisos.length, c.avisos); assert.equal(r.combinaciones.length, c.combinaciones.length);
  r.combinaciones.forEach((x, i) => {
    const b = c.combinaciones[i], h = x.base.hundimiento, v = k => Object.fromEntries(Object.entries(x.comprobaciones).map(([m, y]) => [m, y[k]]));
    igual({nombre: x.nombre, F: v('F'), exigido: v('exigido'), hipotesis: v('hipotesis'), base: x.base, partes: h && [...h.partes, h.q, h.psi], alzado: x.esfuerzos.alzado, ley: x.esfuerzos.ley.filter((_, j) => j % 8 === 0), puntera: x.esfuerzos.puntera, talon: x.esfuerzos.talon}, b, nombre + ', ' + b.nombre);
  });
});
test('Coulomb y factores de capacidad de carga', () => {
  assert.ok(Math.abs(P.ka(30) - 1 / 3) < 1e-12); assert.ok(Math.abs(P.ka(30, 20, 10, 8) - .4234) < 1e-4);
  assert.ok(Math.abs(P.factoresN(30)[0] - 18.4) < .05); assert.equal(P.factoresN(0)[2], 0);
});
test('los datos no válidos se rechazan con un mensaje', () => {
  const b = ref['ménsula sencilla'].datos, con = (k, v) => () => P.comprobar({...b, [k]: Array.isArray(b[k]) ? [{...b[k][0], ...v}] : {...b[k], ...v}});
  for (const mal of [con('muro', {altura: 0}), con('muro', {base: .3}), con('muro', {canto: 0}), con('muro', {tacon: .5}), con('muro', {altura: NaN}), con('rellenos', {gamma: 25}), con('rellenos', {phi: 0}), con('rellenos', {techo: 1}),
    con('cimiento', {phi: 0}), con('cimiento', {agua: -1}), con('cimiento', {su: 0}), con('acciones', {talud: 31}), con('acciones', {kh: .6}), con('acciones', {psi2: 2}), () => P.comprobar({...b, exigidos: 'x'})]) assert.throws(mal, Error);
});
