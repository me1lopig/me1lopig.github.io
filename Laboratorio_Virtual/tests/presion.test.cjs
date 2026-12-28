// node --test Laboratorio_Virtual/tests/presion.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../deformabilidad/assets/presion.js'), H = require('../deformabilidad/assets/hinchamiento.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const caso = (s, mas = {}) => { const x = H.SUELOS[s]; return {D: 50, H: 20, LL: x.LL, rhos: x.rhos, c: x.c, w: x.p1[0], rhod: x.p1[1], ...mas}; };
const suelos = Object.keys(H.SUELOS), lg = Math.log10;

test('correlaciones de la presión de hinchamiento, calculadas a mano', () => {
  const r = P.prevista(50, 17, 1.7);
  cerca(lg(r.humedad / 98.0665), (22 - 17 - .4) / 12, 1e-12); cerca(lg(r.densidad / 98.0665), (106.1276 + 32.5 - 139.5) / 19.5, 1e-6);
});
test('la presión medida queda por debajo de la real en menos de lo que permite la tolerancia', () => {
  for (const s of suelos) { const r = P.ensayo(caso(s)); assert.ok(r.equilibrio); assert.ok(r.medida <= r.ph && r.medida > .93 * r.ph, s + ' ' + r.medida + ' ' + r.ph); }
});
test('el comparador nunca sale de la tolerancia', () => {
  for (const s of suelos) { const r = P.ensayo(caso(s)); for (let t = 0; t <= r.finCarga; t += 7) { const d = r.dial(t); assert.ok(d >= -1e-9 && d <= P.TOL + 1e-6, s + ' ' + t + ' ' + d); } }
});
test('en un suelo lento no se da por alcanzado el equilibrio mientras la probeta sigue subiendo', () => {
  for (const c of [.01, .015, .03]) for (const tol of [.01, .1, .2]) for (const s of suelos) {
    const r = P.ensayo(caso(s, {c, tol})), ayer = r.finCarga - P.DIA; if (!r.equilibrio) { assert.equal(r.finCarga, 20 * P.DIA); continue; }
    assert.ok(r.dial(r.finCarga) - r.dial(ayer) < .002, s); assert.ok(r.medida >= .97 * r.ph * (1 - r.margen), [s, c, tol, r.medida, r.ph] + '');
  }
});
test('termina tras un día entero sin añadir carga', () => {
  for (const s of suelos) { const r = P.ensayo(caso(s)); assert.ok(r.finCarga - r.cargas.at(-1).t >= P.DIA - 1e-6); assert.ok(r.finCarga <= 8 * P.DIA, s + ' ' + r.finCarga / 1440); }
});
test('permitir más movimiento rebaja la presión medida, como mucho hasta el límite de la tolerancia', () => {
  for (const k of suelos) { const a = P.ensayo(caso(k)); for (const tol of [.05, .1, .2]) { const r = P.ensayo(caso(k, {tol})); assert.ok(r.medida < a.medida); assert.ok(r.medida >= .98 * r.ph * (1 - r.margen), k + tol); } }
});
test('escalones de descarga: mitades y final en 10 kPa', () => {
  assert.deepEqual(P.escalones(160), [80, 40, 20, 10]); assert.deepEqual(P.escalones(100), [50, 25, 12.5, 10].filter(x => x !== 12.5)); assert.deepEqual(P.escalones(9), []);
});
test('la descarga llega al hinchamiento libre del mismo suelo a 10 kPa', () => {
  for (const s of suelos) { const q = caso(s), r = P.ensayo(q), libre = H.potencial(q.LL, q.w, q.rhod).S; cerca(r.filas.at(-1).s2, 10); cerca(r.filas.at(-1).fin / libre, 1, .03); }
});
test('el hinchamiento crece al descargar y es nulo por encima de la presión de hinchamiento', () => {
  const r = P.ensayo(caso('alta')); r.puntos.slice(1).forEach(([s, e], j) => assert.ok(s < r.puntos[j][0] && e > r.puntos[j][1]));
  assert.equal(P.bajo(r, 1000), 0); r.puntos.forEach(([s, e], j) => j && cerca(P.bajo(r, s), e, 1e-9)); assert.ok(P.bajo(r, 60) < P.bajo(r, 30));
});
test('fuerza entre área: ph = Q/S en N y mm²', () => { const r = P.ensayo(caso('media')); cerca(1000 * r.fuerza / r.area, r.medida, 1e-9); });
test('los dos ensayos clasifican igual los suelos de partida', () => {
  for (const s of suelos) { const x = H.SUELOS[s], libre = H.ensayo({...caso(s), probetas: [x.p1, x.p2]}); assert.equal(P.ensayo(caso(s)).grado, libre.grado, s); }
});
