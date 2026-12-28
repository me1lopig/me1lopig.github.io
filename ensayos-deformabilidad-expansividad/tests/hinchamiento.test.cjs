// node --test ensayos-deformabilidad-expansividad/tests/hinchamiento.test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const H = require('../assets/hinchamiento.js');
const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' frente a ' + b);
const caso = (s, mas = {}) => { const x = H.SUELOS[s]; return {D: 50, H: 20, LL: x.LL, rhos: x.rhos, c: x.c, probetas: [x.p1, x.p2], ...mas}; };
const suelos = Object.keys(H.SUELOS);

test('correlaciones de Vijayvergiya y Ghazzaly, calculadas a mano', () => {
  const r = H.potencial(50, 17, 1.70);
  cerca(lg(r.humedad), (22 - 17 + 5.5) / 12, 1e-12); cerca(lg(r.densidad), (106.1276 + 32.5 - 130.5) / 19.5, 1e-6); cerca(r.S ** 2, r.humedad * r.densidad, 1e-9);
});
const lg = Math.log10;
test('más plasticidad o densidad hincha más; más humedad, menos', () => {
  const S = (a, b, c) => H.potencial(a, b, c).S, b = S(50, 17, 1.7);
  assert.ok(S(60, 17, 1.7) > b && S(50, 17, 1.8) > b && S(50, 22, 1.7) < b);
});
test('los suelos de partida no están saturados y cubren tres grados', () => {
  const g = suelos.map(s => { const r = H.ensayo(caso(s)); r.probetas.forEach(p => assert.ok(p.Sr > .6 && p.Sr < .95, s + ' ' + p.Sr)); return r.grado; });
  assert.deepEqual(g, ['Baja a media', 'Media a alta', 'Muy alta']);
});
test('hinchamiento en % de la altura inicial, y media de las dos determinaciones', () => {
  for (const s of suelos) { const r = H.ensayo(caso(s)); for (const p of r.probetas) cerca(p.dhf / 20 * 100, p.HL, 1e-9); cerca(r.HL, (r.probetas[0].HL + r.probetas[1].HL) / 2, 1e-12); }
});
test('la masa de sólidos se conserva: ρd final, huecos y saturación coherentes', () => {
  for (const s of suelos) { const r = H.ensayo(caso(s)); for (const p of r.probetas) { cerca(r.q.rhos / p.rhodf - 1, p.ef, 1e-9); assert.ok(p.wf > p.w && p.Srf > p.Sr && p.Srf <= 1.0001, s + ' ' + p.Srf); } }
});
test('el hinchamiento crece siempre y se para al estabilizarse', () => {
  for (const s of suelos) { const r = H.ensayo(caso(s)), p = r.probetas[0]; let a = 0;
    for (let t = 0; t <= r.fin; t += 20) { assert.ok(p.dh(t) >= a - 1e-12); a = p.dh(t); }
    assert.ok(r.estable && r.fin >= H.DIA && r.fin <= 5 * H.DIA, s + ' ' + r.fin / 1440); assert.ok(p.dh(r.fin) - p.dh(r.fin - H.DIA) <= H.TOPE); assert.ok(p.HL / p.S > .97); }
});
test('una probeta más baja termina antes', () => { assert.ok(H.ensayo(caso('alta', {H: 12})).t90 < .5 * H.ensayo(caso('alta')).t90); });
test('hipérbola: exacta con datos hiperbólicos y próxima con el ensayo completo', () => {
  const h = H.hiperbola([1, 5, 20, 100, 1000].map(t => [t, t / (4 + .2 * t)])); cerca(h.max, 5, 1e-9); cerca(h.a, 4, 1e-9);
  for (const s of suelos) { const r = H.ensayo(caso(s)), p = r.probetas[0]; cerca(H.hiperbola(r.lecturas.map(t => [t, p.eps(t)])).max / p.HL, 1, .1); }
});
test('clasificación y PG-3 en los límites', () => {
  assert.equal(H.clase(H.PG3, 2.99), 'Tolerable'); assert.equal(H.clase(H.PG3, 3), 'Marginal'); assert.equal(H.clase(H.PG3, 5), 'No utilizable');
  assert.equal(H.clase(H.GRADOS, .5), 'Baja'); assert.equal(H.clase(H.GRADOS, 12), 'Muy alta');
});
test('la hipérbola acierta más a partir de un día de lecturas', () => {
  for (const s of suelos) { const r = H.ensayo(caso(s)), p = r.probetas[0], m = H.hiperbola(H.lecturas(2 * H.DIA).map(t => [t, p.eps(t)])).max; assert.ok(m > p.eps(2 * H.DIA) && m < 1.15 * p.S, s + ' ' + m + ' ' + p.S); }
});
