// node --test calculos_aplicacion/taludes_roca/tests/*.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), P = require('../assets/motor.js');
const G = Math.PI / 180, {sin, cos, tan, atan, asin, acos, sqrt} = Math, cerca = (a, b, tol, que) => assert.ok(Math.abs(a - b) <= tol * Math.max(1e-9, Math.abs(b)), `${que}: ${a} y ${b}`);

/* ---------- Rotura plana: casos publicados ---------- */
const B = {H: 12, beta: 60, gamma: 26, junta: {buz: 35, dir: 0, c: 25, phi: 37}, grieta: {tipo: 'distancia', b: 4}};
test('FHWA, ejemplo 5-1: fuerzas, agua, drenaje, cohesión y grieta crítica', () => {
  const r = P.plana({...B, agua: 3 / 4.35}); cerca(r.F, 1.25, .004, 'F'); cerca(r.W, 1241.7, .001, 'W'); cerca(r.A, 13.34, .001, 'A'); cerca(r.U, 196.31, .002, 'U'); cerca(r.V, 44.15, .002, 'V');
  cerca(P.plana({...B, agua: 1}).F, 1.07, .005, 'llena'); cerca(P.plana(B).F, 1.54, .004, 'drenada'); cerca(P.plana({...B, junta: {...B.junta, c: 0}}).F, 1.08, .005, 'sin cohesión'); cerca(P.plana({...B, H: 7.5, grieta: {tipo: 'critica'}}).F, 1.85, .12, 'altura reducida');
  cerca(P.plana({...B, grieta: {tipo: 'critica'}}).z / 12, 1 - sqrt(tan(35 * G) / tan(60 * G)), 1e-4, 'grieta crítica en seco');
});
test('FHWA, ejemplo 5-1: anclajes de 400 kN/m', () => { for (const [delta, F] of [[55, 1.50], [20, 2.10], [2, 2.41]]) cerca(P.plana({...B, junta: {...B.junta, c: 0}, ancla: {T: 400, delta}}).F, F, .004, delta + '°'); });
test('FHWA, 5.2.8: junta rugosa con el criterio de Barton', () => {
  const x = (30.5 - 15.2) / tan(30 * G) - 30.5 / tan(60 * G), d = {H: 30.5, beta: 60, gamma: 25.1, junta: {buz: 30, dir: 0, modelo: 'bb', jrc: 10, jcs: 34.5, phir: 30}, grieta: {tipo: 'distancia', b: x}};
  const a = P.plana(d), b = P.plana({...d, agua: 1}); cerca(a.F, 2.18, .004, 'drenada'); cerca(a.sigma, 240, .01, 'σ'); cerca(b.F, 1.17, .004, 'llena'); cerca(b.sigma, 150, .03, 'σ con agua');
});
test('Hoek, Sau Mau Ping: saturado y con sismo', () => {
  const d = {H: 60, beta: 50, gamma: 27, gw: 10, agua: 1, kh: .08, junta: {buz: 35, dir: 0, c: 100, phi: 35}}, a = P.plana(d); cerca(a.W, 28630, .001, 'W'); cerca(a.U, 15691, .001, 'U'); cerca(a.F, 5.72 * .1 + .35 * tan(35 * G), .005, 'F');
  const z = P.plana({...d, agua: 0, kh: 0, grieta: {tipo: 'critica'}}), b = P.plana({...d, grieta: {tipo: 'distancia', b: z.b}}); cerca(z.z, 14.0092, 1e-3, 'z'); cerca(b.W, 24843.9, 1e-3, 'W con grieta'); cerca(b.A, 80.1826, 1e-3, 'A con grieta');
});

/* ---------- Cuña: casos publicados ---------- */
const HB = {beta: 65, alfa: 185, sup: 12, supDir: 195, gamma: 25, j1: {buz: 45, dir: 105, c: 24, phi: 30}, j2: {buz: 70, dir: 235, c: 48, phi: 20}}, conAltura = d => { const u = P.cuna({...d, H: 1}).alto; return {...d, H: 40 / u}; };
/* Solución breve de Hoek y Bray: la altura es la total de la cuña */
function breve(d, agua) {
  const n = {1: [d.j1.buz, d.j1.dir], 2: [d.j2.buz, d.j2.dir], 3: [d.sup, d.supDir ?? d.alfa], 4: [d.beta, d.alfa]}, N = k => P.normal(...n[k]), x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u = a => { const m = Math.hypot(...a); a = a.map(v => v / m); return a[2] > 0 ? a.map(v => -v) : a; }, p = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const l = (a, b) => u(x(N(a), N(b))), i = l(1, 2), nn = p(N(1), N(2)), s2 = 1 - nn * nn, s = (a, b) => sqrt(1 - p(a, b) ** 2), [L1, L2, L3, L4] = [l(1, 4), l(2, 4), l(1, 3), l(2, 3)];      // planos: 1 y 2, juntas; 3, parte alta; 4, cara
  const ax = s(L2, L4) / (s(L4, i) * Math.abs(p(L2, N(1)))), ay = s(L1, L3) / (s(L3, i) * Math.abs(p(L1, N(2))));
  const pi = asin(-i[2]), a = cos(n[1][0] * G), b = cos(n[2][0] * G), A = (a - b * nn) / (sin(pi) * s2), Bb = (b - a * nn) / (sin(pi) * s2), H = 40, g = d.gamma, w = agua ? 9.81 / (2 * g) : 0;
  return {X: ax, Y: ay, A, B: Bb, F: 3 / (g * H) * (d.j1.c * ax + d.j2.c * ay) + (A - w * ax) * tan(d.j1.phi * G) + (Bb - w * ay) * tan(d.j2.phi * G)};
}
test('Hoek y Bray: cuña con cohesión, rozamiento y agua', () => {      // lo publicado usa ángulos leídos en la falsilla
  const d = conAltura(HB), sinC = {...d, j1: {...d.j1, c: 0}, j2: {...d.j2, c: 0}}; cerca(P.cuna({...d, agua: 1}).F, 1.35, .01, 'con agua'); cerca(P.cuna({...sinC, agua: 1}).F, .62, .03, 'sin cohesión y con agua'); cerca(P.cuna(d).F, 1.98, .005, 'en seco'); cerca(P.cunaRozamiento(d), 1.24, .006, 'solo rozamiento');
  const b = breve(d, true); for (const [k, v] of [['A', 1.5475], ['B', .9557], ['X', 3.3363], ['Y', 3.4287]]) cerca(b[k], v, .021, k); cerca(b.F, P.cuna({...d, agua: 1}).F, 1e-6, 'solución breve');
});
test('el motor de vectores coincide con la solución breve en cuñas al azar', () => {
  let s = 7, n = 0; const r = (a, b) => { s = s * 16807 % 2147483647; return a + (b - a) * s / 2147483647; };
  for (let k = 0; k < 4000 && n < 200; k++) {
    const d = {beta: r(50, 85), alfa: r(0, 360), sup: r(0, 15), gamma: r(22, 28), H: 1}; d.j1 = {buz: r(35, 80), dir: d.alfa - r(15, 80), c: r(0, 60), phi: r(20, 40)}; d.j2 = {buz: r(35, 80), dir: d.alfa + r(15, 80), c: r(0, 60), phi: r(20, 40)}; let q; try { q = P.cuna(d); } catch (e) { continue; }
    const h = {...d, H: 40 / q.alto, agua: 1}, a = P.cuna(h); if (a.modo !== 'arista') continue; n++; cerca(a.F, breve(h, true).F, 1e-6, JSON.stringify(h));
  }
  assert.ok(n > 100, 'casos: ' + n);
});
const SW = (a, b, cara, phi, x) => ({H: 10, beta: cara[0], alfa: cara[1], gamma: 26, j1: {buz: a[0], dir: a[1], phi}, j2: {buz: b[0], dir: b[1], phi}, ...x});
test('manual de comprobación de SWedge: casos en seco, con sismo, con cohesión y con anclaje', () => {
  cerca(P.cuna(SW([50, 119], [50, 241], [70, 180], 35)).F, 1.6325, 1e-4, '1.2'); cerca(P.cuna(SW([50, 119], [50, 241], [70, 180], 35, {kh: .2365})).F, 1, 5e-4, '1.2 con sismo');
  cerca(P.cuna(SW([45, 195], [70, 105], [70, 160], 30)).F, .7123, 1e-4, '1.3'); cerca(P.cuna(SW([75, 33.5], [75, 248], [75, 337.5], 40.8)).F, 2.0203, 1e-4, '1.4');
  const d = c => ({H: 10, beta: 60, alfa: 0, sup: 20, gamma: 26, j1: {buz: 55, dir: 320, phi: 35, c}, j2: {buz: 50, dir: 50, phi: 35, c}}), r = P.cuna(d(0)); cerca(r.S, 1916, 1e-3, '3.1, empuje'); cerca(r.R, 1766, 1e-3, '3.1, resistencia'); cerca(r.areas.talud, 58.438, 1e-3, '3.1, cara'); cerca(r.F, .9218, 1e-4, '3.1'); cerca(P.cuna(d(20)).F, 2.1388, 1e-4, '3.3');
  cerca(P.cuna({H: 10, beta: 90, alfa: 180, gamma: 27, j1: {buz: 45, dir: 125, phi: 35}, j2: {buz: 70, dir: 225, phi: 35}, ancla: {T: 100, dir: 0, inm: 0}}).F, 1.014, 5e-4, '2.1, anclaje');
});
test('Priest: deslizamiento por la arista y por un solo plano, con agua', () => {      // la altura se ajusta para tener el volumen publicado
  const con = (d, V) => { const h = d.H * Math.cbrt(V / P.cuna(d).V); return P.cuna({...d, H: h}); };
  const a = con({H: 6.8, beta: 60, alfa: 230, sup: 5, supDir: 225, gamma: 26, j1: {buz: 47, dir: 203, c: 10, phi: 40}, j2: {buz: 52, dir: 287, c: 20, phi: 35}, u: [5, 15], ancla: {T: 180, dir: 168, inm: 70}}, 45.2);
  cerca(a.F, 1.4966, .002, 'F'); cerca(a.S, 893, .002, 'empuje'); cerca(a.A[0], 41.147, .001, 'área 1'); cerca(a.A[1], 20.428, .001, 'área 2'); cerca(a.N[0], 407, .003, 'N1'); cerca(a.N[1], 251, .003, 'N2'); assert.equal(a.modo, 'arista');
  const b = con({H: 6.8, beta: 65, alfa: 134, sup: 11, supDir: 122, gamma: 25, j1: {buz: 74, dir: 65, c: 15, phi: 32}, j2: {buz: 41, dir: 186, c: 5, phi: 40}, u: [25, 15]}, 81.74);
  cerca(b.F, .8493, .002, 'F'); cerca(b.S, 1117, .002, 'empuje'); cerca(b.N[1], 793, .002, 'N2'); assert.equal(b.modo, 'j2');
});

/* ---------- Comprobaciones independientes ---------- */
test('cuña simétrica: efecto cuña sobre la rotura plana', () => {
  const r = P.cuna(SW([60, 130], [60, 230], [75, 180], 30)), n1 = P.normal(60, 130), n2 = P.normal(60, 230), xi = Math.PI - acos(n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]); cerca(r.F, tan(30 * G) / tan(r.arista.inm * G) / sin(xi / 2), 1e-9, 'F');
});
test('cuña: volumen, áreas y equilibrio de fuerzas', () => {
  const r = P.cuna({...HB, H: 30, agua: .8, kh: .1, q: 15, grieta: {b: 7}}), f = r.forma, s = [0, 0, 0]; for (const c of f.cuerpo) P.areaV(c.v).forEach((v, i) => { s[i] += v; }); assert.ok(Math.hypot(...s) < 1e-6 * r.A[0], 'el cuerpo está cerrado');
  const Q = 15 * r.areas.sup * f.ns[2], h = Math.hypot(r.dir[0], r.dir[1]), R = [0, 1, 2].map(i => (i === 2 ? -r.W - Q : r.W * .1 * r.dir[i] / h) + (r.N[0] + r.U[0]) * f.N[0][i] + (r.N[1] + r.U[1]) * f.N[1][i] + r.U5 * f.ng[i] - r.S * r.dir[i]); assert.ok(Math.hypot(...R) < 1e-6 * r.W, 'equilibrio: ' + R);
  let v = 0; const n = 90, L = 60, o = [f.nt, f.ns, f.N[0], f.N[1], f.ng], g = f.cuerpo.find(c => c.cara === 'grieta').v[0], p = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const xs = f.cuerpo.flatMap(c => c.v), lim = [0, 1, 2].map(i => [Math.min(...xs.map(q => q[i])), Math.max(...xs.map(q => q[i]))]); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { const x = [i, j, k].map((q, m) => lim[m][0] + (q + .5) / n * (lim[m][1] - lim[m][0])); if (p(o[0], x) <= 0 && p(o[1], x) <= p(o[1], f.cor) && p(o[2], x) >= 0 && p(o[3], x) >= 0 && p(o[4], x) >= p(o[4], g)) v++; }
  cerca(v / n ** 3 * lim.reduce((q, l) => q * (l[1] - l[0]), 1), r.V, .01, 'volumen por conteo');
});
test('plana: equilibrio con todas las cargas, y anclaje activo y pasivo', () => {
  const d = {...B, sup: 8, agua: .7, kh: .1, q: 20, ancla: {T: 150, delta: 15}}, r = P.plana(d), p = 35 * G, a = 15 * G, P0 = r.W + r.Q, S = r.S - 150 * cos(a + p);
  const X = (r.Nt + r.U) * sin(p) - S * cos(p) + r.V + .1 * r.W - 150 * cos(a), Y = (r.Nt + r.U) * cos(p) + S * sin(p) - P0 - 150 * sin(a); assert.ok(Math.abs(X) + Math.abs(Y) < 1e-6 * P0, X + ' ' + Y);
  const q = P.plana({...d, ancla: {T: 150, delta: 15, pasivo: true}}); assert.ok(r.F > q.F && q.F > P.plana({...d, ancla: null}).F);
});
test('la fuerza de anclaje calculada da el coeficiente pedido', () => {
  const p = {...B, agua: 1, ancla: {T: 0, delta: 10}}, a = P.anclarPlana(p, 1.5); cerca(P.plana({...p, ancla: {T: a.T, delta: 10}}).F, 1.5, 1e-6, 'plana'); cerca(P.plana({...p, ancla: a.mejor}).F, 1.5, 1e-6, 'plana, mejor'); assert.ok(a.mejor.T <= a.T);
  const c = {...HB, H: 30, agua: 1, ancla: {T: 0, dir: 5, inm: 15}}, b = P.anclarCuna(c, 1.5); cerca(P.cuna({...c, ancla: {T: b.T, dir: 5, inm: 15}}).F, 1.5, 1e-6, 'cuña'); cerca(P.cuna({...c, ancla: b.mejor}).F, 1.5, 1e-6, 'cuña, mejor'); assert.ok(b.mejor.T <= b.T); assert.equal(P.anclarPlana(B, 1.2).T, 0);
});
test('la posición más desfavorable de la grieta no se puede empeorar', () => { for (const x of [{agua: 0}, {agua: 1}, {agua: .5, kh: .1}, {agua: 1, sup: 10}]) { const m = P.plana({...B, ...x, grieta: {tipo: 'critica'}}).F; for (let b = .05; b < 9.5; b += .1) assert.ok(P.plana({...B, ...x, grieta: {tipo: 'distancia', b}}).F >= m - 1e-6); } });
test('cuña: la grieta más desfavorable tampoco se puede empeorar', () => { for (const x of [{agua: 0}, {agua: 1}]) { const d = {...HB, H: 30, ...x}, m = P.cuna({...d, grieta: {tipo: 'critica'}}); for (let b = .5; b < 45; b += 1) { let F; try { F = P.cuna({...d, grieta: {b}}).F; } catch (e) { break; } assert.ok(F >= m.F - 1e-4, b + ': ' + F + ' y ' + m.F); } } });
test('girar todo el talud no cambia nada, y el agua, el sismo y la sobrecarga con c bajan el coeficiente', () => {
  const d = {...HB, H: 30, agua: .5, grieta: {b: 6}}, a = P.cuna(d).F, g = P.cuna({...d, alfa: 185 + 77, supDir: 195 + 77, j1: {...d.j1, dir: 105 + 77}, j2: {...d.j2, dir: 235 + 77}}).F; cerca(g, a, 1e-9, 'giro');
  for (const x of [{agua: 1}, {kh: .1}, {q: 50}]) assert.ok(P.cuna({...d, ...x}).F < a, JSON.stringify(x)); for (const x of [{agua: 1}, {kh: .1}, {q: 50}]) assert.ok(P.plana({...B, agua: .5, ...x}).F < P.plana({...B, agua: .5}).F, JSON.stringify(x));
});
test('análisis cinemático', () => {
  const j = (buz, dir, phi = 30) => ({buz, dir, phi}), c = P.cinematica({H: 20, beta: 65, alfa: 180, gamma: 26, juntas: [j(45, 185), j(25, 180), j(70, 180), j(45, 230), j(75, 0), j(55, 130), j(55, 235)]}), v = k => c.juntas.map(x => x[k]);
  assert.deepEqual(v('plana'), [true, false, false, false, false, false, false]); assert.deepEqual(v('vuelco'), [false, false, false, false, true, false, false]); assert.ok(c.juntas[1].no[0].includes('rozamiento')); assert.ok(c.juntas[2].no[0].includes('aflora')); assert.ok(c.juntas[3].no[0].includes('dirección'));
  const p = c.pares.find(x => x.a === 5 && x.b === 6); assert.ok(p.posible); cerca(p.inm, P.orienta(P.recta(p.inm, p.dir)).inm, 1e-9, 'arista'); const y = P.cinematica({H: 20, beta: 55, alfa: 187.6, gamma: 26, juntas: [j(50, 140), j(60, 250)]}).pares[0]; cerca(y.inm, 38.8, .005, 'FHWA 6-1, inmersión'); cerca(y.dir, 187.6, .002, 'FHWA 6-1, dirección');
});
test('los datos no válidos se rechazan con un mensaje', () => {
  const p = x => () => P.plana({...B, ...x}), c = x => () => P.cuna({...HB, H: 20, ...x});
  for (const mal of [p({H: 0}), p({beta: 95}), p({sup: 61}), p({agua: 1.2}), p({kh: 1}), p({q: -1}), p({junta: {...B.junta, buz: 60}}), p({junta: {...B.junta, c: -1}}), p({junta: {buz: 35, dir: 0, modelo: 'bb', jrc: 30}}), p({grieta: {tipo: 'distancia', b: 50}}), p({sup: 36}), c({j2: HB.j1}), c({beta: 25}), c({alfa: 0}), c({grieta: {b: -60}}), c({j1: {buz: 100, dir: 0}})]) assert.throws(mal, Error);
});

/* ---------- Vuelco de bloques ---------- */
const GB = {H: 92.5, beta: 56.6, sup: 30 - atan(.5) / G, gamma: 25, t: 10, base: 35.8, junta: {buz: 60, dir: 180}, delta: 0}, conTan = x => atan(x) / G;
test('Goodman y Bray: geometría y empujes bloque a bloque', () => {      // tabla del manual de la FHWA, con a1, a2 y b redondeados a 5, 5 y 1 m
  const r = P.vuelco({...GB, phid: conTan(.7855)}); assert.equal(r.bloques.length, 16); assert.equal(r.nc, 10); cerca(r.a1, 5, .005, 'a1'); cerca(r.b, 1, .02, 'b'); cerca(r.H, 92.5, .02, 'altura');
  const x = P.vuelco({...GB, sup: 4, phid: conTan(.7855)}), pub = {12: 292.5, 11: 825.7, 10: 1556, 9: 2826.7, 8: 3922.1, 7: 4594.8, 6: 4837, 5: 4637.5, 4: 3978.1, 3: 2825.6, 2: 1413.5}; for (const [n, v] of Object.entries(pub)) assert.ok(Math.abs(x.estado[n - 1].P - v) < 25, n + ': ' + x.estado[n - 1].P + ' y ' + v);
  assert.deepEqual(x.estado.map(b => b.modo[0]).join('').slice(1), 'ddvvvvvvvvvveee'); cerca(x.estado[7].R, 6399.8, .005, 'R8'); cerca(x.estado[7].S, 3327.3, .005, 'S8');
});
test('Goodman y Bray y RocTopple: coeficiente y fuerza en el pie', () => {
  for (const [phid, T, F] of [[38.15, .5, 1], [33.02, 2013, 1], [38.66, .5, 1.02], [38.66, 2013, 1.23]]) cerca(P.vuelco({...GB, phid, T}).F, F, .003, phid + '° y ' + T);
  cerca(P.vuelco({...GB, phid: conTan(.65)}).T, 2013, .01, 'fuerza en el pie'); cerca(P.vuelco({...GB, sup: 4, phid: 38.15, agua: 1}).F, .79, .01, 'RocTopple 11, juntas llenas');
});
test('vuelco: un solo bloque, deslizamiento y equilibrio de cada bloque', () => {
  const d = {H: 25, beta: 75, sup: 6, gamma: 26, t: 2.5, junta: {buz: 70, dir: 0}, phid: 32, phib: 28, agua: .4, kh: .08, q: 15, delta: 10}, r = P.vuelco(d), p = r.psi * G, T = r.T, n = r.estado;
  n.forEach((b, i) => {
    const c = r.bloques[i], zu = i + 1 < n.length ? .4 * c.M : 0, zd = i ? .4 * Math.max(0, c.L) : 0, V2 = 9.81 * cos(p) * (zu + zd) / 2 * 2.5, Q = c.alto || i + 1 === r.nc ? 15 * 2.5 * cos(6 * G) / cos((r.psi - 6) * G) * (i + 1 === r.nc ? .5 : 1) : 0, V = b.W + Q, h = .08 * b.W, cab = i ? 0 : T;
    assert.ok(Math.abs(b.P + V * sin(p) + h * cos(p) + b.V1 - b.V3 - b.abajo - cab * cos(p + 10 * G) - b.S) < 1e-6 * V, 'paralela, bloque ' + b.n); assert.ok(r.levantan.includes(b.n) ? b.R < 0 : b.S <= b.R * tan(28 * G) + 1e-6 * V, 'la base no desliza, bloque ' + b.n); assert.ok(Math.abs(b.R - (V * cos(p) - h * sin(p) - V2 + b.arriba - b.abajo * tan(32 * G) + cab * sin(p + 10 * G))) < 1e-6 * V, 'normal, bloque ' + b.n);
  });
  assert.ok(P.vuelco({...d, T: T * 1.0001}).F >= 1 && P.vuelco({...d, T: T * .99}).F < 1);
  const g = {H: 10, beta: 60, gamma: 25, t: 40, junta: {buz: 70, dir: 0}, base: 20, phid: 35}; cerca(P.vuelco(g).F, tan(35 * G) / tan(20 * G), .001, 'bloque ancho: desliza por la base');
});
test('vuelco: el anclaje calculado da el coeficiente pedido, y el agua, el sismo y las capas finas lo bajan', () => {
  const d = {H: 25, beta: 75, gamma: 26, t: 3, junta: {buz: 70, dir: 0}, phid: 32, delta: 15}, a = P.anclarVuelco(d, 1.3), F = x => P.vuelco({...d, ...x}).F; cerca(F({T: a.T}), 1.3, 1e-6, 'dado'); cerca(F({T: a.mejor.T, delta: a.mejor.delta}), 1.3, 1e-6, 'mejor'); assert.ok(a.mejor.T <= a.T);
  for (const x of [{agua: .6}, {kh: .1}, {t: 1.5}, {phid: 27}]) assert.ok(F(x) < F({}), JSON.stringify(x)); assert.ok(F({kv: .1, kh: .1}) <= F({kh: .1}));
  assert.equal(P.vuelco({...d, nc: 7}).nc, 7); assert.ok(P.vuelco({...d, nc: 7}).F < P.vuelco({...d, nc: 3}).F);
  for (const mal of [{t: 0}, {base: 80}, {base: 10}, {sup: 40}, {junta: {buz: 10, dir: 0}}, {junta: {buz: 90, dir: 0}}, {phid: 0}]) assert.throws(() => P.vuelco({...d, ...mal}), Error);
});
